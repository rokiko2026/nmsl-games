import * as THREE from '../vendor/three.module.min.js';

function makeCanvasTexture(drawFn, size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawDevGrid(ctx, s, opts) {
  const { base, sub, gridMajor, gridMinor, border, accent, label, stripes } = opts;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, s, s);

  // Subtle checkerboard quadrant variation (authentic Hammer dev feel)
  ctx.fillStyle = sub;
  ctx.fillRect(0, 0, s / 2, s / 2);
  ctx.fillRect(s / 2, s / 2, s / 2, s / 2);

  // Fine noise grain
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let i = 0; i < 160; i++) {
    const x = (i * 73) % s;
    const y = (i * 137) % s;
    ctx.fillRect(x, y, 2, 2);
  }

  // Minor grid (8x8 subdivisions -> 16u per cell on a 128u tile)
  ctx.strokeStyle = gridMinor;
  ctx.lineWidth = 1;
  const step = s / 8;
  for (let i = 1; i < 8; i++) {
    const p = i * step + 0.5;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(s, p); ctx.stroke();
  }

  // Mid crosshairs
  ctx.strokeStyle = gridMajor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s);
  ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
  ctx.stroke();

  if (stripes) {
    ctx.save();
    ctx.strokeStyle = stripes;
    ctx.lineWidth = 10;
    for (let k = -s; k < s * 2; k += 36) {
      ctx.beginPath();
      ctx.moveTo(k, 0);
      ctx.lineTo(k + s, s);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Outer Hammer tile border
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, s - 4, s - 4);

  // Inner subtle highlight bevel
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(6, 6, s - 12, s - 12);

  if (label) {
    ctx.fillStyle = accent;
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(label, 12, 10);
  }
}

export function createMaterials() {
  const greyTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#6f757d',
    sub: '#686e76',
    gridMinor: 'rgba(255,255,255,0.08)',
    gridMajor: 'rgba(255,255,255,0.22)',
    border: '#3e434a',
    accent: 'rgba(255,255,255,0.38)',
    label: '128'
  }));

  const orangeTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#d9761f',
    sub: '#ce6d19',
    gridMinor: 'rgba(0,0,0,0.12)',
    gridMajor: 'rgba(255,244,225,0.28)',
    border: '#7c3c09',
    accent: 'rgba(255,240,210,0.45)',
    label: 'BHOP'
  }));

  const stageTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#4e637a',
    sub: '#475b70',
    gridMinor: 'rgba(255,255,255,0.08)',
    gridMajor: 'rgba(255,255,255,0.24)',
    border: '#2b3948',
    accent: 'rgba(186,230,253,0.52)',
    label: 'STAGE'
  }));

  const darkTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#333942',
    sub: '#2e333c',
    gridMinor: 'rgba(255,255,255,0.05)',
    gridMajor: 'rgba(255,255,255,0.14)',
    border: '#1d2127',
    accent: 'rgba(255,255,255,0.2)',
    label: ''
  }));

  const startTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#1f9d60',
    sub: '#1b8f57',
    gridMinor: 'rgba(255,255,255,0.12)',
    gridMajor: 'rgba(255,255,255,0.34)',
    border: '#105c37',
    accent: 'rgba(220,252,231,0.6)',
    label: 'START'
  }));

  const endTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#d99a1e',
    sub: '#c98b16',
    gridMinor: 'rgba(255,255,255,0.12)',
    gridMajor: 'rgba(255,255,255,0.38)',
    border: '#785009',
    accent: 'rgba(254,249,195,0.7)',
    stripes: 'rgba(255,255,255,0.14)',
    label: 'END'
  }));

  const boostTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#0284c7',
    sub: '#0369a1',
    gridMinor: 'rgba(255,255,255,0.12)',
    gridMajor: 'rgba(224,242,254,0.4)',
    border: '#0c4a6e',
    accent: 'rgba(186,230,253,0.75)',
    stripes: 'rgba(125,211,252,0.22)',
    label: 'BOOST'
  }));

  const wallTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#545b64',
    sub: '#4e555e',
    gridMinor: 'rgba(255,255,255,0.06)',
    gridMajor: 'rgba(255,255,255,0.18)',
    border: '#31363d',
    accent: 'rgba(255,255,255,0.26)',
    label: ''
  }));

  const mkMat = (map, rough = 0.82, emissive = 0x000000, emissiveIntensity = 0) =>
    new THREE.MeshStandardMaterial({
      map,
      roughness: rough,
      metalness: 0.05,
      emissive,
      emissiveIntensity
    });

  return {
    grey: mkMat(greyTex, 0.85),
    orange: mkMat(orangeTex, 0.78),
    orangeWarn: mkMat(orangeTex, 0.7, 0xdc2626, 0.45),
    stage: mkMat(stageTex, 0.82),
    dark: mkMat(darkTex, 0.88),
    wall: mkMat(wallTex, 0.88),
    start: mkMat(startTex, 0.72, 0x10b981, 0.14),
    end: mkMat(endTex, 0.68, 0xf59e0b, 0.2),
    boost: mkMat(boostTex, 0.65, 0x38bdf8, 0.28)
  };
}

// World-space UV BoxGeometry so every face has crisp, undistorted 128u Hammer dev tiles
export function createTiledBoxGeometry(w, h, d, tileSize = 128) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z (4 verts per face)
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

// Crisp Source-style daylight sky dome
export function createSkyDome() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#3a6fa8');
  grad.addColorStop(0.35, '#72a4d4');
  grad.addColorStop(0.52, '#c8dff2');
  grad.addColorStop(0.58, '#dbe8f4');
  grad.addColorStop(0.75, '#8fa3b8');
  grad.addColorStop(1.0, '#4f5d6b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.SphereGeometry(14000, 24, 16);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false });
  return new THREE.Mesh(geo, mat);
}
