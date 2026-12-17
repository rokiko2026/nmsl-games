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
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return { tex, canvas };
}

// Convert a grayscale height canvas into a true Tangent-Space Normal Map via Sobel filter
function heightToNormalTexture(heightCanvas, strength = 2.6) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d');
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const xx = (x + w) % w;
    const yy = (y + h) % h;
    return src[(yy * w + xx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t  = sample(x,     y - 1);
      const tr = sample(x + 1, y - 1);
      const l  = sample(x - 1, y);
      const r  = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b  = sample(x,     y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      dst[idx]     = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

function drawDevGrid(ctx, s, opts) {
  const { base, sub, gridMajor, gridMinor, border, accent, label, stripes, chevron } = opts;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, s, s);

  // Subtle Source 2 Hammer checkerboard quadrants
  ctx.fillStyle = sub;
  ctx.fillRect(0, 0, s / 2, s / 2);
  ctx.fillRect(s / 2, s / 2, s / 2, s / 2);

  // Subtle ambient occlusion vignette along panel edges for grounded 3D depth
  const edgeGrad = ctx.createRadialGradient(s / 2, s / 2, s * 0.25, s / 2, s / 2, s * 0.72);
  edgeGrad.addColorStop(0, 'rgba(255,255,255,0.035)');
  edgeGrad.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, s, s);

  // Fine deterministic micro-concrete grain + brushed flecks
  for (let i = 0; i < 1600; i++) {
    const x = (i * 197 + (i % 7) * 31) % s;
    const y = (i * 313 + (i % 11) * 19) % s;
    const sz = (i % 3) + 1;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.036)' : 'rgba(0,0,0,0.045)';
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

  // Major crosshairs with crisp recessed shadow
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(s / 2 + 1.5, 0); ctx.lineTo(s / 2 + 1.5, s);
  ctx.moveTo(0, s / 2 + 1.5); ctx.lineTo(s, s / 2 + 1.5);
  ctx.stroke();

  ctx.strokeStyle = gridMajor;
  ctx.lineWidth = 2.2;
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
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    for (let y = 92; y < s; y += 156) {
      ctx.beginPath();
      ctx.moveTo(s * 0.24, y + 50);
      ctx.lineTo(s * 0.5, y);
      ctx.lineTo(s * 0.76, y + 50);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Outer panel chamfer border
  ctx.strokeStyle = border;
  ctx.lineWidth = 9;
  ctx.strokeRect(4.5, 4.5, s - 9, s - 9);

  // Inner metallic highlight trim
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(13, 13, s - 26, s - 26);

  // Precision corner brackets + bolt dots
  ctx.fillStyle = accent;
  const corner = 26;
  ctx.fillRect(15, 15, corner, 3); ctx.fillRect(15, 15, 3, corner);
  ctx.fillRect(s - 15 - corner, 15, corner, 3); ctx.fillRect(s - 18, 15, 3, corner);
  ctx.fillRect(15, s - 18, corner, 3); ctx.fillRect(15, s - 15 - corner, 3, corner);
  ctx.fillRect(s - 15 - corner, s - 18, corner, 3); ctx.fillRect(s - 18, s - 15 - corner, 3, corner);

  // Corner hex bolts
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  [[28, 28], [s - 28, 28], [28, s - 28], [s - 28, s - 28]].forEach(([bx, by]) => {
    ctx.beginPath(); ctx.arc(bx, by, 4, 0, Math.PI * 2); ctx.fill();
  });

  if (label) {
    ctx.fillStyle = accent;
    ctx.font = 'bold 30px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(label, 38, 22);
  }
}

function createDevPBRMaps() {
  // 1. Height map -> Sobel Tangent-Space Normal Map
  const { canvas: heightCanvas } = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#929292';
    ctx.fillRect(0, 0, s, s);

    // Concrete grain height variation
    for (let i = 0; i < 2200; i++) {
      const x = (i * 223 + (i % 9) * 29) % s;
      const y = (i * 359 + (i % 13) * 17) % s;
      ctx.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#787878';
      ctx.fillRect(x, y, 2, 2);
    }

    // Minor panel seams
    ctx.strokeStyle = '#5a5a5a';
    ctx.lineWidth = 2;
    const step = s / 8;
    for (let i = 1; i < 8; i++) {
      const p = i * step + 0.5;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(s, p); ctx.stroke();
    }

    // Center recessed joint
    ctx.strokeStyle = '#303030';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s);
    ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
    ctx.stroke();

    // Outer recessed bevel channel + raised inner metallic ridge
    ctx.strokeStyle = '#181818';
    ctx.lineWidth = 11;
    ctx.strokeRect(5.5, 5.5, s - 11, s - 11);

    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, s - 28, s - 28);

    // Raised bolts
    ctx.fillStyle = '#d4d4d4';
    [[28, 28], [s - 28, 28], [28, s - 28], [s - 28, s - 28]].forEach(([bx, by]) => {
      ctx.beginPath(); ctx.arc(bx, by, 4.5, 0, Math.PI * 2); ctx.fill();
    });
  }, 512, false);

  const normalMap = heightToNormalTexture(heightCanvas, 2.8);

  // 2. Per-pixel Roughness Map (glossy painted trim & bolts, matte brushed concrete interior!)
  const { tex: roughnessMap } = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#c8c8c8'; // ~0.78 concrete matte
    ctx.fillRect(0, 0, s, s);

    // Subtle specular patches (worn smooth foot-traffic streaks)
    for (let i = 0; i < 24; i++) {
      const x = (i * 139) % s;
      const y = (i * 211) % s;
      const r = 28 + (i % 5) * 18;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, 'rgba(130,130,130,0.45)');
      g.addColorStop(1, 'rgba(200,200,200,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }

    // Glossy painted inner border trim (~0.32 roughness -> crisp sun reflection!)
    ctx.strokeStyle = '#525252';
    ctx.lineWidth = 5;
    ctx.strokeRect(13, 13, s - 26, s - 26);

    // Rougher recessed seams
    ctx.strokeStyle = '#ececec';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, s - 8, s - 8);
  }, 512, false);

  return { normalMap, roughnessMap };
}

export function createMaterials() {
  const { normalMap, roughnessMap } = createDevPBRMaps();

  const greyTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#737b86',
    sub: '#6a727d',
    gridMinor: 'rgba(255,255,255,0.09)',
    gridMajor: 'rgba(255,255,255,0.28)',
    border: '#393f48',
    accent: 'rgba(255,255,255,0.46)',
    label: '128'
  })).tex;

  const orangeTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#e37b20',
    sub: '#d67018',
    gridMinor: 'rgba(0,0,0,0.13)',
    gridMajor: 'rgba(255,246,230,0.34)',
    border: '#7a3807',
    accent: 'rgba(255,244,220,0.58)',
    label: 'BHOP'
  })).tex;

  const stageTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#4d6680',
    sub: '#445c75',
    gridMinor: 'rgba(255,255,255,0.09)',
    gridMajor: 'rgba(255,255,255,0.28)',
    border: '#253342',
    accent: 'rgba(186,230,253,0.62)',
    label: 'STAGE'
  })).tex;

  const darkTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#343c47',
    sub: '#2e3540',
    gridMinor: 'rgba(255,255,255,0.055)',
    gridMajor: 'rgba(255,255,255,0.16)',
    border: '#191e26',
    accent: 'rgba(255,255,255,0.24)',
    label: ''
  })).tex;

  const startTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#1ea665',
    sub: '#19965b',
    gridMinor: 'rgba(255,255,255,0.14)',
    gridMajor: 'rgba(255,255,255,0.40)',
    border: '#0e5935',
    accent: 'rgba(220,252,231,0.74)',
    label: 'START'
  })).tex;

  const endTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#e2a01e',
    sub: '#d29115',
    gridMinor: 'rgba(255,255,255,0.14)',
    gridMajor: 'rgba(255,255,255,0.44)',
    border: '#784e08',
    accent: 'rgba(254,249,195,0.84)',
    stripes: 'rgba(255,255,255,0.18)',
    label: 'END'
  })).tex;

  const boostTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#0288d1',
    sub: '#0369a1',
    gridMinor: 'rgba(255,255,255,0.14)',
    gridMajor: 'rgba(224,242,254,0.46)',
    border: '#0c4a6e',
    accent: 'rgba(186,230,253,0.88)',
    chevron: 'rgba(224,242,254,0.38)',
    label: 'BOOST'
  })).tex;

  const wallTex = makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
    base: '#545d69',
    sub: '#4d5561',
    gridMinor: 'rgba(255,255,255,0.07)',
    gridMajor: 'rgba(255,255,255,0.21)',
    border: '#2b3038',
    accent: 'rgba(255,255,255,0.30)',
    label: ''
  })).tex;

  const mkMat = (map, rough = 0.85, metal = 0.12, emissive = 0x000000, emissiveIntensity = 0) =>
    new THREE.MeshStandardMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap,
      roughness: rough,
      metalness: metal,
      envMapIntensity: 1.15,
      emissive,
      emissiveIntensity
    });

  return {
    grey: mkMat(greyTex, 0.90, 0.08),
    orange: mkMat(orangeTex, 0.78, 0.14),
    orangeWarn: mkMat(orangeTex, 0.65, 0.16, 0xef4444, 0.75),
    stage: mkMat(stageTex, 0.82, 0.16),
    dark: mkMat(darkTex, 0.88, 0.22),
    wall: mkMat(wallTex, 0.92, 0.10),
    start: mkMat(startTex, 0.72, 0.14, 0x10b981, 0.26),
    end: mkMat(endTex, 0.62, 0.24, 0xf59e0b, 0.42),
    boost: mkMat(boostTex, 0.56, 0.26, 0x38bdf8, 0.65),
    // Distinct Surf Map Materials!
    mesaRamp: mkMat(makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
      base: '#c96f3b',
      sub: '#be6431',
      gridMinor: 'rgba(60,22,5,0.12)',
      gridMajor: 'rgba(255,232,196,0.34)',
      border: '#6e3212',
      accent: 'rgba(255,218,165,0.68)',
      stripes: 'rgba(255,210,145,0.12)',
      label: 'MESA'
    })).tex, 0.68, 0.16, 0x9a3412, 0.08),
    mesaWall: mkMat(makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
      base: '#7a4533',
      sub: '#6f3d2d',
      gridMinor: 'rgba(0,0,0,0.10)',
      gridMajor: 'rgba(255,214,176,0.22)',
      border: '#422015',
      accent: 'rgba(253,186,116,0.36)',
      label: ''
    })).tex, 0.86, 0.08),
    neonRamp: mkMat(makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
      base: '#161b2e',
      sub: '#111626',
      gridMinor: 'rgba(56,189,248,0.16)',
      gridMajor: 'rgba(244,114,182,0.48)',
      border: '#38bdf8',
      accent: 'rgba(56,189,248,0.92)',
      chevron: 'rgba(244,114,182,0.38)',
      label: 'SURF'
    })).tex, 0.34, 0.48, 0x0ea5e9, 0.42),
    neonWall: mkMat(makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
      base: '#141326',
      sub: '#100f1f',
      gridMinor: 'rgba(167,139,250,0.10)',
      gridMajor: 'rgba(244,114,182,0.28)',
      border: '#6d28d9',
      accent: 'rgba(192,132,252,0.52)',
      label: ''
    })).tex, 0.50, 0.35, 0x4c1d95, 0.18),
    iceRamp: mkMat(makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
      base: '#9ad6f0',
      sub: '#89cbe8',
      gridMinor: 'rgba(255,255,255,0.24)',
      gridMajor: 'rgba(255,255,255,0.58)',
      border: '#3882a8',
      accent: 'rgba(240,253,255,0.92)',
      stripes: 'rgba(255,255,255,0.18)',
      label: 'ICE'
    })).tex, 0.20, 0.32, 0x0284c7, 0.16),
    iceWall: mkMat(makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
      base: '#3b5875',
      sub: '#334e69',
      gridMinor: 'rgba(186,230,253,0.12)',
      gridMajor: 'rgba(186,230,253,0.32)',
      border: '#1e3247',
      accent: 'rgba(125,211,252,0.48)',
      label: ''
    })).tex, 0.45, 0.25, 0x0c4a6e, 0.12),
    // Abyssal Leviathan theme: black-teal surf spines, basalt gates and bioluminescent seams.
    abyssRamp: mkMat(makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
      base: '#0b202d',
      sub: '#071823',
      gridMinor: 'rgba(34,211,238,0.16)',
      gridMajor: 'rgba(94,234,212,0.48)',
      border: '#0e7490',
      accent: 'rgba(103,232,249,0.94)',
      chevron: 'rgba(251,191,36,0.34)',
      stripes: 'rgba(45,212,191,0.08)',
      label: 'ABYSS'
    })).tex, 0.30, 0.50, 0x0e7490, 0.36),
    abyssWall: mkMat(makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
      base: '#132838',
      sub: '#0e202e',
      gridMinor: 'rgba(94,234,212,0.08)',
      gridMajor: 'rgba(103,232,249,0.24)',
      border: '#04111b',
      accent: 'rgba(45,212,191,0.42)',
      label: ''
    })).tex, 0.52, 0.38, 0x083344, 0.18),
    abyssGlow: new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      roughness: 0.22,
      metalness: 0.18,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.65
    }),
    // Classic CS KZ climbable & longjump materials!
    kzBlock: mkMat(makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
      base: '#8a867c',
      sub: '#807c72',
      gridMinor: 'rgba(255,255,255,0.10)',
      gridMajor: 'rgba(255,250,238,0.30)',
      border: '#4a4740',
      accent: 'rgba(255,248,230,0.52)',
      label: 'KZ'
    })).tex, 0.84, 0.08),
    ljBlock: mkMat(makeCanvasTexture((ctx, s) => drawDevGrid(ctx, s, {
      base: '#b84048',
      sub: '#a83840',
      gridMinor: 'rgba(255,255,255,0.12)',
      gridMajor: 'rgba(255,235,235,0.36)',
      border: '#661a20',
      accent: 'rgba(255,240,240,0.72)',
      stripes: 'rgba(255,255,255,0.14)',
      label: 'LJ'
    })).tex, 0.72, 0.12, 0x991b1b, 0.10),
    ladderRail: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.35,
      metalness: 0.72,
      emissive: 0xd97706,
      emissiveIntensity: 0.22
    }),
    ladderRung: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.28,
      metalness: 0.85
    }),
    // Scenic Alpine Valley natural PBR materials for kz_pine_valley!
    grass: mkMat(makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#4c8f46';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 3600; i++) {
        const x = (i * 197 + (i % 11) * 23) % s;
        const y = (i * 313 + (i % 13) * 19) % s;
        ctx.fillStyle = i % 3 === 0 ? '#5ea652' : i % 3 === 1 ? '#3d7a39' : '#6cb85c';
        ctx.fillRect(x, y, 3, 6);
      }
      // Subtle sun-dappled moss patches
      for (let i = 0; i < 16; i++) {
        const cx = (i * 157 + 40) % s, cy = (i * 229 + 30) % s, r = 36 + (i % 4) * 18;
        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
        g.addColorStop(0, 'rgba(134, 200, 96, 0.24)');
        g.addColorStop(1, 'rgba(134, 200, 96, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      }
    }).tex, 0.92, 0.02),
    stone: mkMat(makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#7c807c';
      ctx.fillRect(0, 0, s, s);
      // Natural stonework courses
      const rows = 8;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        const cols = 4;
        const cw = s / cols;
        const off = (r % 2) * (cw / 2);
        for (let c = -1; c <= cols; c++) {
          const shade = 112 + ((r * 17 + c * 31) & 31);
          ctx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade - 2})`;
          ctx.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
        }
      }
      // Subtle moss & stone grain
      for (let i = 0; i < 1400; i++) {
        const x = (i * 223) % s, y = (i * 359) % s;
        ctx.fillStyle = i % 7 === 0 ? 'rgba(74, 130, 68, 0.22)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(x, y, 4, 4);
      }
    }).tex, 0.88, 0.05),
    wood: mkMat(makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#9c6b3f';
      ctx.fillRect(0, 0, s, s);
      const planks = 6;
      const ph = s / planks;
      for (let p = 0; p < planks; p++) {
        const tone = p % 2 === 0 ? '#a47244' : '#916137';
        ctx.fillStyle = tone;
        ctx.fillRect(0, p * ph + 2, s, ph - 4);
        // Wood grain streaks
        ctx.strokeStyle = 'rgba(58, 32, 12, 0.18)';
        ctx.lineWidth = 2;
        for (let g = 0; g < 5; g++) {
          const gy = p * ph + 10 + g * (ph / 5.5);
          ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(s, gy + ((p + g) % 3) - 1); ctx.stroke();
        }
        ctx.fillStyle = '#523218';
        ctx.fillRect(0, p * ph, s, 3);
      }
    }).tex, 0.80, 0.04),
    woodDark: mkMat(makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#593a22';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) {
        const x = (i * 193) % s, y = (i * 271) % s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,215,175,0.05)' : 'rgba(0,0,0,0.14)';
        ctx.fillRect(x, y, 3, 18);
      }
    }).tex, 0.88, 0.03),
    roof: mkMat(makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#b44c34';
      ctx.fillRect(0, 0, s, s);
      const rows = 10;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        ctx.fillStyle = r % 2 === 0 ? '#bf533a' : '#a8442d';
        ctx.fillRect(0, r * rh + 2, s, rh - 4);
        ctx.fillStyle = 'rgba(65, 20, 10, 0.35)';
        ctx.fillRect(0, r * rh, s, 4);
      }
    }).tex, 0.72, 0.08),
    plaster: mkMat(makeCanvasTexture((ctx, s) => {
      ctx.fillStyle = '#e7dfd0';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 1200; i++) {
        const x = (i * 179) % s, y = (i * 293) % s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(120,100,75,0.06)';
        ctx.fillRect(x, y, 4, 4);
      }
      // Half-timbered rustic wood framing along edges
      ctx.strokeStyle = '#5c3c24';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, s - 14, s - 14);
    }).tex, 0.86, 0.02),
    foliage: new THREE.MeshStandardMaterial({
      color: 0x2d6a42,
      roughness: 0.9,
      metalness: 0.02
    }),
    water: new THREE.MeshStandardMaterial({
      color: 0x2bb8d6,
      roughness: 0.12,
      metalness: 0.25,
      emissive: 0x0c6b82,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.84
    }),
    lantern: new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.45,
      roughness: 0.25
    })
  };
}

// 3D Steel-Rung KZ Climbable Ladder Mesh Builder
export function createLadderMesh(b, materials) {
  const group = new THREE.Group();
  const isFacingZ = b.w >= b.d; // Wide along X -> rungs span X
  const span = isFacingZ ? b.w : b.d;
  const railOff = Math.max(12, span / 2 - 4);
  const railGeo = new THREE.BoxGeometry(5, b.h, 5);

  const rail1 = new THREE.Mesh(railGeo, materials.ladderRail);
  const rail2 = new THREE.Mesh(railGeo, materials.ladderRail);
  if (isFacingZ) {
    rail1.position.set(-railOff, 0, 0);
    rail2.position.set(railOff, 0, 0);
  } else {
    rail1.position.set(0, 0, -railOff);
    rail2.position.set(0, 0, railOff);
  }
  rail1.castShadow = true; rail2.castShadow = true;
  group.add(rail1, rail2);

  const rungGeo = isFacingZ
    ? new THREE.BoxGeometry(railOff * 2, 3.5, 4)
    : new THREE.BoxGeometry(4, 3.5, railOff * 2);

  const rungStep = 24;
  for (let y = -b.h / 2 + 14; y <= b.h / 2 - 10; y += rungStep) {
    const rung = new THREE.Mesh(rungGeo, materials.ladderRung);
    rung.position.y = y;
    rung.castShadow = true;
    group.add(rung);
  }

  group.position.set(b.cx, b.topY - b.h / 2, b.cz);
  return group;
}

// 3D Triangular Prism Surf Ramp Geometry (matches physics wedge 1-to-1 with crisp world-space UVs!)
export function createSurfRampGeometry(w, h, d, axis = 'z', side = 'both', tileSize = 128) {
  // Build cross-section in XY plane, extrude along Z, then rotate if axis === 'x'
  const spanX = axis === 'z' ? w : d;
  const runLen = axis === 'z' ? d : w;
  const halfX = spanX / 2;

  const shape = new THREE.Shape();
  if (side === 'left') {
    // Slopes up from (-halfX, 0) to (+halfX, h)
    shape.moveTo(-halfX, 0);
    shape.lineTo(halfX, 0);
    shape.lineTo(halfX, h);
    shape.closePath();
  } else if (side === 'right') {
    // Slopes down from (-halfX, h) to (+halfX, 0)
    shape.moveTo(-halfX, 0);
    shape.lineTo(halfX, 0);
    shape.lineTo(-halfX, h);
    shape.closePath();
  } else {
    // Classic A-frame double-sided surf spine!
    shape.moveTo(-halfX, 0);
    shape.lineTo(halfX, 0);
    shape.lineTo(0, h);
    shape.closePath();
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: runLen,
    bevelEnabled: false
  });
  // Center extrusion along Z (-runLen/2 .. +runLen/2) and keep Y in [0 .. h]
  geo.translate(0, 0, -runLen / 2);

  // Normalize UVs to world-space tileSize so dev/neon/ice grids never stretch
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const nz = Math.abs(norm.getZ(i));
    if (nz > 0.7) {
      uv.setXY(i, px / tileSize, py / tileSize);
    } else {
      const slopeDist = Math.hypot(px, py);
      uv.setXY(i, pz / tileSize, slopeDist / tileSize);
    }
  }
  uv.needsUpdate = true;

  if (axis === 'x') {
    // Rotate -90° around Y: (x, y, z) -> (-z, y, x), preserving exact sign match with rel = z - cz!
    geo.rotateY(-Math.PI / 2);
  }
  geo.computeVertexNormals();
  return geo;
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

// Theme-aware Sky Dome (supports 'classic', 'sunset', 'cyber', 'arctic', 'abyss')
export function createSkyDome(theme = 'classic') {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  if (theme === 'abyss') {
    grad.addColorStop(0.00, '#010409');
    grad.addColorStop(0.20, '#03101c');
    grad.addColorStop(0.40, '#05283a');
    grad.addColorStop(0.49, '#0a5264');
    grad.addColorStop(0.535, '#52d4dc');
    grad.addColorStop(0.57, '#0d4356');
    grad.addColorStop(0.76, '#061b2b');
    grad.addColorStop(1.00, '#01050a');
  } else if (theme === 'sunset') {
    grad.addColorStop(0.00, '#1d1b3a');
    grad.addColorStop(0.22, '#5c2d52');
    grad.addColorStop(0.42, '#c85a3b');
    grad.addColorStop(0.51, '#f4a261');
    grad.addColorStop(0.56, '#ffd29d');
    grad.addColorStop(0.70, '#8d5342');
    grad.addColorStop(1.00, '#2e1b18');
  } else if (theme === 'cyber') {
    grad.addColorStop(0.00, '#040510');
    grad.addColorStop(0.28, '#0c1030');
    grad.addColorStop(0.46, '#27144d');
    grad.addColorStop(0.52, '#6b1d6c');
    grad.addColorStop(0.56, '#1c3b6b');
    grad.addColorStop(0.72, '#0a0f24');
    grad.addColorStop(1.00, '#03040a');
  } else if (theme === 'arctic') {
    grad.addColorStop(0.00, '#091b33');
    grad.addColorStop(0.24, '#133c63');
    grad.addColorStop(0.44, '#3a7ca5');
    grad.addColorStop(0.52, '#b6e3f4');
    grad.addColorStop(0.56, '#dff5ff');
    grad.addColorStop(0.74, '#79a8c4');
    grad.addColorStop(1.00, '#263d52');
  } else {
    grad.addColorStop(0.00, '#133b72');
    grad.addColorStop(0.20, '#2c68b2');
    grad.addColorStop(0.42, '#7db6e6');
    grad.addColorStop(0.51, '#d7eaf8');
    grad.addColorStop(0.55, '#eef3f8');
    grad.addColorStop(0.66, '#a6bdd4');
    grad.addColorStop(0.84, '#64768a');
    grad.addColorStop(1.00, '#384452');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2048, 1024);

  if (theme === 'cyber') {
    // Crisp starfield + synthwave neon horizon glow
    for (let i = 0; i < 420; i++) {
      const sx = (i * 389 + 47) % 2048;
      const sy = (i * 211 + 29) % 480;
      const r = (i % 3 === 0) ? 2.2 : 1.2;
      ctx.fillStyle = i % 5 === 0 ? 'rgba(125,211,252,0.9)' : 'rgba(255,255,255,0.75)';
      ctx.fillRect(sx, sy, r, r);
    }
    const sunG = ctx.createRadialGradient(1024, 500, 12, 1024, 500, 340);
    sunG.addColorStop(0.0, 'rgba(244, 114, 182, 0.92)');
    sunG.addColorStop(0.25, 'rgba(168, 85, 247, 0.45)');
    sunG.addColorStop(0.6, 'rgba(56, 189, 248, 0.16)');
    sunG.addColorStop(1.0, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(0, 0, 2048, 1024);
  } else if (theme === 'arctic') {
    // Shimmering emerald-cyan northern aurora ribbons
    for (let a = 0; a < 5; a++) {
      ctx.save();
      ctx.strokeStyle = a % 2 === 0 ? 'rgba(52, 211, 153, 0.24)' : 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 44 + a * 12;
      ctx.beginPath();
      const baseY = 170 + a * 34;
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= 2048; x += 256) {
        ctx.lineTo(x, baseY + Math.sin(x * 0.005 + a * 1.4) * 58);
      }
      ctx.stroke();
      ctx.restore();
    }
  } else if (theme === 'abyss') {
    // Deep-sea eclipse: cold starfield and a luminous vertical rift at the horizon.
    for (let i = 0; i < 520; i++) {
      const sx = (i * 389 + 67) % 2048;
      const sy = (i * 211 + 17) % 500;
      const r = (i % 7 === 0) ? 2.3 : 1.2;
      ctx.fillStyle = i % 5 === 0
        ? 'rgba(103,232,249,0.86)'
        : 'rgba(207,250,254,0.66)';
      ctx.fillRect(sx, sy, r, r);
    }
    const eclipse = ctx.createRadialGradient(1024, 505, 20, 1024, 505, 430);
    eclipse.addColorStop(0.00, 'rgba(207,250,254,0.98)');
    eclipse.addColorStop(0.10, 'rgba(45,212,191,0.82)');
    eclipse.addColorStop(0.34, 'rgba(14,116,144,0.42)');
    eclipse.addColorStop(1.00, 'rgba(8,47,73,0)');
    ctx.fillStyle = eclipse;
    ctx.fillRect(0, 0, 2048, 1024);
    const rift = ctx.createLinearGradient(0, 0, 0, 610);
    rift.addColorStop(0, 'rgba(103,232,249,0)');
    rift.addColorStop(0.62, 'rgba(103,232,249,0.24)');
    rift.addColorStop(1, 'rgba(251,191,36,0.14)');
    ctx.fillStyle = rift;
    ctx.beginPath();
    ctx.moveTo(1000, 0);
    ctx.lineTo(1048, 0);
    ctx.lineTo(1110, 560);
    ctx.lineTo(938, 560);
    ctx.closePath();
    ctx.fill();
  } else {
    // Painted sunlit clouds (warm gold for sunset, crisp white for classic)
    const isSunset = theme === 'sunset';
    const drawCloudPuff = (cx, cy, rx, ry, alpha) => {
      const cg = ctx.createRadialGradient(cx, cy - ry * 0.2, rx * 0.08, cx, cy, rx);
      cg.addColorStop(0, isSunset ? `rgba(255, 214, 168, ${alpha})` : `rgba(255, 253, 246, ${alpha})`);
      cg.addColorStop(0.5, isSunset ? `rgba(224, 122, 95, ${alpha * 0.55})` : `rgba(241, 248, 255, ${alpha * 0.62})`);
      cg.addColorStop(1, 'rgba(194, 214, 236, 0)');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    for (let i = 0; i < 42; i++) {
      const cx = (i * 239 + 90) % 2048;
      const cy = 270 + (i % 6) * 44;
      const rx = 100 + (i % 4) * 58;
      const ry = 28 + (i % 3) * 16;
      drawCloudPuff(cx, cy, rx, ry, 0.36);
    }

    const sx = isSunset ? 1024 : 1320;
    const sy = isSunset ? 430 : 250;
    const sunGlow = ctx.createRadialGradient(sx, sy, 6, sx, sy, 420);
    sunGlow.addColorStop(0.00, 'rgba(255, 254, 242, 1)');
    sunGlow.addColorStop(0.08, isSunset ? 'rgba(255, 198, 125, 0.95)' : 'rgba(255, 246, 214, 0.96)');
    sunGlow.addColorStop(0.24, isSunset ? 'rgba(244, 114, 70, 0.42)' : 'rgba(255, 232, 180, 0.42)');
    sunGlow.addColorStop(1.00, 'rgba(255, 224, 175, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, 2048, 1024);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  // Follows the camera in main.js; 20,000u stays inside the 24,000u far plane
  // and keeps the sky visible along the entire 65,000u Leviathan route.
  const geo = new THREE.SphereGeometry(20000, 36, 24);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false });
  return new THREE.Mesh(geo, mat);
}

// High-dynamic-range procedural PBR environment map (gives butterfly knife & Dev tiles crisp CS2 reflections)
export function createSkyEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.add(createSkyDome());

  // High-intensity sun reflection panel
  const sunPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(3600, 3600),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.25, 1.95), side: THREE.DoubleSide })
  );
  sunPanel.position.set(1800, 3100, 1200);
  sunPanel.lookAt(0, 0, 0);
  envScene.add(sunPanel);

  // Cool sky fill panel
  const skyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(4200, 3200),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 1.15, 1.55), side: THREE.DoubleSide })
  );
  skyPanel.position.set(-2400, 1400, -1800);
  skyPanel.lookAt(0, 0, 0);
  envScene.add(skyPanel);

  // Warm concrete ground bounce panel
  const groundPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(6000, 6000),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.52, 0.44, 0.36), side: THREE.DoubleSide })
  );
  groundPanel.position.set(0, -2400, 0);
  groundPanel.lookAt(0, 0, 0);
  envScene.add(groundPanel);

  const envRT = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return envRT;
}
