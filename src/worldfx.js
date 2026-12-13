import * as THREE from '../vendor/three.module.min.js';

function makeCloudTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);

  const puffs = [
    [130, 145, 95], [210, 118, 112], [295, 112, 108],
    [370, 140, 88], [250, 152, 118], [175, 158, 86]
  ];
  puffs.forEach(([x, y, r]) => {
    const g = ctx.createRadialGradient(x, y - r * 0.25, r * 0.08, x, y, r);
    g.addColorStop(0.0, 'rgba(255, 254, 250, 0.92)');
    g.addColorStop(0.45, 'rgba(242, 248, 255, 0.62)');
    g.addColorStop(0.8, 'rgba(205, 222, 240, 0.18)');
    g.addColorStop(1.0, 'rgba(205, 222, 240, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeMoteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255, 250, 232, 1)');
  g.addColorStop(0.45, 'rgba(255, 244, 210, 0.5)');
  g.addColorStop(1, 'rgba(255, 244, 210, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// Atmospheric 3D Drifting Clouds + Sunlit Dust Motes + Distant Horizon Monoliths (PC High/Ultra)
export function createWorldAtmosphere(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // 1. 3D Drifting Cloud Deck (high sky + far-below cloud sea for dramatic altitude!)
  const cloudTex = makeCloudTexture();
  const cloudGeo = new THREE.PlaneGeometry(1800, 900);
  const cloudMatHigh = new THREE.MeshBasicMaterial({
    map: cloudTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const cloudMatLow = new THREE.MeshBasicMaterial({
    map: cloudTex,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const clouds = [];
  for (let i = 0; i < 22; i++) {
    const isLow = i >= 14;
    const mesh = new THREE.Mesh(cloudGeo, isLow ? cloudMatLow : cloudMatHigh);
    const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.4;
    const dist = isLow ? 1200 + (i % 4) * 1100 : 1800 + (i % 5) * 1400;
    const baseY = isLow ? -750 - (i % 3) * 180 : 1200 + (i % 4) * 260;
    const scale = isLow ? 1.4 + (i % 3) * 0.45 : 1.0 + (i % 4) * 0.35;
    mesh.position.set(Math.cos(angle) * dist, baseY, Math.sin(angle) * dist - 1800);
    mesh.rotation.x = Math.PI / 2;
    mesh.rotation.z = (i * 1.1) % (Math.PI * 2);
    mesh.scale.set(scale, scale, 1);
    root.add(mesh);
    clouds.push({ mesh, speed: 14 + (i % 5) * 6 });
  }

  // 2. Distant Architectural Horizon Monoliths (CS2 megastructure backdrop fading into aerial haze)
  const monolithMat = new THREE.MeshStandardMaterial({
    color: 0x627488,
    roughness: 0.9,
    metalness: 0.08
  });
  const monolithGroup = new THREE.Group();
  const monoSpecs = [
    [-4600, -1400, -5600, 620, 2600, 620],
    [3900,  -1500, -6400, 740, 3100, 580],
    [-6800, -1600, -1800, 560, 2400, 780],
    [5400,  -1500, -2100, 640, 2800, 640],
    [1200,  -1700, -8200, 920, 3400, 520],
    [-2200, -1600, 3800,  680, 2500, 680],
    [6600,  -1600, -5200, 700, 2900, 700]
  ];
  monoSpecs.forEach(([x, baseY, z, w, h, d]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), monolithMat);
    m.position.set(x, baseY + h / 2, z);
    monolithGroup.add(m);
  });
  root.add(monolithGroup);

  // 3. Sunlit Ambient Dust Motes wrapping smoothly around the player
  const MOTE_COUNT = 160;
  const MOTE_RANGE = 1100;
  const motePos = new Float32Array(MOTE_COUNT * 3);
  const moteSeeds = new Float32Array(MOTE_COUNT * 3);
  for (let i = 0; i < MOTE_COUNT; i++) {
    motePos[i * 3]     = (Math.random() - 0.5) * MOTE_RANGE * 2;
    motePos[i * 3 + 1] = (Math.random() - 0.5) * MOTE_RANGE;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * MOTE_RANGE * 2;
    moteSeeds[i * 3]     = 8 + Math.random() * 14;
    moteSeeds[i * 3 + 1] = 4 + Math.random() * 9;
    moteSeeds[i * 3 + 2] = Math.random() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    size: 9,
    map: makeMoteTexture(),
    color: 0xfff5db,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const motePoints = new THREE.Points(moteGeo, moteMat);
  motePoints.frustumCulled = false;
  root.add(motePoints);

  let t = 0;

  return {
    group: root,
    setVisible(v) {
      root.visible = Boolean(v);
    },
    update(dt, px, py, pz) {
      if (!root.visible) return;
      t += dt;

      // Gently drift cloud deck
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > px + 6500) c.mesh.position.x = px - 6500;
      }

      // Wrap golden sunlight dust motes seamlessly around player camera
      for (let i = 0; i < MOTE_COUNT; i++) {
        const idx = i * 3;
        let x = motePos[idx] + Math.sin(t * 0.4 + moteSeeds[idx + 2]) * moteSeeds[idx] * dt;
        let y = motePos[idx + 1] + moteSeeds[idx + 1] * dt;
        let z = motePos[idx + 2] + Math.cos(t * 0.35 + moteSeeds[idx + 2]) * moteSeeds[idx] * dt;

        if (x - px > MOTE_RANGE) x -= MOTE_RANGE * 2;
        else if (x - px < -MOTE_RANGE) x += MOTE_RANGE * 2;
        if (y - py > MOTE_RANGE * 0.5) y -= MOTE_RANGE;
        else if (y - py < -MOTE_RANGE * 0.5) y += MOTE_RANGE;
        if (z - pz > MOTE_RANGE) z -= MOTE_RANGE * 2;
        else if (z - pz < -MOTE_RANGE) z += MOTE_RANGE * 2;

        motePos[idx] = x;
        motePos[idx + 1] = y;
        motePos[idx + 2] = z;
      }
      moteGeo.attributes.position.needsUpdate = true;
    }
  };
}
