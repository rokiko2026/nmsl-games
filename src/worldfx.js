import * as THREE from '../vendor/three.module.min.js';

function makeCloudPuffTexture(warmTint = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);

  // Soft overlapping organic cumulus lobes (zero hard edges!)
  const puffs = [
    [125, 146, 86], [190, 118, 102], [268, 108, 114],
    [345, 126, 98], [398, 152, 76], [235, 154, 106],
    [310, 156, 94], [160, 160, 78]
  ];

  const topCol = warmTint ? '255, 252, 244' : '255, 255, 255';
  const midCol = warmTint ? '245, 248, 254' : '236, 245, 255';
  const botCol = '198, 218, 240';

  puffs.forEach(([x, y, r]) => {
    const g = ctx.createRadialGradient(x, y - r * 0.28, r * 0.06, x, y, r);
    g.addColorStop(0.00, `rgba(${topCol}, 0.85)`);
    g.addColorStop(0.40, `rgba(${midCol}, 0.52)`);
    g.addColorStop(0.75, `rgba(${botCol}, 0.16)`);
    g.addColorStop(1.00, `rgba(${botCol}, 0)`);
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
  g.addColorStop(0.45, 'rgba(255, 244, 210, 0.48)');
  g.addColorStop(1, 'rgba(255, 244, 210, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// Soft 3D Drifting Cloud Sea (below & above the course) + Sunlit Dust Motes
export function createWorldAtmosphere(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const cloudTexHigh = makeCloudPuffTexture(true);
  const cloudTexSea = makeCloudPuffTexture(false);

  const clouds = [];

  // 1. High-altitude drifting cumulus clouds across the sky dome (soft billboard sprites so they look puffy from any angle!)
  const highMat = new THREE.SpriteMaterial({
    map: cloudTexHigh,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    fog: true
  });

  for (let i = 0; i < 20; i++) {
    const sp = new THREE.Sprite(highMat);
    const angle = (i / 20) * Math.PI * 2 + (i % 3) * 0.25;
    const dist = 2600 + (i % 4) * 1200;
    const y = 980 + (i % 5) * 240;
    const w = 1800 + (i % 4) * 520;
    const h = w * 0.46;
    sp.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist - 1800);
    sp.scale.set(w, h, 1);
    root.add(sp);
    clouds.push({ obj: sp, speed: 12 + (i % 5) * 5, wrap: 7200 });
  }

  // 2. Vast sunlit Cloud Sea below the floating BHOP stages (layered translucent horizontal sheets + soft billow sprites)
  const seaPlaneGeo = new THREE.PlaneGeometry(3400, 1900);
  const seaPlaneMat = new THREE.MeshBasicMaterial({
    map: cloudTexSea,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true
  });

  for (let i = 0; i < 24; i++) {
    const mesh = new THREE.Mesh(seaPlaneGeo, seaPlaneMat);
    const col = (i % 6) - 2.5;
    const row = Math.floor(i / 6) - 1.5;
    const jitterX = ((i * 317) % 700) - 350;
    const jitterZ = ((i * 541) % 700) - 350;
    const y = -680 - (i % 4) * 110;
    const sc = 0.95 + (i % 3) * 0.32;
    mesh.position.set(col * 2200 + jitterX, y, row * 2200 - 2000 + jitterZ);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = ((i * 1.37) % (Math.PI * 2));
    mesh.scale.set(sc, sc, 1);
    root.add(mesh);
    clouds.push({ obj: mesh, speed: 16 + (i % 4) * 5, wrap: 7600 });
  }

  // Soft horizon cloud billows resting on the cloud sea for gentle depth
  const horizonCloudMat = new THREE.SpriteMaterial({
    map: cloudTexSea,
    transparent: true,
    opacity: 0.30,
    depthWrite: false,
    fog: true
  });

  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(horizonCloudMat);
    const angle = (i / 16) * Math.PI * 2 + 0.15;
    const dist = 4200 + (i % 3) * 1100;
    const w = 2600 + (i % 3) * 700;
    sp.position.set(Math.cos(angle) * dist, -420 + (i % 3) * 90, Math.sin(angle) * dist - 2000);
    sp.scale.set(w, w * 0.38, 1);
    root.add(sp);
    clouds.push({ obj: sp, speed: 10 + (i % 3) * 4, wrap: 8200 });
  }

  // 3. Sunlit Ambient Dust Motes wrapping smoothly around the player
  const MOTE_COUNT = 140;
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
    size: 8,
    map: makeMoteTexture(),
    color: 0xfff5db,
    transparent: true,
    opacity: 0.38,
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

      // Gently drift all cloud layers
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        c.obj.position.x += c.speed * dt;
        if (c.obj.position.x > px + c.wrap) c.obj.position.x = px - c.wrap;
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
