// 128Hz Source/CS-style BHOP Movement & Axis-Separated AABB Physics Engine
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
  airAccel: 150,       // 100 = classic CS:S, 150 = smooth browser BHOP, 1000 = easy surf/bhop
  airWishCap: 30,
  friction: 4.0,
  stopSpeed: 100,
  jumpVel: 302,        // ~57u jump height, ~0.755s airtime
  startSpeedCap: 290,  // Prevent pre-strafe speed exploits leaving Start Zone
  bhopGraceTime: 0.24, // Grace time on orange BHOP pad before teleporting to stage start
  coyoteTime: 0.0,     // Edge forgiveness window (enabled in mobile assist mode)
  mobileAssist: false, // Gentle air-strafe boost + extra grace time for touch play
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
    this.groundBlock = null;
    this.bhopPadTime = 0;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.stepDist = 0;
    this.lastJumpGain = 0;
    this.syncGood = 0;
    this.syncTotal = 0;
    this.jumps = 0;
    this.maxSpeed = 0;
  }

  getHorizSpeed() {
    return Math.hypot(this.vx, this.vz);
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
        // Source crouch-jump: pull feet up in mid-air without jerking camera eye height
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

  applyFriction(dt) {
    const speed = this.getHorizSpeed();
    if (speed < 0.1) {
      this.vx = 0;
      this.vz = 0;
      return;
    }
    const control = speed < this.cvars.stopSpeed ? this.cvars.stopSpeed : speed;
    const drop = control * this.cvars.friction * dt;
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

    // Jump buffer for scroll-wheel / crisp manual hops
    if (input.jumpPressed) {
      this.jumpBuffer = 8; // ~62ms buffer
    } else if (this.jumpBuffer > 0) {
      this.jumpBuffer--;
    }

    this.updateCrouch(input.crouch, solids);

    // Compute horizontal wish direction from yaw + WASD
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

    const wantJump = (this.cvars.autoBhop && input.jumpHeld) || this.jumpBuffer > 0;
    const assist = Boolean(this.cvars.mobileAssist);
    const effectiveJumpVel = assist ? Math.max(this.cvars.jumpVel, 316) : this.cvars.jumpVel;
    const effectiveAirAccel = assist ? Math.max(this.cvars.airAccel, 380) : this.cvars.airAccel;
    const effectiveAirCap = assist ? 36 : this.cvars.airWishCap;
    const effectiveGrace = assist ? 0.62 : this.cvars.bhopGraceTime;
    const canCoyoteJump = !this.grounded && this.coyoteTimer > 0 && this.vy <= 40;
    let jumpedThisTick = false;

    if (this.grounded || (canCoyoteJump && wantJump)) {
      if (wantJump) {
        // Frictionless BHOP takeoff (or mobile coyote-edge rescue jump)!
        const speedBefore = this.getHorizSpeed();
        this.vy = effectiveJumpVel;
        this.grounded = false;
        this.groundBlock = null;
        this.bhopPadTime = 0;
        this.coyoteTimer = 0;
        this.jumpBuffer = 0;
        this.jumps++;
        jumpedThisTick = true;

        // Apply slight air-accel even on jump tick (Source behavior)
        if (wishSpeed > 0) {
          this.airAccelerate(wishX, wishZ, this.cvars.maxWalkSpeed, effectiveAirAccel, dt, effectiveAirCap);
        }
        this.lastJumpGain = Math.round(this.getHorizSpeed() - speedBefore);
        if (callbacks && callbacks.onJump) callbacks.onJump(this.getHorizSpeed());
      } else {
        this.applyFriction(dt);
        if (wishSpeed > 0) {
          this.accelerate(wishX, wishZ, wishSpeed, this.cvars.groundAccel, dt);
        }
        // Footstep rhythm when walking on safe platforms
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
      // Airborne: Source Air Strafing
      if (this.coyoteTimer > 0) this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      const speedBefore = this.getHorizSpeed();
      if (wishSpeed > 0) {
        this.airAccelerate(wishX, wishZ, this.cvars.maxWalkSpeed, effectiveAirAccel, dt, effectiveAirCap);
      }
      // Mobile assist: gentle forward momentum aid when strafing cleanly with touch keys
      if (assist && input.side !== 0 && input.side * input.yawDelta < -0.0001) {
        const spd = this.getHorizSpeed();
        if (spd > 180 && spd < 720) {
          const boost = 1 + 0.12 * dt;
          this.vx *= boost;
          this.vz *= boost;
        }
      }
      // Track air-strafe sync when actively steering in air
      if (Math.abs(input.yawDelta) > 0.00015 && input.side !== 0) {
        this.syncTotal++;
        // Turning right (yawDelta < 0) with D (side > 0) or left (yawDelta > 0) with A (side < 0)
        if (input.side * input.yawDelta < 0 || this.getHorizSpeed() > speedBefore + 0.05) {
          this.syncGood++;
        }
      }
    }

    // Half-gravity before move (symplectic / Source style)
    if (!this.grounded) {
      this.vy -= this.cvars.gravity * 0.5 * dt;
    }

    // Sub-step move at very high speeds to prevent any tunneling
    const totalMove = Math.hypot(this.vx * dt, this.vy * dt, this.vz * dt);
    const steps = totalMove > 10 ? 2 : 1;
    const subDt = dt / steps;
    const wasGrounded = this.grounded;
    let landingImpact = 0;

    for (let s = 0; s < steps; s++) {
      // 1. Move X
      this.x += this.vx * subDt;
      this.resolveAxisX(solids);

      // 2. Move Z
      this.z += this.vz * subDt;
      this.resolveAxisZ(solids);

      // 3. Move Y
      const oldY = this.y;
      const oldVy = this.vy;
      this.y += this.vy * subDt;
      const hitGround = this.resolveAxisY(oldY, solids);
      if (hitGround && !wasGrounded && oldVy < -140) {
        landingImpact = Math.max(landingImpact, -oldVy);
      }
    }

    // Second half-gravity
    if (!this.grounded) {
      this.vy -= this.cvars.gravity * 0.5 * dt;
    }

    // Verify we still have ground directly underneath when walking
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

    if (landingImpact > 0 && callbacks && callbacks.onLand) {
      callbacks.onLand(landingImpact);
    }

    // Track peak speed
    const spdNow = this.getHorizSpeed();
    if (spdNow > this.maxSpeed) this.maxSpeed = spdNow;

    // Special block interactions when grounded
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

  resolveAxisX(solids) {
    const hw = HULL.HALF_W;
    const minY = this.y + 0.6;
    const maxY = this.y + this.height - 0.6;
    const minZ = this.z - hw + 0.05;
    const maxZ = this.z + hw - 0.05;

    for (let i = 0; i < solids.length; i++) {
      const b = solids[i];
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
      if (maxY <= b.minY || minY >= b.maxY) continue;
      if (maxX <= b.minX || minX >= b.maxX) continue;
      if (this.z + hw > b.minZ && this.z - hw < b.maxZ) {
        if (this.vz > 0) this.z = b.minZ - hw;
        else if (this.vz < 0) this.z = b.maxZ + hw;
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
      if (maxX <= b.minX || minX >= b.maxX) continue;
      if (maxZ <= b.minZ || minZ >= b.maxZ) continue;
      if (Math.abs(this.y - b.maxY) <= 1.2) {
        return b;
      }
    }
    return null;
  }
}
