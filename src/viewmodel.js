import * as THREE from '../vendor/three.module.min.js';

export const KNIFE_SKINS = {
  fade: {
    name: '幻彩渐变 · Fade',
    stops: ['#fde047', '#fb7185', '#c084fc', '#38bdf8'],
    emissive: 0xd946ef,
    trailColor: 0xf472b6,
    sparkColors: [0xfde047, 0xf472b6, 0x38bdf8, 0xc084fc],
    handleAccent: 0xf472b6
  },
  sapphire: {
    name: '蓝宝石多普勒 · Sapphire',
    stops: ['#0284c7', '#2563eb', '#38bdf8', '#a5f3fc'],
    emissive: 0x0ea5e9,
    trailColor: 0x38bdf8,
    sparkColors: [0x38bdf8, 0x60a5fa, 0xe0f2fe, 0x818cf8],
    handleAccent: 0x38bdf8
  },
  ruby: {
    name: '炽焰红宝石 · Ruby',
    stops: ['#991b1b', '#e11d48', '#f97316', '#fde047'],
    emissive: 0xf43f5e,
    trailColor: 0xfb7185,
    sparkColors: [0xf43f5e, 0xf97316, 0xfde047, 0xfda4af],
    handleAccent: 0xfb7185
  },
  emerald: {
    name: '伽马绿宝石 · Emerald',
    stops: ['#065f46', '#10b981', '#34d399', '#a7f3d0'],
    emissive: 0x10b981,
    trailColor: 0x34d399,
    sparkColors: [0x34d399, 0x2dd4bf, 0xa7f3d0, 0xfef08a],
    handleAccent: 0x34d399
  }
};

function makeBladeSkinTexture(skin) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Rich metallic gradient
  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  const stops = skin.stops;
  stops.forEach((col, i) => grad.addColorStop(i / (stops.length - 1), col));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Subtle Doppler/Damascus plasma swirls
  ctx.globalAlpha = 0.22;
  for (let i = 0; i < 14; i++) {
    ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : stops[i % stops.length];
    ctx.lineWidth = 4 + (i % 4) * 2;
    ctx.beginPath();
    const y0 = (i / 14) * 128;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(85, y0 - 22, 170, y0 + 22, 256, y0 - 8);
    ctx.stroke();
  }

  // Razor edge bright highlight
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSparkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.65, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function easeInOutQuad(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

// Articulated 3-Part VFX Butterfly Knife (Balisong) with 3 Flashy Inspect Tricks + Ribbon Trail + Sparks
export function createKnifeViewmodel(initialSkin = 'fade') {
  // Wrapper attached directly to FPS camera (holds both the knife and camera-space VFX)
  const container = new THREE.Group();

  // Base resting pose (angled cleanly in bottom-right showing full curved blade & dual handles)
  const BASE_POS = new THREE.Vector3(8.6, -7.8, -16.8);
  const BASE_ROT = new THREE.Euler(0.16, -0.76, 0.24);

  const root = new THREE.Group();
  root.position.copy(BASE_POS);
  root.rotation.copy(BASE_ROT);
  container.add(root);

  // Spin pivot right around the balisong tang (for smooth finger twirls & aerial flips)
  const spinPivot = new THREE.Group();
  root.add(spinPivot);

  let currentSkinKey = KNIFE_SKINS[initialSkin] ? initialSkin : 'fade';
  let skin = KNIFE_SKINS[currentSkinKey];
  let bladeTex = makeBladeSkinTexture(skin);

  // Materials
  const bladeMat = new THREE.MeshStandardMaterial({
    map: bladeTex,
    roughness: 0.16,
    metalness: 0.86,
    emissive: new THREE.Color(skin.emissive),
    emissiveIntensity: 0.34
  });

  const auraMat = new THREE.MeshBasicMaterial({
    color: skin.trailColor,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const handleFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1a202a,
    roughness: 0.55,
    metalness: 0.55
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.9
  });

  const handleGlowMat = new THREE.MeshBasicMaterial({
    color: skin.handleAccent,
    transparent: true,
    opacity: 0.85
  });

  // ==================== 1. CURVED CS BUTTERFLY BLADE ====================
  const bladeGroup = new THREE.Group();
  spinPivot.add(bladeGroup);

  const bladeShape = new THREE.Shape();
  // Classic curved CS:GO Butterfly Knife silhouette (extends along +X, then rotated to -Z)
  bladeShape.moveTo(0, -0.55);
  bladeShape.quadraticCurveTo(3.2, -1.18, 7.6, -0.52);
  bladeShape.quadraticCurveTo(9.4, -0.1, 10.6, 0.65);  // Swept razor tip
  bladeShape.quadraticCurveTo(8.5, 1.05, 6.0, 0.78);
  bladeShape.lineTo(4.2, 0.96);                         // Top thumb jimping hump
  bladeShape.lineTo(1.2, 0.62);
  bladeShape.lineTo(0, 0.58);
  bladeShape.closePath();

  // Iconic teardrop cutout holes in the butterfly blade
  const hole1 = new THREE.Path();
  hole1.absellipse(2.6, 0.08, 0.65, 0.22, 0, Math.PI * 2, false, 0);
  bladeShape.holes.push(hole1);
  const hole2 = new THREE.Path();
  hole2.absellipse(4.4, 0.06, 0.52, 0.17, 0, Math.PI * 2, false, 0);
  bladeShape.holes.push(hole2);

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2
  });
  bladeGeo.translate(0, 0, -0.14);

  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladeMesh.rotation.y = Math.PI / 2; // Now extends along -Z (from z = 0 to z = -10.6)
  bladeGroup.add(bladeMesh);

  // Subtle glowing energy shell around blade for VFX shimmer
  const auraMesh = new THREE.Mesh(bladeGeo, auraMat);
  auraMesh.rotation.y = Math.PI / 2;
  auraMesh.scale.set(1.03, 1.09, 1.25);
  bladeGroup.add(auraMesh);

  // Tang pins & bolster
  const tang = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, 1.3), steelMat);
  tang.position.set(0, 0, 0.2);
  bladeGroup.add(tang);

  // Invisible anchor nodes on blade for trail & sparks
  const bladeTipMarker = new THREE.Object3D();
  bladeTipMarker.position.set(0, 0.55, -10.3);
  bladeGroup.add(bladeTipMarker);

  const bladeMidMarker = new THREE.Object3D();
  bladeMidMarker.position.set(0, -0.15, -5.2);
  bladeGroup.add(bladeMidMarker);

  // ==================== 2. DUAL ARTICULATED BALISONG HANDLES ====================
  function buildHandle(isTop) {
    const pivot = new THREE.Group();
    const ySign = isTop ? 1 : -1;
    pivot.position.set(0, ySign * 0.58, 0.55);

    // Pivot screw cylinder
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.05, 10), steelMat);
    screw.rotation.z = Math.PI / 2;
    pivot.add(screw);

    // Curved ergonomic balisong handle bar extending toward +Z (closed grip = +Z, flipped open = rotated around X!)
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 7.2), handleFrameMat);
    bar.position.set(0, ySign * 0.16, 3.6);
    pivot.add(bar);

    // Glowing neon inlay strip along the handle channel
    const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.18, 5.8), handleGlowMat);
    glowStrip.position.set(0, ySign * 0.16, 3.7);
    pivot.add(glowStrip);

    // Skeletonized metallic rivets along the handle
    for (let i = 0; i < 4; i++) {
      const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.78, 8), steelMat);
      rivet.rotation.z = Math.PI / 2;
      rivet.position.set(0, ySign * 0.16, 1.6 + i * 1.45);
      pivot.add(rivet);
    }

    // End pommel / latch
    const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.75), steelMat);
    pommel.position.set(0, ySign * 0.18, 7.3);
    pivot.add(pommel);

    if (!isTop) {
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.38), steelMat);
      latch.position.set(0, 0.32, 7.75);
      latch.rotation.x = 0.25;
      pivot.add(latch);
    }

    spinPivot.add(pivot);
    return pivot;
  }

  const handleTop = buildHandle(true);
  const handleBot = buildHandle(false);

  // ==================== 3. GLOWING ENERGY RIBBON TRAIL ====================
  const TRAIL_SEGMENTS = 26;
  const trailVerts = new Float32Array(TRAIL_SEGMENTS * 2 * 3);
  const trailColors = new Float32Array(TRAIL_SEGMENTS * 2 * 3);
  const trailIndices = [];
  for (let i = 0; i < TRAIL_SEGMENTS - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    trailIndices.push(a, b, c, b, d, c);
  }
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailVerts, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
  trailGeo.setIndex(trailIndices);

  const trailMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const trailMesh = new THREE.Mesh(trailGeo, trailMat);
  trailMesh.frustumCulled = false;
  container.add(trailMesh);

  const trailHistory = []; // Array of { tip: Vec3, mid: Vec3 }

  // ==================== 4. SPARK PARTICLE SYSTEM ====================
  const MAX_SPARKS = 90;
  const sparkPos = new Float32Array(MAX_SPARKS * 3);
  const sparkCol = new Float32Array(MAX_SPARKS * 3);
  const sparkPool = Array.from({ length: MAX_SPARKS }, () => ({
    active: false,
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    life: 0, maxLife: 0.4,
    r: 1, g: 1, b: 1
  }));
  let sparkCursor = 0;

  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkMat = new THREE.PointsMaterial({
    size: 0.95,
    map: makeSparkTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  sparkPoints.frustumCulled = false;
  container.add(sparkPoints);

  const tmpTip = new THREE.Vector3();
  const tmpMid = new THREE.Vector3();
  const tmpColor = new THREE.Color();

  function getLocalMarker(marker, out) {
    // Convert marker position into `container` (camera-local) coordinates cleanly
    container.updateMatrixWorld(true);
    marker.getWorldPosition(out);
    container.worldToLocal(out);
    return out;
  }

  function emitSparks(count, speedScale = 1.0) {
    getLocalMarker(bladeTipMarker, tmpTip);
    const cols = skin.sparkColors;
    for (let i = 0; i < count; i++) {
      const p = sparkPool[sparkCursor];
      sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
      p.active = true;
      p.x = tmpTip.x + (Math.random() - 0.5) * 0.6;
      p.y = tmpTip.y + (Math.random() - 0.5) * 0.6;
      p.z = tmpTip.z + (Math.random() - 0.5) * 0.6;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;
      const sp = (4.5 + Math.random() * 11) * speedScale;
      p.vx = Math.cos(theta) * Math.cos(phi) * sp;
      p.vy = Math.sin(phi) * sp + 2.5;
      p.vz = Math.sin(theta) * Math.cos(phi) * sp;
      p.maxLife = 0.25 + Math.random() * 0.35;
      p.life = p.maxLife;
      tmpColor.setHex(cols[Math.floor(Math.random() * cols.length)]);
      p.r = tmpColor.r;
      p.g = tmpColor.g;
      p.b = tmpColor.b;
    }
  }

  // ==================== 5. ANIMATION STATE MACHINE ====================
  let bobPhase = 0;
  let swayX = 0;
  let swayY = 0;
  let elapsed = 0;

  let trickActive = false;
  let trickIndex = 0;      // Cycles 0 -> 1 -> 2 for variety!
  let trickTime = 0;
  let trickDuration = 1.85;
  let drawTimer = 0.72;    // Whip-open flourish on initial equip / skin change!
  let sparkEmitAccum = 0;

  function applySkin(skinKey) {
    if (!KNIFE_SKINS[skinKey]) return;
    currentSkinKey = skinKey;
    skin = KNIFE_SKINS[skinKey];
    const nextTex = makeBladeSkinTexture(skin);
    if (bladeTex) bladeTex.dispose();
    bladeTex = nextTex;
    bladeMat.map = bladeTex;
    bladeMat.emissive.setHex(skin.emissive);
    bladeMat.needsUpdate = true;
    auraMat.color.setHex(skin.trailColor);
    handleGlowMat.color.setHex(skin.handleAccent);
    drawTimer = 0.65;
    emitSparks(18, 1.2);
  }

  function triggerInspect() {
    const chosen = trickIndex;
    trickIndex = (trickIndex + 1) % 3;
    trickActive = true;
    trickTime = 0;
    trickDuration = chosen === 0 ? 1.85 : chosen === 1 ? 1.95 : 1.75;
    drawTimer = 0;
    emitSparks(16, 1.3);
    return chosen;
  }

  function update(dt, state) {
    elapsed += dt;

    // Animated iridescent blade shimmer (flowing UV + pulsing aura)
    bladeTex.offset.x = (elapsed * 0.22) % 1;
    bladeTex.offset.y = Math.sin(elapsed * 1.4) * 0.08;
    const speedGlow = Math.min(1, Math.max(0, (state.horizSpeed - 280) / 700));
    bladeMat.emissiveIntensity = 0.30 + speedGlow * 0.52 + (trickActive ? 0.35 : 0);
    auraMat.opacity = 0.16 + speedGlow * 0.22 + (trickActive ? 0.22 : 0) + Math.sin(elapsed * 7) * 0.04;

    // Strafe sway & footsteps bob
    const targetSwayX = Math.max(-1.8, Math.min(1.8, -state.yawDelta * 135 - state.sideMove * 0.85));
    const targetSwayY = Math.max(-1.6, Math.min(1.6, -state.vy * 0.0028));
    const lerp = Math.min(1, dt * 12);
    swayX += (targetSwayX - swayX) * lerp;
    swayY += (targetSwayY - swayY) * lerp;

    if (state.grounded && state.horizSpeed > 30) {
      bobPhase += dt * Math.min(14, 7 + state.horizSpeed * 0.01);
    } else {
      bobPhase += dt * 1.5;
    }
    const bobAmp = state.grounded ? Math.min(0.55, state.horizSpeed / 480) : 0.07;
    const bx = Math.cos(bobPhase) * bobAmp * 0.7;
    const by = Math.abs(Math.sin(bobPhase)) * bobAmp * 0.6;

    // Reset animation offsets
    let posOffX = 0, posOffY = 0, posOffZ = 0;
    let rotX = 0, rotY = 0, rotZ = 0;
    let topAngle = 0; // 0 = locked open around +Z grip; negative swings forward over blade!
    let botAngle = 0; // 0 = locked open around +Z grip; positive swings forward under blade!

    if (trickActive) {
      trickTime += dt;
      const p = Math.min(1, trickTime / trickDuration);
      const activeTrick = (trickIndex + 2) % 3; // Currently playing trick index

      if (activeTrick === 0) {
        // TRICK 0: Classic Whip-Open -> Rollover -> 900-deg Finger Chaplin Helicopter -> Lock Snap
        if (p < 0.18) {
          const k = easeOutCubic(p / 0.18);
          posOffX = -1.6 * k;
          posOffY = 1.4 * k;
          rotZ = -0.55 * k;
          topAngle = -Math.PI * 0.95 * k;
          botAngle = Math.PI * 0.72 * k;
        } else if (p < 0.42) {
          const k = easeInOutQuad((p - 0.18) / 0.24);
          posOffX = -1.6 - 1.4 * k;
          posOffY = 1.4 + 0.9 * Math.sin(k * Math.PI);
          rotX = k * Math.PI * 2;
          rotZ = -0.55 + 0.35 * k;
          topAngle = -Math.PI * 0.95 * (1 - Math.sin(k * Math.PI) * 0.6);
          botAngle = Math.PI * 0.72 * (1 - Math.sin(k * Math.PI) * 0.5);
        } else if (p < 0.80) {
          // Dazzling 2.5x high-speed chaplin spin facing player!
          const k = (p - 0.42) / 0.38;
          const spin = easeInOutQuad(k) * Math.PI * 5;
          posOffX = -3.0 + Math.sin(k * Math.PI) * -0.8;
          posOffY = 1.6 + Math.sin(k * Math.PI * 2) * 0.45;
          posOffZ = 1.5 * Math.sin(k * Math.PI);
          rotY = 0.55 * Math.sin(k * Math.PI);
          rotZ = spin;
          rotX = 0.35 * Math.sin(k * Math.PI);
          // Handles fan dramatically like glowing butterfly wings during spin!
          topAngle = -Math.PI * (0.45 + 0.45 * Math.sin(k * Math.PI * 3));
          botAngle = Math.PI * (0.45 + 0.45 * Math.cos(k * Math.PI * 3));
        } else {
          // Crisp final reverse-catch & metallic lock snap
          const k = easeOutCubic((p - 0.80) / 0.20);
          const inv = 1 - k;
          posOffX = -3.0 * inv;
          posOffY = 1.6 * inv - Math.sin(k * Math.PI) * 0.45;
          rotZ = Math.PI * 5 + (Math.PI * 1) * k; // Ends at exact 6*PI (0 mod 2PI)
          topAngle = -Math.PI * 0.65 * Math.pow(inv, 2);
          botAngle = Math.PI * 0.55 * Math.pow(inv, 2);
        }
      } else if (activeTrick === 1) {
        // TRICK 1: Double Scissor Clack -> Aerial 720° Toss Flip -> Palm Catch Showcase
        if (p < 0.26) {
          const k = p / 0.26;
          const flap = Math.abs(Math.sin(k * Math.PI * 2));
          posOffX = -1.2 * k;
          posOffY = 0.8 * k;
          rotY = Math.sin(k * Math.PI * 2) * 0.45;
          topAngle = -Math.PI * 0.85 * flap;
          botAngle = Math.PI * 0.85 * flap;
        } else if (p < 0.66) {
          // Launch upward into an aerial 720-degree backflip with flaring wings!
          const k = (p - 0.26) / 0.40;
          const arc = Math.sin(k * Math.PI);
          posOffX = -1.2 - 2.3 * arc;
          posOffY = 0.8 + 4.4 * arc;
          posOffZ = -1.2 * arc;
          rotX = -k * Math.PI * 4;
          rotZ = k * Math.PI * 2;
          rotY = 0.4 * arc;
          topAngle = -Math.PI * 0.92 * arc;
          botAngle = Math.PI * 0.92 * arc;
        } else if (p < 0.84) {
          // Catch cushion & gleaming blade showcase tilt
          const k = (p - 0.66) / 0.18;
          const dip = Math.sin(k * Math.PI);
          posOffX = -1.8 * (1 - k * 0.4);
          posOffY = 0.6 - 0.9 * dip;
          rotY = 0.72 * dip;
          rotZ = -0.35 * dip;
          topAngle = -Math.PI * 0.4 * (1 - k);
          botAngle = Math.PI * 0.4 * (1 - k);
        } else {
          const k = easeOutCubic((p - 0.84) / 0.16);
          posOffX = -1.08 * (1 - k);
          posOffY = 0.6 * (1 - k);
          topAngle = -Math.PI * 0.25 * (1 - k);
          botAngle = Math.PI * 0.25 * (1 - k);
        }
      } else {
        // TRICK 2: Hyper-Fanning Neon Arc -> Diagonal 3-Axis Twirl -> Whip Lock
        if (p < 0.34) {
          const k = p / 0.34;
          const fan = Math.sin(k * Math.PI * 6);
          posOffX = -2.2 * easeOutCubic(k);
          posOffY = 1.2 * easeOutCubic(k);
          rotY = fan * 0.95;
          rotZ = fan * 0.65;
          topAngle = -Math.PI * (0.55 + 0.35 * Math.abs(fan));
          botAngle = Math.PI * (0.25 + 0.35 * Math.abs(fan));
        } else if (p < 0.78) {
          const k = (p - 0.34) / 0.44;
          const spin = easeInOutQuad(k) * Math.PI * 4;
          posOffX = -2.2 - 1.2 * Math.sin(k * Math.PI);
          posOffY = 1.2 + 1.1 * Math.sin(k * Math.PI);
          rotX = spin * 0.5;
          rotY = Math.sin(k * Math.PI * 2) * 0.7;
          rotZ = spin;
          topAngle = -Math.PI * 0.88 * Math.sin(k * Math.PI);
          botAngle = Math.PI * 0.88 * Math.sin(k * Math.PI);
        } else {
          const k = easeOutCubic((p - 0.78) / 0.22);
          posOffX = -2.2 * (1 - k);
          posOffY = 1.2 * (1 - k);
          rotX = Math.PI * 2;
          rotZ = Math.PI * 4;
          topAngle = -Math.PI * 0.3 * (1 - k);
          botAngle = Math.PI * 0.3 * (1 - k);
        }
      }

      // Emit continuous glittering spark bursts during tricks!
      sparkEmitAccum += dt;
      if (sparkEmitAccum >= 0.032) {
        sparkEmitAccum = 0;
        emitSparks(3, 1.0);
      }

      if (p >= 1) {
        trickActive = false;
        emitSparks(12, 0.85);
      }
    } else if (drawTimer > 0) {
      // Crisp butterfly whip-open draw animation!
      drawTimer = Math.max(0, drawTimer - dt);
      const p = 1 - drawTimer / 0.72;
      const k = easeOutCubic(p);
      posOffY = -4.2 * (1 - k);
      rotX = -Math.PI * 1.4 * (1 - k);
      rotZ = Math.PI * 2 * k;
      topAngle = -Math.PI * 1.0 * (1 - k);
      botAngle = Math.PI * 1.0 * (1 - k);
    } else if (state.horizSpeed > 520) {
      // Passive high-speed BHOP wind sparks!
      sparkEmitAccum += dt;
      if (sparkEmitAccum >= 0.065) {
        sparkEmitAccum = 0;
        emitSparks(1, 0.65);
      }
    }

    root.position.set(
      BASE_POS.x + swayX + bx + posOffX,
      BASE_POS.y + swayY - by + posOffY,
      BASE_POS.z + posOffZ
    );
    spinPivot.rotation.set(rotX, rotY, rotZ);
    handleTop.rotation.x = topAngle;
    handleBot.rotation.x = botAngle;

    // ==================== UPDATE RIBBON TRAIL ====================
    const showTrail = trickActive || drawTimer > 0 || state.horizSpeed > 460;
    if (showTrail && container.visible) {
      getLocalMarker(bladeTipMarker, tmpTip);
      getLocalMarker(bladeMidMarker, tmpMid);
      trailHistory.push({ tip: tmpTip.clone(), mid: tmpMid.clone() });
      if (trailHistory.length > TRAIL_SEGMENTS) trailHistory.shift();
    } else if (trailHistory.length > 0) {
      trailHistory.shift();
    }

    if (trailHistory.length >= 2 && container.visible) {
      trailMesh.visible = true;
      const len = trailHistory.length;
      const baseColor = new THREE.Color(skin.trailColor);
      const altColor = new THREE.Color(skin.sparkColors[0]);

      for (let i = 0; i < TRAIL_SEGMENTS; i++) {
        const sample = trailHistory[Math.min(i, len - 1)];
        const ratio = i / Math.max(1, len - 1);
        const fade = ratio * ratio;

        const vi = i * 6;
        trailVerts[vi] = sample.tip.x;
        trailVerts[vi + 1] = sample.tip.y;
        trailVerts[vi + 2] = sample.tip.z;
        trailVerts[vi + 3] = sample.mid.x;
        trailVerts[vi + 4] = sample.mid.y;
        trailVerts[vi + 5] = sample.mid.z;

        const c = baseColor.clone().lerp(altColor, ratio);
        trailColors[vi] = c.r * fade;
        trailColors[vi + 1] = c.g * fade;
        trailColors[vi + 2] = c.b * fade;
        trailColors[vi + 3] = c.r * fade * 0.25;
        trailColors[vi + 4] = c.g * fade * 0.25;
        trailColors[vi + 5] = c.b * fade * 0.25;
      }
      trailGeo.attributes.position.needsUpdate = true;
      trailGeo.attributes.color.needsUpdate = true;
      trailGeo.setDrawRange(0, (len - 1) * 6);
    } else {
      trailMesh.visible = false;
    }

    // ==================== UPDATE SPARK PARTICLES ====================
    let anySpark = false;
    for (let i = 0; i < MAX_SPARKS; i++) {
      const p = sparkPool[i];
      const pi = i * 3;
      if (p.active) {
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          sparkPos[pi] = 9999; sparkPos[pi + 1] = 9999; sparkPos[pi + 2] = 9999;
          sparkCol[pi] = 0; sparkCol[pi + 1] = 0; sparkCol[pi + 2] = 0;
        } else {
          anySpark = true;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.vx *= 0.94;
          p.vy = p.vy * 0.94 - 16 * dt;
          p.vz *= 0.94;
          const a = p.life / p.maxLife;
          sparkPos[pi] = p.x;
          sparkPos[pi + 1] = p.y;
          sparkPos[pi + 2] = p.z;
          sparkCol[pi] = p.r * a;
          sparkCol[pi + 1] = p.g * a;
          sparkCol[pi + 2] = p.b * a;
        }
      } else {
        sparkPos[pi] = 9999; sparkPos[pi + 1] = 9999; sparkPos[pi + 2] = 9999;
      }
    }
    sparkPoints.visible = anySpark && container.visible;
    if (anySpark) {
      sparkGeo.attributes.position.needsUpdate = true;
      sparkGeo.attributes.color.needsUpdate = true;
    }
  }

  return {
    group: container,
    setSkin: applySkin,
    getSkin: () => currentSkinKey,
    triggerInspect,
    update
  };
}
