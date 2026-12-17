import * as THREE from '../vendor/three.module.min.js';

export const GHOST_HZ = 20;
const GHOST_DT = 1 / GHOST_HZ;
const MAX_RECORD_SECONDS = 3600;
const MAX_RECORD_FRAMES = GHOST_HZ * MAX_RECORD_SECONDS + 2;
const MAX_REPLAY_FRAMES = 3000;
export const GHOST_MAX_REPLAY_CHARS = 114000;
const TRAIL_POINTS = 28;

function formatGhostTime(sec) {
  if (!isFinite(sec) || sec < 0) return '00:00.00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec - Math.floor(sec)) * 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function shortestAngleDiff(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function resampleGhostFrames(rawFrames, rawCount, targetCount) {
  if (targetCount === rawCount) return rawFrames.slice(0, rawCount * 6);
  const out = new Array(targetCount * 6);
  const last = rawCount - 1;
  for (let j = 0; j < targetCount; j++) {
    const src = targetCount > 1 ? (j * last) / (targetCount - 1) : 0;
    const i0 = Math.min(last, Math.floor(src));
    const i1 = Math.min(last, i0 + 1);
    const t = Math.max(0, Math.min(1, src - i0));
    const b0 = i0 * 6;
    const b1 = i1 * 6;
    const o = j * 6;
    const yaw0 = rawFrames[b0 + 3];
    const yaw1 = rawFrames[b1 + 3];
    out[o] = Math.round((rawFrames[b0] + (rawFrames[b1] - rawFrames[b0]) * t) * 10) / 10;
    out[o + 1] = Math.round((rawFrames[b0 + 1] + (rawFrames[b1 + 1] - rawFrames[b0 + 1]) * t) * 10) / 10;
    out[o + 2] = Math.round((rawFrames[b0 + 2] + (rawFrames[b1 + 2] - rawFrames[b0 + 2]) * t) * 10) / 10;
    out[o + 3] = Math.round((yaw0 + shortestAngleDiff(yaw0, yaw1) * t) * 100) / 100;
    out[o + 4] = Math.round(rawFrames[b0 + 4] + (rawFrames[b1 + 4] - rawFrames[b0 + 4]) * t);
    out[o + 5] = (rawFrames[b0 + 5] + (rawFrames[b1 + 5] - rawFrames[b0 + 5]) * t) >= 0.5 ? 1 : 0;
  }
  return out;
}

// Long maps can easily outlast the old 3-minute replay cap. Resample the full run
// to a safe frame count while preserving replay duration, then verify the JSON size
// stays below the Cloudflare Worker / Durable Object value limits.
export function compactGhostReplay(rawFrames, sourceHz = GHOST_HZ, duration = 0, opts = {}) {
  if (!Array.isArray(rawFrames)) return { hz: GHOST_HZ, frames: [] };
  const rawCount = Math.floor(rawFrames.length / 6);
  const ready = rawFrames.slice(0, rawCount * 6);
  if (rawCount < 2) return { hz: sourceHz, frames: ready };

  const safeSourceHz = Number(sourceHz) > 0 ? Number(sourceHz) : GHOST_HZ;
  const maxFrames = Math.max(12, Math.min(4000, Math.round(opts.maxFrames || MAX_REPLAY_FRAMES)));
  const maxChars = Math.max(2048, Math.round(opts.maxChars || GHOST_MAX_REPLAY_CHARS));
  const rawDuration = (rawCount - 1) / safeSourceHz;
  const replayDuration = Number(duration) > 0 ? Number(duration) : rawDuration;

  let targetCount = Math.min(rawCount, maxFrames);
  while (true) {
    const frames = resampleGhostFrames(ready, rawCount, targetCount);
    const chars = JSON.stringify(frames).length;
    if (chars <= maxChars || targetCount <= 12) {
      const hz = targetCount === rawCount
        ? safeSourceHz
        : (targetCount - 1) / Math.max(0.01, replayDuration);
      return {
        hz: Math.max(0.1, Math.min(30, Math.round(hz * 1000) / 1000)),
        frames
      };
    }
    targetCount = Math.max(12, Math.floor(targetCount * 0.9));
  }
}

function makeGhostTagTexture(title, sub) {
  const canvas = document.createElement('canvas');
  canvas.width = 448;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(14, 18, 26, 0.78)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(12, 10, canvas.width - 24, canvas.height - 20, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(title, canvas.width / 2, 34, canvas.width - 44);

  ctx.font = 'bold 20px ui-monospace, Consolas, monospace';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(sub, canvas.width / 2, 64, canvas.width - 44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Compact 20Hz run recorder (flat numeric array: [x, y, z, yaw, speed, crouch, ...])
export class GhostRecorder {
  constructor() {
    this.frames = [];
    this.accum = 0;
    this.recording = false;
  }

  start(initialState) {
    this.frames = [];
    this.accum = 0;
    this.recording = true;
    if (initialState) this.pushFrame(initialState);
  }

  stop() {
    this.recording = false;
  }

  clear() {
    this.frames = [];
    this.accum = 0;
    this.recording = false;
  }

  pushFrame(st) {
    if (this.frames.length >= MAX_RECORD_FRAMES * 6) return;
    this.frames.push(
      Math.round(st.x * 10) / 10,
      Math.round(st.y * 10) / 10,
      Math.round(st.z * 10) / 10,
      Math.round(st.yaw * 100) / 100,
      Math.round(st.speed),
      st.crouching ? 1 : 0
    );
  }

  sample(dt, st) {
    if (!this.recording) return;
    this.accum += dt;
    while (this.accum >= GHOST_DT) {
      this.accum -= GHOST_DT;
      this.pushFrame(st);
    }
  }

  finish(finalState) {
    if (this.recording && finalState) this.pushFrame(finalState);
    this.recording = false;
    return this.frames.slice();
  }
}

// 3D Golden WR Ghost Bot with smooth interpolation + glowing air-strafe trail
export class GhostPlayer {
  constructor(scene) {
    this.scene = scene;
    this.enabled = true;
    this.data = null;        // { nick, time, maxSpeed, hz, frames, source }
    this.playTime = 0;
    this.lastTagBucket = -1;

    this.root = new THREE.Group();
    this.root.visible = false;
    this.scene.add(this.root);

    // Translucent golden holographic body + wireframe outline
    const bodyGeo = new THREE.BoxGeometry(26, 46, 20);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.2,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    this.body = new THREE.Mesh(bodyGeo, bodyMat);
    this.body.position.y = 23;
    this.root.add(this.body);

    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      wireframe: true,
      transparent: true,
      opacity: 0.32
    });
    this.bodyWire = new THREE.Mesh(bodyGeo, wireMat);
    this.body.add(this.bodyWire);

    const headMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    this.head = new THREE.Mesh(new THREE.BoxGeometry(18, 18, 18), headMat);
    this.head.position.y = 58;
    this.root.add(this.head);

    this.visor = new THREE.Mesh(
      new THREE.BoxGeometry(14, 6, 3),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    this.visor.position.set(0, 59, -8.5);
    this.root.add(this.visor);

    // Overhead WR badge
    const tagMat = new THREE.SpriteMaterial({ transparent: true, depthTest: false });
    this.tagSprite = new THREE.Sprite(tagMat);
    this.tagSprite.position.set(0, 88, 0);
    this.tagSprite.scale.set(78, 16.5, 1);
    this.tagSprite.renderOrder = 22;
    this.root.add(this.tagSprite);

    // Air-strafe ribbon trail in world space
    this.trailHistory = [];
    this.trailPositions = new Float32Array(TRAIL_POINTS * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    const trailMat = new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.55
    });
    this.trailLine = new THREE.Line(trailGeo, trailMat);
    this.trailLine.frustumCulled = false;
    this.trailLine.visible = false;
    this.scene.add(this.trailLine);
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    const show = this.enabled && Boolean(this.data);
    this.root.visible = show;
    this.trailLine.visible = show && this.trailHistory.length >= 2;
  }

  clear() {
    this.data = null;
    this.playTime = 0;
    this.trailHistory = [];
    this.root.visible = false;
    this.trailLine.visible = false;
  }

  load(ghostData, source = 'WR') {
    if (!ghostData || !Array.isArray(ghostData.frames) || ghostData.frames.length < 12) {
      this.clear();
      return false;
    }
    this.data = {
      nick: ghostData.nick || 'WR Bot',
      time: Number(ghostData.time) || 0,
      maxSpeed: Math.round(Number(ghostData.maxSpeed) || 0),
      hz: ghostData.hz || GHOST_HZ,
      frames: ghostData.frames,
      source
    };
    this.playTime = 0;
    this.lastTagBucket = -1;
    this.trailHistory = [];
    this.setEnabled(this.enabled);
    this.refreshTag(0, 0, true);
    return true;
  }

  refreshTag(speed, elapsed, force = false) {
    if (!this.data) return;
    const bucket = Math.floor(elapsed * 5);
    if (!force && bucket === this.lastTagBucket) return;
    this.lastTagBucket = bucket;

    const prefix = this.data.source === 'PB' ? '★ PB' : '★ WR';
    const title = `${prefix} · ${this.data.nick} (${formatGhostTime(this.data.time)})`;
    const sub = `${Math.round(speed)} u/s · ${formatGhostTime(elapsed)}`;
    const tex = makeGhostTagTexture(title, sub);
    if (this.tagSprite.material.map) this.tagSprite.material.map.dispose();
    this.tagSprite.material.map = tex;
    this.tagSprite.material.needsUpdate = true;
  }

  update(dt) {
    if (!this.data || !this.enabled) return;

    const f = this.data.frames;
    const count = Math.floor(f.length / 6);
    if (count < 2) return;

    const frameDur = 1 / this.data.hz;
    const runDuration = Math.max(frameDur, (count - 1) * frameDur);
    const startPause = 1.0;
    const endPause = 1.4;
    const totalCycle = startPause + runDuration + endPause;

    this.playTime = (this.playTime + dt) % totalCycle;

    let runElapsed = 0;
    let resetTrail = false;
    if (this.playTime < startPause) {
      runElapsed = 0;
      resetTrail = true;
    } else if (this.playTime > startPause + runDuration) {
      runElapsed = runDuration;
    } else {
      runElapsed = this.playTime - startPause;
    }

    const exactIdx = runElapsed / frameDur;
    const i0 = Math.min(count - 1, Math.floor(exactIdx));
    const i1 = Math.min(count - 1, i0 + 1);
    const t = exactIdx - i0;

    const b0 = i0 * 6;
    const b1 = i1 * 6;

    const x = f[b0] + (f[b1] - f[b0]) * t;
    const y = f[b0 + 1] + (f[b1 + 1] - f[b0 + 1]) * t;
    const z = f[b0 + 2] + (f[b1 + 2] - f[b0 + 2]) * t;
    const yaw = f[b0 + 3] + shortestAngleDiff(f[b0 + 3], f[b1 + 3]) * t;
    const speed = f[b0 + 4] + (f[b1 + 4] - f[b0 + 4]) * t;
    const crouching = f[b0 + 5] === 1;

    this.root.position.set(x, y, z);
    this.root.rotation.y = yaw;
    this.root.visible = true;

    // Smooth crouch pose
    const targetScale = crouching ? 0.72 : 1.0;
    this.body.scale.y += (targetScale - this.body.scale.y) * Math.min(1, dt * 14);
    this.body.position.y = 23 * this.body.scale.y;
    this.head.position.y = 46 * this.body.scale.y + 11;
    this.visor.position.y = this.head.position.y + 1;
    this.tagSprite.position.y = this.head.position.y + 28;

    this.refreshTag(speed, runElapsed, false);

    // Update glowing strafe trail
    if (resetTrail) {
      this.trailHistory = [];
      this.trailLine.visible = false;
      return;
    }

    const lastPt = this.trailHistory[this.trailHistory.length - 1];
    if (!lastPt || Math.hypot(x - lastPt[0], y - lastPt[1], z - lastPt[2]) > 14) {
      this.trailHistory.push([x, y + 18, z]);
      if (this.trailHistory.length > TRAIL_POINTS) this.trailHistory.shift();
    }

    if (this.trailHistory.length >= 2) {
      const len = this.trailHistory.length;
      for (let i = 0; i < TRAIL_POINTS; i++) {
        const pt = this.trailHistory[Math.min(i, len - 1)];
        this.trailPositions[i * 3] = pt[0];
        this.trailPositions[i * 3 + 1] = pt[1];
        this.trailPositions[i * 3 + 2] = pt[2];
      }
      this.trailLine.geometry.attributes.position.needsUpdate = true;
      this.trailLine.geometry.setDrawRange(0, len);
      this.trailLine.visible = true;
    }
  }
}
