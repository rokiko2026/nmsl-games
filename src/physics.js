// 128Hz Source/CS-style BHOP & SURF Movement + Axis-Separated AABB + Wedge Ramp Physics Engine
export const TICK_RATE = 128;
export const TICK_DT = 1 / TICK_RATE;

export const HULL = {
  HALF_W: 16,
  STAND_H: 72,
  STAND_EYE: 64,
  CROUCH_H: 54,
  CROUCH_EYE: 46
};

export const DEFAULT_CVARS = {
  gravity: 800,
  maxWalkSpeed: 250,
  crouchSpeed: 110,
  groundAccel: 10,
  airAccel: 150,       // 100 = classic CS:S, 150 = smooth BHOP, 300+ = buttery Surf
  airWishCap: 30,
  friction: 4.0,
  stopSpeed: 100,
  jumpVel: 302,        // ~57u jump height, ~0.755s airtime
  startSpeedCap: 290,  // ONLY speed cap: inside Start Zone before run timer begins
  bhopGraceTime: 0.24, // Grace time on orange BHOP pad before teleporting to stage start
  coyoteTime: 0.0,     // Edge forgiveness window (enabled in mobile assist mode)
  mobileAssist: false, // Gentle air-strafe boost + extra grace time for touch play
  isSurfMap: false,    // Higher air-strafe responsiveness for smooth ramp surfing
  isKzMap: false,      // Authentic KZ pre-strafe (~276 u/s) + ladder climbing + LJ stat tracking
  autoBhop: true
};

export class BhopPhysics {
  constructor(cvars = {}) {
    this.cvars = { ...DEFAULT_CVARS, ...cvars };
    this.resetState(0, 0, 0, 0);
  }

  resetState(x, y, z, yaw = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.prevX = x;
    this.prevY = y;
    this.prevZ = z;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.yaw = yaw;
    this.pitch = 0;
    this.crouching = false;
    this.height = HULL.STAND_H;
    this.eyeOffset = HULL.STAND_EYE;
    this.grounded = false;
    this.onRamp = false;
    this.onLadder = false;
    this.groundBlock = null;
    this.bhopPadTime = 0;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.stepDist = 0;
    this.preStrafeBonus = 0;
    this.lastJumpGain = 0;
    this.syncGood = 0;
    this.syncTotal = 0;
    this.jumps = 0;
    this.maxSpeed = 0;
    this.jumpStart = null;
  }

  getHorizSpeed() {
    return Math.hypot(this.vx, this.vz);
  }

  getTotalSpeed() {
    return Math.hypot(this.vx, this.vy, this.vz);
  }

  getSyncPercent() {
    if (this.syncTotal < 4) return 100;
    return Math.round((this.syncGood / this.syncTotal) * 100);
  }

  resetRunMetrics() {
    this.syncGood = 0;
    this.syncTotal = 0;
    this.jumps = 0;
    this.maxSpeed = this.getHorizSpeed();
    this.lastJumpGain = 0;
  }

  canStandAt(x, y, z, solids) {
    const hw = HULL.HALF_W - 0.05;
    const minY = y + 0.1;
    const maxY = y + HULL.STAND_H - 0.05;
    for (let i = 0; i < solids.length; i++) {
      const b = solids[i];
      if (b.shape === 'ramp' || b.type === 'ladder' || b.noCollide) continue;
      if (x + hw > b.minX && x - hw < b.maxX &&
          z + hw > b.minZ && z - hw < b.maxZ &&
          maxY > b.minY && minY < b.maxY) {
        return false;
      }
    }
    return true;
  }

  updateCrouch(wantCrouch, solids) {
    if (wantCrouch && !this.crouching) {
      this.crouching = true;
      if (!this.grounded) {
        const diff = HULL.STAND_H - HULL.CROUCH_H;
        this.y += diff;
        this.prevY += diff;
        this.eyeOffset -= diff;
      }
      this.height = HULL.CROUCH_H;
    } else if (!wantCrouch && this.crouching) {
      let testY = this.y;
      const diff = HULL.STAND_H - HULL.CROUCH_H;
      if (!this.grounded) {
        testY -= diff;
      }
      if (this.canStandAt(this.x, testY, this.z, solids)) {
        if (!this.grounded) {
          this.prevY -= diff;
          this.eyeOffset += diff;
        }
        this.y = testY;
        this.crouching = false;
        this.height = HULL.STAND_H;
      }
    }
    const targetEye = this.crouching ? HULL.CROUCH_EYE : HULL.STAND_EYE;
    this.eyeOffset += (targetEye - this.eyeOffset) * 0.35;
  }

  applyFriction(dt, frictionOverride = null, stopSpeedOverride = null) {
    const speed = this.getHorizSpeed();
    if (speed < 0.1) {
      this.vx = 0;
      this.vz = 0;
      return;
    }
    const fric = frictionOverride !== null ? frictionOverride : this.cvars.friction;
    const stopSpd = stopSpeedOverride !== null ? stopSpeedOverride : this.cvars.stopSpeed;
    const control = speed < stopSpd ? stopSpd : speed;
    const drop = control * fric * dt;
    let newSpeed = speed - drop;
    if (newSpeed < 0) newSpeed = 0;
    const scale = newSpeed / speed;
    this.vx *= scale;
    this.vz *= scale;
  }

  accelerate(wishX, wishZ, wishSpeed, accel, dt) {
    const currentSpeed = this.vx * wishX + this.vz * wishZ;
    const addSpeed = wishSpeed - currentSpeed;
    if (addSpeed <= 0) return;
    let accelSpeed = accel * dt * wishSpeed;
    if (accelSpeed > addSpeed) accelSpeed = addSpeed;
    this.vx += accelSpeed * wishX;
    this.vz += accelSpeed * wishZ;
  }

  // Standard Source PM_AirAccelerate: NEVER caps total speed — unlimited speed scaling!
  airAccelerate(wishX, wishZ, wishSpeed, accel, dt, capOverride = null) {
    const cap = capOverride !== null ? capOverride : this.cvars.airWishCap;
    const wishCap = Math.min(wishSpeed, cap);
    const currentSpeed = this.vx * wishX + this.vz * wishZ;
    const addSpeed = wishCap - currentSpeed;
    if (addSpeed <= 0) return;
    let accelSpeed = accel * wishSpeed * dt;
    if (accelSpeed > addSpeed) accelSpeed = addSpeed;
    this.vx += accelSpeed * wishX;
    this.vz += accelSpeed * wishZ;
  }

  step(input, solids, callbacks) {
    const dt = TICK_DT;
    this.prevX = this.x;
    this.prevY = this.y;
    this.prevZ = this.z;

    if (input.jumpPressed) {
      this.jumpBuffer = 8;
    } else if (this.jumpBuffer > 0) {
      this.jumpBuffer--;
    }

    this.updateCrouch(input.crouch, solids);

    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    let wishX = fwdX * input.forward + rightX * input.side;
    let wishZ = fwdZ * input.forward + rightZ * input.side;
    const wishLen = Math.hypot(wishX, wishZ);
    const maxSpeed = this.crouching ? this.cvars.crouchSpeed : this.cvars.maxWalkSpeed;
    let wishSpeed = 0;
    if (wishLen > 0.001) {
      wishX /= wishLen;
      wishZ /= wishLen;
      wishSpeed = maxSpeed;
    }

    const assist = Boolean(this.cvars.mobileAssist);
    const isSurf = Boolean(this.cvars.isSurfMap);
    const isKz = Boolean(this.cvars.isKzMap);

    // CS KZ (GOKZ / KZT) disables auto-bhop (manual jump/scroll timing only!)
    const allowAutoBhop = isKz ? false : this.cvars.autoBhop;
    const wantJump = (allowAutoBhop && input.jumpHeld) || this.jumpBuffer > 0;

    // Check KZ Climbable Ladders first
    const ladder = this.findTouchingLadder(solids);
    if (ladder) {
      this.onLadder = true;
      this.grounded = false;
      this.groundBlock = null;
      this.bhopPadTime = 0;
      this.jumpStart = null;

      if (input.jumpPressed) {
        this.vy = 295;
        const pushX = ladder.normalX ? ladder.normalX * 195 : fwdX * 160;
        const pushZ = ladder.normalZ ? ladder.normalZ * 195 : fwdZ * 160;
        this.vx = pushX;
        this.vz = pushZ;
        this.onLadder = false;
        this.jumpBuffer = 0;
        this.jumps++;
        if (callbacks && callbacks.onJump) callbacks.onJump(this.getHorizSpeed());
      } else {
        const climbSpeed = 215;
        let climbVy = 0;
        if (input.forward !== 0) {
          const dirSign = this.pitch < -0.55 ? -1 : 1;
          climbVy = input.forward * dirSign * climbSpeed;
        }
        this.vy = climbVy;
        this.vx = rightX * input.side * 135 + fwdX * input.forward * 70;
        this.vz = rightZ * input.side * 135 + fwdZ * input.forward * 70;

        this.x += this.vx * dt;
        this.resolveAxisX(solids);
        this.z += this.vz * dt;
        this.resolveAxisZ(solids);
        const oldY = this.y;
        this.y += this.vy * dt;
        this.resolveAxisY(oldY, solids);
        return;
      }
    } else {
      this.onLadder = false;
    }

    // Authentic CS KZ (GOKZ / KZT) physics specs vs BHOP / SURF:
    // KZ: sv_accelerate 6.5, sv_friction 5.2, sv_stopspeed 75, sv_airaccelerate 100, sv_jump_impulse 301.993
    const effectiveJumpVel = isKz ? 301.993 : (assist ? Math.max(this.cvars.jumpVel, 316) : this.cvars.jumpVel);
    const effectiveGroundAccel = isKz ? 6.5 : this.cvars.groundAccel;
    const effectiveFriction = isKz ? 5.2 : this.cvars.friction;
    const effectiveStopSpeed = isKz ? 75 : this.cvars.stopSpeed;

    let effectiveAirAccel = isKz ? 100 : this.cvars.airAccel;
    if (!isKz && isSurf) effectiveAirAccel = Math.max(effectiveAirAccel, 260);
    if (!isKz && assist) effectiveAirAccel = Math.max(effectiveAirAccel, 380);
    const effectiveAirCap = (!isKz && assist) ? 36 : this.cvars.airWishCap;
    const effectiveGrace = assist ? 0.62 : this.cvars.bhopGraceTime;
    const canCoyoteJump = !this.grounded && this.coyoteTimer > 0 && this.vy <= 40;
    let jumpedThisTick = false;

    if (this.grounded || (canCoyoteJump && wantJump)) {
      if (wantJump) {
        const speedBefore = this.getHorizSpeed();
        this.vy = effectiveJumpVel;
        this.grounded = false;
        this.groundBlock = null;
        this.bhopPadTime = 0;
        this.coyoteTimer = 0;
        this.jumpBuffer = 0;
        this.preStrafeBonus = 0;
        this.jumps++;
        jumpedThisTick = true;

        this.jumpStart = {
          x: this.x,
          y: this.y,
          z: this.z,
          preSpeed: speedBefore,
          maxAirSpeed: speedBefore,
          strafes: 0,
          lastSide: 0,
          airSyncGood: 0,
          airSyncTotal: 0
        };

        if (wishSpeed > 0) {
          this.airAccelerate(wishX, wishZ, this.cvars.maxWalkSpeed, effectiveAirAccel, dt, effectiveAirCap);
        }
        this.lastJumpGain = Math.round(this.getHorizSpeed() - speedBefore);
        if (callbacks && callbacks.onJump) callbacks.onJump(this.getHorizSpeed());
      } else {
        this.applyFriction(dt, effectiveFriction, effectiveStopSpeed);
        // Authentic CS KZ smooth ground pre-strafe (ramping 250 -> 276 u/s while turning cleanly with W+A/W+D)
        let groundWish = wishSpeed;
        if (isKz) {
          const diagonal = !this.crouching && input.forward !== 0 && input.side !== 0;
          const turnMatch = diagonal && (input.side * input.yawDelta < -0.0001);
          if (turnMatch) {
            this.preStrafeBonus = Math.min(26, this.preStrafeBonus + 95 * dt);
          } else {
            this.preStrafeBonus = Math.max(0, this.preStrafeBonus - 140 * dt);
          }
          if (wishSpeed > 0 && !this.crouching) {
            groundWish = this.cvars.maxWalkSpeed + this.preStrafeBonus;
          }
        }
        if (groundWish > 0) {
          this.accelerate(wishX, wishZ, groundWish, effectiveGroundAccel, dt);
        }
        const spd = this.getHorizSpeed();
        if (spd > 60) {
          this.stepDist += spd * dt;
          if (this.stepDist >= 105) {
            this.stepDist = 0;
            if (callbacks && callbacks.onStep) callbacks.onStep();
          }
        }
      }
    } else {
      if (this.coyoteTimer > 0) this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      this.preStrafeBonus = 0;
      const speedBefore = this.getHorizSpeed();
      if (wishSpeed > 0) {
        this.airAccelerate(wishX, wishZ, this.cvars.maxWalkSpeed, effectiveAirAccel, dt, effectiveAirCap);
      }
      if (!isKz && assist && input.side !== 0 && input.side * input.yawDelta < -0.0001) {
        const spd = this.getHorizSpeed();
        if (spd > 180) {
          const boost = 1 + 0.12 * dt;
          this.vx *= boost;
          this.vz *= boost;
        }
      }
      const speedAfter = this.getHorizSpeed();
      if (this.jumpStart) {
        if (speedAfter > this.jumpStart.maxAirSpeed) this.jumpStart.maxAirSpeed = speedAfter;
        if (input.side !== 0 && input.side !== this.jumpStart.lastSide) {
          this.jumpStart.strafes++;
          this.jumpStart.lastSide = input.side;
        }
      }
      if (Math.abs(input.yawDelta) > 0.00015 && input.side !== 0) {
        this.syncTotal++;
        const good = (input.side * input.yawDelta < 0 || speedAfter > speedBefore + 0.05);
        if (good) this.syncGood++;
        if (this.jumpStart) {
          this.jumpStart.airSyncTotal++;
          if (good) this.jumpStart.airSyncGood++;
        }
      }
    }

    // Half-gravity before move
    if (!this.grounded) {
      this.vy -= this.cvars.gravity * 0.5 * dt;
    }

    // Dynamic sub-stepping so even 3500+ u/s unlimited Surf speeds never tunnel through geometry
    const totalMove = Math.hypot(this.vx * dt, this.vy * dt, this.vz * dt);
    const steps = Math.max(1, Math.min(10, Math.ceil(totalMove / 8)));
    const subDt = dt / steps;
    const wasGrounded = this.grounded;
    let landingImpact = 0;
    let touchedRamp = false;
    this.rampBlock = null;

    for (let s = 0; s < steps; s++) {
      // 1. Axis-separated AABB collisions
      this.x += this.vx * subDt;
      this.resolveAxisX(solids);

      this.z += this.vz * subDt;
      this.resolveAxisZ(solids);

      const oldY = this.y;
      const oldVy = this.vy;
      this.y += this.vy * subDt;
      const hitGround = this.resolveAxisY(oldY, solids);
      if (hitGround && !wasGrounded && oldVy < -140) {
        landingImpact = Math.max(landingImpact, -oldVy);
      }

      // 2. Source Surf Ramp wedge plane collisions (ClipVelocity slide without ground friction!)
      if (this.resolveSurfRamps(oldY, solids, subDt)) {
        touchedRamp = true;
      }
    }

    this.onRamp = touchedRamp;
    if (touchedRamp) {
      // Steep surf ramp: always airborne (zero ground friction!)
      this.grounded = false;
      this.groundBlock = null;
      this.bhopPadTime = 0;
    }

    // Second half-gravity
    if (!this.grounded) {
      this.vy -= this.cvars.gravity * 0.5 * dt;
    }

    // Verify ground support on flat blocks
    if (this.grounded && !jumpedThisTick) {
      const support = this.findGroundSupport(solids);
      if (!support) {
        this.grounded = false;
        this.groundBlock = null;
        this.bhopPadTime = 0;
        if (assist) this.coyoteTimer = 0.11;
      } else {
        this.groundBlock = support;
      }
    }

    if (this.grounded) {
      this.coyoteTimer = assist ? 0.11 : this.cvars.coyoteTime;
    }

    if (landingImpact > 0 && !touchedRamp) {
      if (callbacks && callbacks.onLand) callbacks.onLand(landingImpact);
      if (isKz && this.jumpStart && Math.abs(this.y - this.jumpStart.y) <= 4) {
        const dist = Math.hypot(this.x - this.jumpStart.x, this.z - this.jumpStart.z) + HULL.HALF_W * 2;
        if (dist >= 210 && callbacks && callbacks.onLongjump) {
          const syncPct = this.jumpStart.airSyncTotal > 0
            ? Math.round((this.jumpStart.airSyncGood / this.jumpStart.airSyncTotal) * 100)
            : 100;
          callbacks.onLongjump({
            dist,
            pre: Math.round(this.jumpStart.preSpeed),
            max: Math.round(this.jumpStart.maxAirSpeed),
            strafes: this.jumpStart.strafes,
            sync: syncPct
          });
        }
      }
      this.jumpStart = null;
    }

    const spdNow = this.getHorizSpeed();
    if (spdNow > this.maxSpeed) this.maxSpeed = spdNow;

    // Special block interactions
    if (this.grounded && this.groundBlock) {
      const gb = this.groundBlock;
      if (gb.type === 'boost') {
        if (gb.boostVel) {
          this.vx = gb.boostVel[0];
          this.vy = gb.boostVel[1];
          this.vz = gb.boostVel[2];
        } else {
          this.vy = 460;
        }
        this.grounded = false;
        this.groundBlock = null;
        this.bhopPadTime = 0;
        if (callbacks && callbacks.onBoost) callbacks.onBoost(gb);
      } else if (gb.type === 'bhop') {
        this.bhopPadTime += dt;
        if (this.bhopPadTime > effectiveGrace) {
          this.bhopPadTime = 0;
          if (callbacks && callbacks.onBhopFail) callbacks.onBhopFail(gb);
        }
      } else {
        this.bhopPadTime = 0;
      }
    } else {
      this.bhopPadTime = 0;
    }
  }

  // True Source-style Surf Wedge Collision + ClipVelocity Slide
  resolveSurfRamps(oldY, solids, subDt = TICK_DT) {
    const hw = HULL.HALF_W;
    let hitAny = false;

    for (let i = 0; i < solids.length; i++) {
      const r = solids[i];
      if (r.shape !== 'ramp') continue;

      // Broadphase AABB check
      if (this.x + hw <= r.minX || this.x - hw >= r.maxX) continue;
      if (this.z + hw <= r.minZ || this.z - hw >= r.maxZ) continue;
      if (this.y >= r.maxY + 2 || this.y + this.height <= r.minY) continue;

      // Bottom face ceiling bonk when jumping from underneath a floating ramp
      if (oldY + this.height <= r.minY + 4 && this.vy > 0) {
        this.y = r.minY - this.height;
        this.vy = 0;
        continue;
      }

      // Compute slope coordinate perpendicular to ramp's run axis
      // axis === 'z': cross-section is X-Y (ramp runs along Z)
      // axis === 'x': cross-section is Z-Y (ramp runs along X)
      const isZAxis = r.axis !== 'x';
      const rel = isZAxis ? (this.x - r.cx) : (this.z - r.cz);
      const halfSpan = isZAxis ? r.w / 2 : r.d / 2;

      let slopeSign = 0; // -1 = negative side (-X or -Z), +1 = positive side (+X or +Z)
      if (r.side === 'left') slopeSign = -1;
      else if (r.side === 'right') slopeSign = 1;
      else slopeSign = rel < 0 ? -1 : 1; // Double-sided A-frame spine

      // For a single-sided ramp, check solid vertical back wall beyond its vertical edge
      if (r.side === 'left' && rel > halfSpan - 2) {
        const push = (halfSpan + hw) - rel;
        if (push > 0 && this.y < r.maxY - 6) {
          if (isZAxis) { this.x += push; if (this.vx < 0) this.vx = 0; }
          else { this.z += push; if (this.vz < 0) this.vz = 0; }
        }
        continue;
      }
      if (r.side === 'right' && rel < -halfSpan + 2) {
        const push = rel - (-halfSpan - hw);
        if (push > 0 && this.y < r.maxY - 6) {
          if (isZAxis) { this.x -= push; if (this.vx > 0) this.vx = 0; }
          else { this.z -= push; if (this.vz > 0) this.vz = 0; }
        }
        continue;
      }

      // Slope plane passes through apex (rel = 0, y = r.maxY) and edge (rel = slopeSign * halfSpan, y = r.minY)
      const runSpan = r.side === 'both' ? halfSpan : r.w;
      const slopeW = r.side === 'both' ? halfSpan : (isZAxis ? r.w : r.d);
      const slopeH = r.h;
      const invLen = 1 / Math.hypot(slopeH, slopeW);

      // Outward unit normal pointing UP and OUTWARD along slopeSign
      const nSide = slopeSign * slopeH * invLen;
      const ny = slopeW * invLen;
      const nx = isZAxis ? nSide : 0;
      const nz = isZAxis ? 0 : nSide;

      // Closest bottom corner of player's hull facing the slope
      const contactRel = rel - slopeSign * hw;
      const apexRel = r.side === 'both' ? 0 : -slopeSign * halfSpan;
      const signedDist = (contactRel - apexRel) * nSide + (this.y - r.maxY) * ny;

      if (signedDist < 0 && signedDist > -90) {
        // Push player out along slope normal
        const pen = -signedDist + 0.05;
        this.x += nx * pen;
        this.y += ny * pen;
        this.z += nz * pen;

        // Source PM_ClipVelocity: remove velocity into ramp, preserve ALL tangential surf momentum!
        const into = this.vx * nx + this.vy * ny + this.vz * nz;
        if (into < 0) {
          this.vx -= nx * into;
          this.vy -= ny * into;
          this.vz -= nz * into;
        }

        // Authentic CS Surf ramp glide: convert slope dive & ramp hug into unlimited forward speed,
        // and allow smooth upward flick-launch at ramp tail based on camera pitch!
        const runVel = isZAxis ? this.vz : this.vx;
        const lookRun = isZAxis ? -Math.cos(this.yaw) : -Math.sin(this.yaw);
        const runSign = Math.abs(runVel) > 25 ? Math.sign(runVel) : (Math.sign(lookRun) || -1);
        const surfSubDt = subDt;

        // Smooth downhill surf acceleration (stronger when diving down the ramp, unlimited speed!)
        const pitchSin = Math.sin(this.pitch);
        const diveBonus = Math.max(0, -pitchSin) * 620;
        const surfAccel = (460 + diveBonus) * surfSubDt;
        if (isZAxis) {
          this.vz += runSign * surfAccel;
        } else {
          this.vx += runSign * surfAccel;
        }

        // Smooth vertical board steering ALONG the ramp tangent (keeps you glued to the ramp while carving up to launch!)
        const hSpd = Math.hypot(this.vx, this.vz);
        if (hSpd > 260) {
          const targetVy = pitchSin * Math.min(hSpd * 0.9, 1200);
          const deltaVy = (targetVy - this.vy) * Math.min(1, surfSubDt * 12.0);
          // Project delta along the slope's upward/downward tangent so carving up never detaches early!
          const tanY = Math.abs(nSide);
          const tanSide = -slopeSign * ny;
          const stepAlongSlope = deltaVy / Math.max(0.25, tanY);
          this.vy += stepAlongSlope * tanY;
          if (isZAxis) this.vx += stepAlongSlope * tanSide;
          else this.vz += stepAlongSlope * tanSide;
          const into2 = this.vx * nx + this.vy * ny + this.vz * nz;
          if (into2 < 0) {
            this.vx -= nx * into2;
            this.vy -= ny * into2;
            this.vz -= nz * into2;
          }
        }
        hitAny = true;
        this.rampBlock = r;
      }
    }

    return hitAny;
  }

  findTouchingLadder(solids) {
    const hw = HULL.HALF_W + 4;
    for (let i = 0; i < solids.length; i++) {
      const b = solids[i];
      if (b.type !== 'ladder') continue;
      if (this.x + hw > b.minX && this.x - hw < b.maxX &&
          this.z + hw > b.minZ && this.z - hw < b.maxZ &&
          this.y + this.height > b.minY && this.y < b.maxY + 4) {
        return b;
      }
    }
    return null;
  }

  resolveAxisX(solids) {
    const hw = HULL.HALF_W;
    const minY = this.y + 0.6;
    const maxY = this.y + this.height - 0.6;
    const minZ = this.z - hw + 0.05;
    const maxZ = this.z + hw - 0.05;

    for (let i = 0; i < solids.length; i++) {
      const b = solids[i];
      if (b.shape === 'ramp' || b.type === 'ladder' || b.noCollide) continue;
      if (maxY <= b.minY || minY >= b.maxY) continue;
      if (maxZ <= b.minZ || minZ >= b.maxZ) continue;
      if (this.x + hw > b.minX && this.x - hw < b.maxX) {
        if (this.vx > 0) this.x = b.minX - hw;
        else if (this.vx < 0) this.x = b.maxX + hw;
        this.vx = 0;
      }
    }
  }

  resolveAxisZ(solids) {
    const hw = HULL.HALF_W;
    const minY = this.y + 0.6;
    const maxY = this.y + this.height - 0.6;
    const minX = this.x - hw + 0.05;
    const maxX = this.x + hw - 0.05;

    for (let i = 0; i < solids.length; i++) {
      const b = solids[i];
      if (b.shape === 'ramp' || b.type === 'ladder' || b.noCollide) continue;
      if (maxY <= b.minY || minY >= b.maxY) continue;
      if (maxX <= b.minX || minX >= b.maxX) continue;
      if (this.z + hw > b.minZ && this.z - hw < b.maxZ) {
        if (this.vz > 0) this.z = b.minZ - hw;
        else if (this.vz < 0) this.vz = b.maxZ + hw;
        this.vz = 0;
      }
    }
  }

  resolveAxisY(oldY, solids) {
    const hw = HULL.HALF_W - 0.05;
    const minX = this.x - hw;
    const maxX = this.x + hw;
    const minZ = this.z - hw;
    const maxZ = this.z + hw;

    let landed = false;
    for (let i = 0; i < solids.length; i++) {
      const b = solids[i];
      if (b.shape === 'ramp' || b.type === 'ladder' || b.noCollide) continue;
      if (maxX <= b.minX || minX >= b.maxX) continue;
      if (maxZ <= b.minZ || minZ >= b.maxZ) continue;

      if (this.vy <= 0) {
        if (oldY >= b.maxY - 2.5 && this.y <= b.maxY + 0.05) {
          this.y = b.maxY;
          this.vy = 0;
          this.grounded = true;
          this.groundBlock = b;
          landed = true;
        }
      } else {
        if (oldY + this.height <= b.minY + 2.5 && this.y + this.height >= b.minY) {
          this.y = b.minY - this.height;
          this.vy = 0;
        }
      }
    }
    return landed;
  }

  findGroundSupport(solids) {
    const hw = HULL.HALF_W - 0.05;
    const minX = this.x - hw;
    const maxX = this.x + hw;
    const minZ = this.z - hw;
    const maxZ = this.z + hw;

    for (let i = 0; i < solids.length; i++) {
      const b = solids[i];
      if (b.shape === 'ramp' || b.type === 'ladder' || b.noCollide) continue;
      if (maxX <= b.minX || minX >= b.maxX) continue;
      if (maxZ <= b.minZ || minZ >= b.maxZ) continue;
      if (Math.abs(this.y - b.maxY) <= 1.2) {
        return b;
      }
    }
    return null;
  }
}
