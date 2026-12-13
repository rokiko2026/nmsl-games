import * as THREE from '../vendor/three.module.min.js';

function makeCanvasTexture(drawFn, size = 512, isColor = true) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawDevGrid(ctx, s, opts) {
  const { base, sub, gridMajor, gridMinor, border, accent, label, stripes, chevron } = opts;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, s, s);

  // Subtle Hammer checkerboard quadrants
  ctx.fillStyle = sub;
  ctx.fillRect(0, 0, s / 2, s / 2);
  ctx.fillRect(s / 2, s / 2, s / 2, s / 2);

  // Rich subtle concrete micro-texture (deterministic pseudo-noise)
  for (let i = 0; i < 900; i++) {
    const x = (i * 197 + (i % 7) * 31) % s;
    const y = (i * 313 + (i % 11) * 19) % s;
    const sz = (i % 3) + 1;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(x, y, sz, sz);
  }

  // Minor grid (8x8 subdivisions -> 16u per cell)
  ctx.strokeStyle = gridMinor;
  ctx.lineWidth = 1.5;
  const step = s / 8;
  for (let i = 1; i < 8; i++) {
    const p = i * step + 0.5;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(s, p); ctx.stroke();
  }

  // Major crosshairs with subtle dark recess shadow
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(s / 2 + 1, 0); ctx.lineTo(s / 2 + 1, s);
  ctx.moveTo(0, s / 2 + 1); ctx.lineTo(s, s / 2 + 1);
  ctx.stroke();

  ctx.strokeStyle = gridMajor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s);
  ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
  ctx.stroke();

  if (stripes) {
    ctx.save();
    ctx.strokeStyle = stripes;
    ctx.lineWidth = 18;
    for (let k = -s; k < s * 2; k += 64) {
      ctx.beginPath();
      ctx.moveTo(k, 0);
      ctx.lineTo(k + s, s);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (chevron) {
    ctx.save();
    ctx.strokeStyle = chevron;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    for (let y = 96; y < s; y += 160) {
      ctx.beginPath();
      ctx.moveTo(s * 0.25, y + 48);
      ctx.lineTo(s * 0.5, y);
      ctx.lineTo(s * 0.75, y + 48);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Outer panel seam + recessed bevel
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, s - 8, s - 8);

  // Inner specular highlight trim
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(12, 12, s - 24, s - 24);

  // Corner precision ticks (classic Hammer measure aesthetic)
  ctx.fillStyle = accent;
  const corner = 24;
  ctx.fillRect(14, 14, corner, 3); ctx.fillRect(14, 14, 3, corner);
  ctx.fillRect(s - 14 - corner, 14, corner, 3); ctx.fillRect(s - 17, 14, 3, corner);
  ctx.fillRect(14, s - 17, corner, 3); ctx.fillRect(14, s - 14 - corner, 3, corner);
  ctx.fillRect(s - 14 - corner, s - 17, corner, 3); ctx.fillRect(s - 17, s - 14 - corner, 3, corner);

  if (label) {
    ctx.fillStyle = accent;
    ctx.font = 'bold 30px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(label, 24, 22);
  }
}

function createDevBumpTexture() {
  return makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#909090';
    ctx.fillRect(0, 0, s, s);

    // Micro concrete roughness bumps
    for (let i = 0; i < 1200; i++) {
      const x = (i * 223 + (i % 9) * 29) % s;
      const y = (i * 359 + (i % 13) * 17) % s;
      ctx.fillStyle = i % 2 === 0 ? '#a4a4a4' : '#7c7c7c';
      ctx.fillRect(x, y, 2, 2);
    }

    // Recessed grid grooves
    ctx.strokeStyle = '#555555';
    ctx.lineWidth = 2;
    const step = s / 8;
    for (let i = 1; i < 8; i++) {
      const p = i * step + 0.5;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(s, p); ctx.stroke();
    }

    // Deeper center seam & outer tile bevel groove
    ctx.strokeStyle = '#383838';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s);
    ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
    ctx.stroke();

    ctx.strokeStyle = '#262626';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, s - 10, s - 10);

    ctx.strokeStyle = '#c8c8c8';
    ctx.lineWidth = 3;
    ctx.strokeRect(13, 13, s - 26, s - 26);
  }, 512, false);
}

export function createMaterials() {
  const bumpMap = createDevBumpTexture();

  const greyTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#717882',
    sub: '#69707a',
    gridMinor: 'rgba(255,255,255,0.09)',
    gridMajor: 'rgba(255,255,255,0.26)',
    border: '#3b4048',
    accent: 'rgba(255,255,255,0.42)',
    label: '128'
  }));

  const orangeTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#de781f',
    sub: '#d26d18',
    gridMinor: 'rgba(0,0,0,0.13)',
    gridMajor: 'rgba(255,246,230,0.32)',
    border: '#7c3a08',
    accent: 'rgba(255,242,216,0.52)',
    label: 'BHOP'
  }));

  const stageTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#4d647d',
    sub: '#455b73',
    gridMinor: 'rgba(255,255,255,0.09)',
    gridMajor: 'rgba(255,255,255,0.28)',
    border: '#273545',
    accent: 'rgba(186,230,253,0.58)',
    label: 'STAGE'
  }));

  const darkTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#343b45',
    sub: '#2f353f',
    gridMinor: 'rgba(255,255,255,0.055)',
    gridMajor: 'rgba(255,255,255,0.16)',
    border: '#1a1f26',
    accent: 'rgba(255,255,255,0.22)',
    label: ''
  }));

  const startTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#1fa364',
    sub: '#1b945a',
    gridMinor: 'rgba(255,255,255,0.14)',
    gridMajor: 'rgba(255,255,255,0.38)',
    border: '#0f5c37',
    accent: 'rgba(220,252,231,0.68)',
    label: 'START'
  }));

  const endTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#de9d1e',
    sub: '#ce8e16',
    gridMinor: 'rgba(255,255,255,0.14)',
    gridMajor: 'rgba(255,255,255,0.42)',
    border: '#784e08',
    accent: 'rgba(254,249,195,0.78)',
    stripes: 'rgba(255,255,255,0.16)',
    label: 'END'
  }));

  const boostTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#0284c7',
    sub: '#0369a1',
    gridMinor: 'rgba(255,255,255,0.14)',
    gridMajor: 'rgba(224,242,254,0.42)',
    border: '#0c4a6e',
    accent: 'rgba(186,230,253,0.82)',
    chevron: 'rgba(224,242,254,0.34)',
    label: 'BOOST'
  }));

  const wallTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#545c67',
    sub: '#4d5560',
    gridMinor: 'rgba(255,255,255,0.07)',
    gridMajor: 'rgba(255,255,255,0.2)',
    border: '#2c3138',
    accent: 'rgba(255,255,255,0.28)',
    label: ''
  }));

  const mkMat = (map, rough = 0.78, metal = 0.08, emissive = 0x000000, emissiveIntensity = 0) =>
    new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 1.6,
      roughness: rough,
      metalness: metal,
      emissive,
      emissiveIntensity
    });

  return {
    grey: mkMat(greyTex, 0.80, 0.06),
    orange: mkMat(orangeTex, 0.70, 0.10),
    orangeWarn: mkMat(orangeTex, 0.62, 0.12, 0xef4444, 0.55),
    stage: mkMat(stageTex, 0.74, 0.12),
    dark: mkMat(darkTex, 0.82, 0.14),
    wall: mkMat(wallTex, 0.84, 0.08),
    start: mkMat(startTex, 0.66, 0.10, 0x10b981, 0.16),
    end: mkMat(endTex, 0.60, 0.18, 0xf59e0b, 0.24),
    boost: mkMat(boostTex, 0.56, 0.22, 0x38bdf8, 0.34)
  };
}

// World-space UV BoxGeometry so every face has crisp, undistorted 128u Hammer dev tiles
export function createTiledBoxGeometry(w, h, d, tileSize = 128) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  const scales = [
    [d / tileSize, h / tileSize], // +X
    [d / tileSize, h / tileSize], // -X
    [w / tileSize, d / tileSize], // +Y
    [w / tileSize, d / tileSize], // -Y
    [w / tileSize, h / tileSize], // +Z
    [w / tileSize, h / tileSize]  // -Z
  ];
  for (let face = 0; face < 6; face++) {
    const [su, sv] = scales[face];
    for (let v = 0; v < 4; v++) {
      const idx = face * 4 + v;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

// High-craft CS daylight sky dome with glowing sun disc, atmospheric scattering & painted soft clouds
export function createSkyDome() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Atmospheric gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#1e4d88');
  grad.addColorStop(0.24, '#3d79be');
  grad.addColorStop(0.46, '#8bbde6');
  grad.addColorStop(0.54, '#d9eaf7');
  grad.addColorStop(0.58, '#e8eef5');
  grad.addColorStop(0.72, '#99adc2');
  grad.addColorStop(1.0, '#495666');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft sunlit cumulus cloud bands near horizon
  const drawCloud = (cx, cy, rx, ry, alpha) => {
    const cg = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
    cg.addColorStop(0, `rgba(255, 253, 248, ${alpha})`);
    cg.addColorStop(0.55, `rgba(235, 244, 252, ${alpha * 0.55})`);
    cg.addColorStop(1, 'rgba(235, 244, 252, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  for (let i = 0; i < 28; i++) {
    const cx = (i * 173 + 60) % 1024;
    const cy = 145 + (i % 5) * 24;
    const rx = 55 + (i % 4) * 32;
    const ry = 16 + (i % 3) * 9;
    drawCloud(cx, cy, rx, ry, 0.34);
  }

  // Radiant golden afternoon sun disc + wide warm atmospheric glow
  const sx = 670, sy = 128;
  const sunGlow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 175);
  sunGlow.addColorStop(0, 'rgba(255, 252, 235, 1)');
  sunGlow.addColorStop(0.08, 'rgba(255, 244, 204, 0.92)');
  sunGlow.addColorStop(0.28, 'rgba(255, 232, 180, 0.32)');
  sunGlow.addColorStop(1, 'rgba(255, 224, 170, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 1024, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const geo = new THREE.SphereGeometry(14000, 32, 20);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false });
  return new THREE.Mesh(geo, mat);
}

// Procedural PBR environment map via PMREMGenerator (gives butterfly knife & metals realistic sky/sun reflections!)
export function createSkyEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.add(createSkyDome());

  // Bright overhead studio light panel for crisp metallic specular reflections on the knife
  const panel1 = new THREE.Mesh(
    new THREE.PlaneGeometry(4000, 4000),
    new THREE.MeshBasicMaterial({ color: 0xfff8e6, side: THREE.DoubleSide })
  );
  panel1.position.set(1600, 3200, 1200);
  panel1.lookAt(0, 0, 0);
  envScene.add(panel1);

  const panel2 = new THREE.Mesh(
    new THREE.PlaneGeometry(3200, 3200),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide })
  );
  panel2.position.set(-2200, 1200, -1800);
  panel2.lookAt(0, 0, 0);
  envScene.add(panel2);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT;
}
