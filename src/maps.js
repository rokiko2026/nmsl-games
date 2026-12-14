// Classic CS BHOP & Multi-Theme SURF Maps (Hammer units: 1 unit = 1u)
// Helper: box(cx, topY, cz, w, h, d, type, extra)
function box(cx, topY, cz, w, h, d, type = 'grey', extra = {}) {
  return {
    shape: 'box',
    cx,
    topY,
    cz,
    w,
    h,
    d,
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minY: topY - h,
    maxY: topY,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
    type,
    ...extra
  };
}

// Helper: Surf Wedge Ramp (baseY = bottom elevation, top ridge = baseY + h)
// axis: 'z' (runs along Z, slope in X-Y) | 'x' (runs along X, slope in Z-Y)
// side: 'both' (A-frame spine) | 'left' (slopes facing -X/-Z) | 'right' (slopes facing +X/+Z)
function ramp(cx, baseY, cz, w, h, d, axis = 'z', side = 'both', type = 'mesaRamp', extra = {}) {
  return {
    shape: 'ramp',
    cx,
    baseY,
    topY: baseY + h,
    cz,
    w,
    h,
    d,
    axis,
    side,
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minY: baseY,
    maxY: baseY + h,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
    type,
    ...extra
  };
}

function pillar(cx, baseY, cz, w, h, d, type = 'dark') {
  return box(cx, baseY + h, cz, w, h, d, type);
}

// Climbable KZ Steel Ladder volume (baseY -> baseY + h)
function ladder(cx, baseY, cz, w, h, d, normalX = 0, normalZ = 0) {
  return box(cx, baseY + h, cz, w, h, d, 'ladder', { normalX, normalZ });
}

// ==================== BHOP MAPS (CS CLASSIC) ====================

function buildMap1() {
  const blocks = [];

  blocks.push(box(0, 0, 0, 384, 48, 320, 'start', { stage: 1 }));
  blocks.push(pillar(-208, -48, 0, 32, 240, 320, 'wall'));
  blocks.push(pillar(208, -48, 0, 32, 240, 320, 'wall'));
  blocks.push(pillar(0, -48, 176, 448, 240, 32, 'wall'));
  blocks.push(pillar(0, 192, -144, 448, 32, 32, 'dark'));

  blocks.push(box(0, 0, -340, 208, 28, 176, 'bhop'));
  blocks.push(box(32, 0, -640, 192, 28, 176, 'bhop'));
  blocks.push(box(-32, 0, -940, 192, 28, 176, 'bhop'));
  blocks.push(box(24, 0, -1240, 192, 28, 176, 'bhop'));
  blocks.push(box(0, 0, -1540, 192, 28, 176, 'bhop'));

  for (let z = -400; z >= -1600; z -= 400) {
    blocks.push(pillar(-260, -180, z, 48, 420, 48, 'dark'));
    blocks.push(pillar(260, -180, z, 48, 420, 48, 'dark'));
  }

  blocks.push(box(0, 0, -1900, 320, 48, 300, 'stage', { stage: 2, spawnYaw: Math.PI / 2 }));
  blocks.push(pillar(0, -48, -2066, 360, 220, 32, 'wall'));

  blocks.push(box(-340, 0, -1900, 184, 28, 184, 'bhop'));
  blocks.push(box(-640, 0, -1840, 184, 28, 184, 'bhop'));
  blocks.push(box(-940, 0, -1720, 184, 28, 184, 'bhop'));
  blocks.push(box(-1240, 0, -1780, 184, 28, 184, 'bhop'));
  blocks.push(box(-1540, 0, -1900, 184, 28, 184, 'bhop'));

  blocks.push(box(-1900, 0, -1900, 300, 48, 300, 'stage', { stage: 3, spawnYaw: Math.PI / 2 }));
  blocks.push(pillar(-1900, -48, -2066, 300, 180, 28, 'dark'));

  blocks.push(box(-2240, -32, -1840, 184, 28, 176, 'bhop'));
  blocks.push(box(-2560, -64, -1960, 184, 28, 176, 'bhop'));
  blocks.push(box(-2890, -96, -1820, 184, 28, 176, 'bhop'));
  blocks.push(box(-3220, -128, -1940, 184, 28, 176, 'bhop'));

  blocks.push(box(-3580, -128, -1900, 320, 48, 320, 'stage', { stage: 4, spawnYaw: 0 }));
  blocks.push(pillar(-3756, -176, -1900, 32, 240, 320, 'wall'));

  blocks.push(box(-3580, -128, -2250, 192, 28, 176, 'bhop'));
  blocks.push(box(-3540, -128, -2560, 184, 28, 176, 'bhop'));
  blocks.push(box(-3620, -128, -2870, 184, 28, 176, 'bhop'));
  blocks.push(box(-3580, -128, -3190, 208, 28, 192, 'boost', { boostVel: [0, 390, -760] }));

  blocks.push(box(-3580, -128, -3820, 420, 48, 380, 'end'));
  blocks.push(pillar(-3790, -176, -3820, 32, 260, 380, 'wall'));
  blocks.push(pillar(-3370, -176, -3820, 32, 260, 380, 'wall'));
  blocks.push(pillar(-3580, -176, -4026, 452, 260, 32, 'wall'));
  blocks.push(pillar(-3580, 84, -3640, 452, 32, 32, 'end'));

  return {
    id: 'bhop_dev_eazy',
    name: 'bhop_dev_eazy',
    mode: 'bhop',
    theme: 'classic',
    label: '经典新手训练',
    tier: 'BHOP · Tier 1',
    desc: '经典灰橙 CS 训练图：宽敞起跳节奏、左弯加速、下坡连跳与终段跳台冲刺。',
    killY: -480,
    stages: [
      { stage: 1, x: 0, y: 2, z: 60, yaw: 0 },
      { stage: 2, x: 0, y: 2, z: -1900, yaw: Math.PI / 2 },
      { stage: 3, x: -1900, y: 2, z: -1900, yaw: Math.PI / 2 },
      { stage: 4, x: -3580, y: -126, z: -1900, yaw: 0 }
    ],
    blocks
  };
}

function buildMap2() {
  const blocks = [];

  blocks.push(box(0, 0, 0, 360, 48, 300, 'start', { stage: 1 }));
  blocks.push(pillar(-196, -48, 0, 32, 280, 300, 'wall'));
  blocks.push(pillar(196, -48, 0, 32, 280, 300, 'wall'));

  blocks.push(box(-72, 0, -330, 160, 32, 160, 'bhop'));
  blocks.push(box(76, 16, -630, 160, 32, 160, 'bhop'));
  blocks.push(box(-76, 32, -930, 160, 32, 160, 'bhop'));
  blocks.push(box(72, 48, -1230, 160, 32, 160, 'bhop'));
  blocks.push(box(0, 48, -1540, 160, 32, 160, 'bhop'));

  blocks.push(box(0, 48, -1920, 320, 48, 300, 'stage', { stage: 2, spawnYaw: -Math.PI / 2 }));
  blocks.push(pillar(0, -160, -2380, 220, 560, 220, 'dark'));

  blocks.push(box(280, 68, -2060, 168, 28, 168, 'bhop'));
  blocks.push(box(310, 92, -2380, 168, 28, 168, 'bhop'));
  blocks.push(box(270, 116, -2700, 168, 28, 168, 'bhop'));
  blocks.push(box(0, 140, -2760, 168, 28, 168, 'bhop'));
  blocks.push(box(-270, 164, -2700, 168, 28, 168, 'bhop'));
  blocks.push(box(-310, 188, -2380, 168, 28, 168, 'bhop'));

  blocks.push(box(-310, 192, -2020, 280, 48, 280, 'stage', { stage: 3, spawnYaw: Math.PI / 2 }));

  blocks.push(box(-650, 192, -2020, 168, 28, 136, 'bhop'));
  blocks.push(box(-980, 192, -1960, 168, 28, 136, 'bhop'));
  blocks.push(box(-1310, 192, -2080, 168, 28, 136, 'bhop'));
  blocks.push(box(-1640, 192, -2020, 168, 28, 136, 'bhop'));

  for (let x = -780; x >= -1540; x -= 380) {
    blocks.push(pillar(x, 120, -2220, 40, 260, 40, 'wall'));
    blocks.push(pillar(x, 120, -1820, 40, 260, 40, 'wall'));
    blocks.push(pillar(x, 380, -2020, 40, 32, 440, 'dark'));
  }

  blocks.push(box(-2020, 192, -2020, 300, 48, 300, 'stage', { stage: 4, spawnYaw: 0 }));

  blocks.push(box(-2020, 96, -2420, 210, 28, 190, 'bhop'));
  blocks.push(box(-1960, 64, -2780, 192, 28, 184, 'bhop'));
  blocks.push(box(-2080, 32, -3140, 192, 28, 184, 'bhop'));
  blocks.push(box(-2020, 32, -3500, 192, 28, 184, 'bhop'));

  blocks.push(box(-2020, 32, -3960, 400, 48, 360, 'end'));
  blocks.push(pillar(-2236, -16, -3960, 32, 240, 360, 'wall'));
  blocks.push(pillar(-1804, -16, -3960, 32, 240, 360, 'wall'));
  blocks.push(pillar(-2020, -16, -4156, 464, 240, 32, 'wall'));

  return {
    id: 'bhop_orange_towers',
    name: 'bhop_orange_towers',
    mode: 'bhop',
    theme: 'classic',
    label: '橙灰高塔进阶',
    tier: 'BHOP · Tier 2',
    desc: '经典 CS:S 橙图风格：螺旋攀登中央石塔、高空细桥精准连跳与高速俯冲终点。',
    killY: -360,
    stages: [
      { stage: 1, x: 0, y: 2, z: 50, yaw: 0 },
      { stage: 2, x: 0, y: 50, z: -1920, yaw: -Math.PI / 2 },
      { stage: 3, x: -310, y: 194, z: -2020, yaw: Math.PI / 2 },
      { stage: 4, x: -2020, y: 194, z: -2020, yaw: 0 }
    ],
    blocks
  };
}

function buildMap3() {
  const blocks = [];

  blocks.push(box(0, 0, 0, 360, 48, 320, 'start', { stage: 1 }));

  blocks.push(box(0, 0, -360, 176, 28, 176, 'bhop'));
  blocks.push(box(120, 0, -700, 168, 28, 176, 'bhop'));
  blocks.push(box(200, 0, -1060, 168, 28, 176, 'bhop'));
  blocks.push(box(80, 0, -1420, 168, 28, 176, 'bhop'));
  blocks.push(box(-80, 0, -1780, 168, 28, 176, 'bhop'));
  blocks.push(box(-160, 0, -2140, 168, 28, 176, 'bhop'));

  blocks.push(box(-160, 0, -2540, 320, 48, 280, 'stage', { stage: 2, spawnYaw: 0 }));

  blocks.push(box(-260, 0, -2900, 152, 28, 168, 'bhop'));
  blocks.push(pillar(-160, -40, -3080, 88, 280, 88, 'wall'));
  blocks.push(box(-40, 0, -3260, 152, 28, 168, 'bhop'));
  blocks.push(pillar(-160, -40, -3440, 88, 280, 88, 'wall'));
  blocks.push(box(-280, 0, -3620, 152, 28, 168, 'bhop'));
  blocks.push(pillar(-160, -40, -3800, 88, 280, 88, 'wall'));
  blocks.push(box(-40, 0, -3980, 152, 28, 168, 'bhop'));

  blocks.push(box(-160, 0, -4380, 320, 48, 280, 'stage', { stage: 3, spawnYaw: -Math.PI / 2 }));

  blocks.push(box(190, 0, -4380, 192, 28, 192, 'boost', { boostVel: [760, 390, 0] }));
  blocks.push(box(860, 0, -4380, 224, 28, 224, 'bhop'));
  blocks.push(box(1260, -32, -4300, 176, 28, 184, 'bhop'));
  blocks.push(box(1640, -64, -4460, 176, 28, 184, 'bhop'));
  blocks.push(box(2020, -64, -4380, 192, 28, 192, 'boost', { boostVel: [680, 360, 0] }));

  blocks.push(box(2740, -64, -4380, 320, 48, 300, 'stage', { stage: 4, spawnYaw: -Math.PI / 2 }));

  blocks.push(box(3120, -104, -4300, 176, 28, 176, 'bhop'));
  blocks.push(box(3500, -144, -4460, 176, 28, 176, 'bhop'));
  blocks.push(box(3880, -184, -4320, 176, 28, 176, 'bhop'));
  blocks.push(box(4260, -224, -4380, 192, 28, 192, 'bhop'));

  blocks.push(box(4740, -224, -4380, 440, 48, 420, 'end'));
  blocks.push(pillar(4976, -272, -4380, 32, 280, 420, 'wall'));
  blocks.push(pillar(4740, -272, -4606, 440, 280, 32, 'wall'));
  blocks.push(pillar(4740, -272, -4154, 440, 280, 32, 'wall'));

  return {
    id: 'bhop_skyway_pro',
    name: 'bhop_skyway_pro',
    mode: 'bhop',
    theme: 'classic',
    label: '高空竞速赛道',
    tier: 'BHOP · Tier 3',
    desc: '无上限极速连跳赛道：大弧度 S 弯、柱阵绕跳、双加速跳板与高速下坡冲线。',
    killY: -620,
    stages: [
      { stage: 1, x: 0, y: 2, z: 60, yaw: 0 },
      { stage: 2, x: -160, y: 2, z: -2540, yaw: 0 },
      { stage: 3, x: -160, y: 2, z: -4380, yaw: -Math.PI / 2 },
      { stage: 4, x: 2740, y: -62, z: -4380, yaw: -Math.PI / 2 }
    ],
    blocks
  };
}

// ==================== SURF MAPS (3 DISTINCT VISUAL THEMES) ====================

function buildSurfMesa() {
  // surf_mesa_sunset — Desert Sunset Theme (Tier 1 Beginner Surf)
  const blocks = [];

  // Stage 1: Canyon Rim Start (topY = 620)
  blocks.push(box(0, 620, 0, 420, 48, 320, 'start', { stage: 1 }));
  blocks.push(pillar(-226, 572, 0, 32, 220, 320, 'mesaWall'));
  blocks.push(pillar(226, 572, 0, 32, 220, 320, 'mesaWall'));
  blocks.push(pillar(0, 572, 176, 484, 220, 32, 'mesaWall'));

  // Wide forgiving downhill A-frame Mesa Ramp 1 (drop straight onto either side!)
  blocks.push(ramp(0, 280, -760, 380, 240, 1120, 'z', 'both', 'mesaRamp'));
  // Flanking desert canyon rock pillars
  blocks.push(pillar(-460, 120, -820, 140, 680, 220, 'mesaWall'));
  blocks.push(pillar(460, 120, -1100, 140, 740, 220, 'mesaWall'));

  // Ramp 2: Sweeping slightly right + lower elevation for effortless glide transfer
  blocks.push(ramp(180, 120, -2060, 380, 240, 1140, 'z', 'both', 'mesaRamp'));

  // Stage 2 Canyon Plateau (generous safe landing)
  blocks.push(box(180, 180, -2960, 460, 48, 360, 'stage', { stage: 2, spawnYaw: 0 }));

  // Stage 2: Twin alternating canyon ramps
  blocks.push(ramp(40, -160, -3760, 380, 240, 1120, 'z', 'both', 'mesaRamp'));
  blocks.push(ramp(280, -340, -5020, 380, 240, 1140, 'z', 'both', 'mesaRamp'));
  blocks.push(pillar(-360, -480, -4200, 140, 820, 180, 'mesaWall'));
  blocks.push(pillar(640, -520, -4900, 140, 840, 180, 'mesaWall'));

  // Stage 3 Plateau (turn left toward -X)
  blocks.push(box(240, -280, -5940, 460, 48, 400, 'stage', { stage: 3, spawnYaw: Math.PI / 2 }));
  blocks.push(pillar(240, -328, -6156, 460, 220, 32, 'mesaWall'));

  // Stage 3: Sunset Canyon Run along -X (axis: 'x')
  blocks.push(ramp(-620, -600, -5940, 1140, 240, 380, 'x', 'both', 'mesaRamp'));
  blocks.push(ramp(-1920, -760, -5760, 1160, 240, 380, 'x', 'both', 'mesaRamp'));

  // Stage 4 Launch Rim (turn right back toward -Z)
  blocks.push(box(-2860, -700, -5820, 460, 48, 420, 'stage', { stage: 4, spawnYaw: 0 }));
  blocks.push(pillar(-3106, -748, -5820, 32, 240, 420, 'mesaWall'));

  // Stage 4: Grand Mesa Finale Mega-Ramp -> Golden Sunset Temple
  blocks.push(ramp(-2860, -1080, -6740, 400, 260, 1320, 'z', 'both', 'mesaRamp'));
  blocks.push(box(-2860, -1060, -7820, 620, 48, 520, 'end'));
  blocks.push(pillar(-3186, -1108, -7820, 32, 300, 520, 'mesaWall'));
  blocks.push(pillar(-2534, -1108, -7820, 32, 300, 520, 'mesaWall'));
  blocks.push(pillar(-2860, -1108, -8096, 684, 300, 32, 'mesaWall'));

  return {
    id: 'surf_mesa_sunset',
    name: 'surf_mesa_sunset',
    mode: 'surf',
    theme: 'sunset',
    label: '大漠夕阳滑翔',
    tier: 'SURF · Tier 1',
    desc: '经典大漠夕阳风格：宽阔双面峡谷斜坡，落差平缓易上手，轻松体验贴坡滑翔与腾空飞跃。',
    killY: -1580,
    stages: [
      { stage: 1, x: 0, y: 622, z: 60, yaw: 0 },
      { stage: 2, x: 180, y: 182, z: -2920, yaw: 0 },
      { stage: 3, x: 240, y: -278, z: -5940, yaw: Math.PI / 2 },
      { stage: 4, x: -2860, y: -698, z: -5780, yaw: 0 }
    ],
    blocks
  };
}

function buildSurfKitsune() {
  // surf_kitsune_neon — Cyber Synthwave Night Theme (Tier 2 Intermediate Surf)
  const blocks = [];

  // Stage 1: Cyber Start Bay (topY = 720)
  blocks.push(box(0, 720, 0, 420, 48, 320, 'start', { stage: 1 }));
  blocks.push(pillar(-226, 672, 0, 32, 240, 320, 'neonWall'));
  blocks.push(pillar(226, 672, 0, 32, 240, 320, 'neonWall'));
  blocks.push(pillar(0, 912, -144, 484, 32, 32, 'neonWall'));

  // Iconic Kitsune-style neon bowl/wall ramps (left wall slopes right, right wall slopes left!)
  blocks.push(ramp(-220, 380, -780, 210, 250, 1140, 'z', 'right', 'neonRamp'));
  blocks.push(ramp(220, 380, -780, 210, 250, 1140, 'z', 'left', 'neonRamp'));
  // Cyber overhead neon gate frames
  for (let z = -500; z >= -1200; z -= 350) {
    blocks.push(pillar(-340, 340, z, 28, 420, 28, 'neonWall'));
    blocks.push(pillar(340, 340, z, 28, 420, 28, 'neonWall'));
    blocks.push(pillar(0, 760, z, 708, 28, 28, 'neonWall'));
  }

  // Spine ramp out of the tunnel
  blocks.push(ramp(0, 180, -2080, 360, 240, 1140, 'z', 'both', 'neonRamp'));

  // Stage 2 Neon Deck
  blocks.push(box(0, 240, -3000, 460, 48, 360, 'stage', { stage: 2, spawnYaw: 0 }));

  // Stage 2: Offset Neon Spine S-Weave (sharp air-strafe transfers!)
  blocks.push(ramp(-180, -100, -3820, 350, 240, 1100, 'z', 'both', 'neonRamp'));
  blocks.push(ramp(220, -280, -5080, 350, 240, 1100, 'z', 'both', 'neonRamp'));
  blocks.push(ramp(-140, -460, -6340, 350, 240, 1100, 'z', 'both', 'neonRamp'));

  // Stage 3 Neon Hub (turn right toward +X)
  blocks.push(box(-140, -400, -7260, 460, 48, 400, 'stage', { stage: 3, spawnYaw: -Math.PI / 2 }));

  // Stage 3: High-Speed Cyber Corridor along +X (axis: 'x')
  blocks.push(ramp(720, -740, -7260, 1180, 240, 360, 'x', 'both', 'neonRamp'));
  blocks.push(ramp(2080, -920, -7080, 1180, 240, 360, 'x', 'both', 'neonRamp'));

  // Stage 4 Launch Platform (turn left toward -Z)
  blocks.push(box(3040, -860, -7140, 460, 48, 420, 'stage', { stage: 4, spawnYaw: 0 }));

  // Stage 4: Twin Parallel Neon Speed Ramps + Final Portal
  blocks.push(ramp(2860, -1220, -8040, 210, 250, 1340, 'z', 'right', 'neonRamp'));
  blocks.push(ramp(3220, -1220, -8040, 210, 250, 1340, 'z', 'left', 'neonRamp'));
  blocks.push(box(3040, -1200, -9180, 620, 48, 520, 'end'));
  blocks.push(pillar(2714, -1248, -9180, 32, 300, 520, 'neonWall'));
  blocks.push(pillar(3366, -1248, -9180, 32, 300, 520, 'neonWall'));
  blocks.push(pillar(3040, -948, -8940, 684, 32, 32, 'end'));

  return {
    id: 'surf_kitsune_neon',
    name: 'surf_kitsune_neon',
    mode: 'surf',
    theme: 'cyber',
    label: '赛博霓虹光廊',
    tier: 'SURF · Tier 2',
    desc: '深邃赛博霓虹夜景：V 型光能滑道、交错双脊空转切边与高光泛光霓虹拱门。',
    killY: -1750,
    stages: [
      { stage: 1, x: 0, y: 722, z: 60, yaw: 0 },
      { stage: 2, x: 0, y: 242, z: -2960, yaw: 0 },
      { stage: 3, x: -140, y: -398, z: -7260, yaw: -Math.PI / 2 },
      { stage: 4, x: 3040, y: -858, z: -7100, yaw: 0 }
    ],
    blocks
  };
}

function buildSurfGlacial() {
  // surf_glacial_zen — Arctic Aurora Crystal Ice Theme (Tier 3 Unlimited High-Speed Surf)
  const blocks = [];

  // Stage 1: Summit Glacier Start (topY = 980)
  blocks.push(box(0, 980, 0, 440, 48, 340, 'start', { stage: 1 }));
  blocks.push(pillar(-236, 932, 0, 32, 240, 340, 'iceWall'));
  blocks.push(pillar(236, 932, 0, 32, 240, 340, 'iceWall'));

  // Steep Summit Plunge Ice Ramp (instant 1100+ u/s speed build!)
  blocks.push(ramp(0, 560, -880, 400, 280, 1400, 'z', 'both', 'iceRamp'));
  blocks.push(ramp(240, 300, -2420, 380, 260, 1300, 'z', 'both', 'iceRamp'));

  // Stage 2: High Glacier Shelf
  blocks.push(box(240, 360, -3460, 480, 48, 380, 'stage', { stage: 2, spawnYaw: -Math.PI / 2 }));

  // Stage 2: Sweeping Aurora Arc along +X (axis: 'x')
  blocks.push(ramp(1160, 0, -3460, 1340, 260, 380, 'x', 'both', 'iceRamp'));
  blocks.push(ramp(2660, -240, -3220, 1340, 260, 380, 'x', 'both', 'iceRamp'));
  blocks.push(pillar(1850, -300, -3960, 160, 960, 160, 'iceWall'));
  blocks.push(pillar(2200, -360, -2640, 160, 960, 160, 'iceWall'));

  // Stage 3: Twin-Track Ice Canyon Deck (turn left toward -Z)
  blocks.push(box(3700, -180, -3260, 480, 48, 420, 'stage', { stage: 3, spawnYaw: 0 }));

  // Stage 3: Choose Left or Right Twin Ice Ramps -> Central Crossover Mega-Spine
  blocks.push(ramp(3440, -540, -4200, 260, 240, 1260, 'z', 'both', 'iceRamp'));
  blocks.push(ramp(3960, -540, -4200, 260, 240, 1260, 'z', 'both', 'iceRamp'));
  blocks.push(ramp(3700, -780, -5680, 380, 260, 1320, 'z', 'both', 'iceRamp'));

  // Stage 4: Final Summit Plunge Deck
  blocks.push(box(3700, -720, -6740, 480, 48, 420, 'stage', { stage: 4, spawnYaw: 0 }));

  // Stage 4: Colossal 1680u Glacier Mega-Ramp -> Open Sky Leap into Finish Sanctuary!
  blocks.push(ramp(3700, -1220, -7820, 440, 300, 1680, 'z', 'both', 'iceRamp'));
  blocks.push(box(3700, -1240, -9220, 680, 48, 580, 'end'));
  blocks.push(pillar(3344, -1288, -9220, 32, 320, 580, 'iceWall'));
  blocks.push(pillar(4056, -1288, -9220, 32, 320, 580, 'iceWall'));
  blocks.push(pillar(3700, -1288, -9526, 744, 320, 32, 'iceWall'));

  return {
    id: 'surf_glacial_zen',
    name: 'surf_glacial_zen',
    mode: 'surf',
    theme: 'arctic',
    label: '冰川极光极速',
    tier: 'SURF · Tier 3',
    desc: '极光冰川晶面风格：大落差高速俯冲、双线自由择道与无上限极速飞跃终点圣殿。',
    killY: -1860,
    stages: [
      { stage: 1, x: 0, y: 982, z: 60, yaw: 0 },
      { stage: 2, x: 240, y: 362, z: -3460, yaw: -Math.PI / 2 },
      { stage: 3, x: 3700, y: -178, z: -3220, yaw: 0 },
      { stage: 4, x: 3700, y: -718, z: -6700, yaw: 0 }
    ],
    blocks
  };
}

function buildSurfLagoon() {
  // surf_lagoon_breeze — Desert Oasis Sunset Theme (Tier 1 Wide & Forgiving Beginner Surf)
  const blocks = [];

  // Stage 1: Oasis Rim Start (topY = 560)
  blocks.push(box(0, 560, 0, 440, 48, 340, 'start', { stage: 1 }));
  blocks.push(pillar(-236, 512, 0, 32, 240, 340, 'mesaWall'));
  blocks.push(pillar(236, 512, 0, 32, 240, 340, 'mesaWall'));
  blocks.push(pillar(0, 512, 186, 504, 240, 32, 'mesaWall'));

  // Wide forgiving sunset A-frame ramps
  blocks.push(ramp(0, 240, -800, 400, 240, 1200, 'z', 'both', 'mesaRamp'));
  blocks.push(ramp(140, 100, -2080, 420, 240, 1160, 'z', 'both', 'mesaRamp'));
  // Flanking canyon rock pillars
  blocks.push(pillar(-480, 80, -900, 150, 640, 220, 'mesaWall'));
  blocks.push(pillar(560, 40, -1500, 150, 700, 220, 'mesaWall'));

  // Stage 2 Oasis Plateau
  blocks.push(box(140, 220, -2980, 480, 48, 380, 'stage', { stage: 2, spawnYaw: 0 }));

  // Stage 2: Twin alternating oasis ramps
  blocks.push(ramp(40, -80, -3800, 400, 240, 1120, 'z', 'both', 'mesaRamp'));
  blocks.push(ramp(260, -240, -5060, 400, 240, 1160, 'z', 'both', 'mesaRamp'));
  blocks.push(pillar(-360, -340, -4200, 140, 760, 180, 'mesaWall'));
  blocks.push(pillar(660, -400, -4900, 140, 800, 180, 'mesaWall'));

  // Stage 3 Plateau (turn left toward -X)
  blocks.push(box(240, -160, -5980, 480, 48, 400, 'stage', { stage: 3, spawnYaw: Math.PI / 2 }));
  blocks.push(pillar(240, -208, -6206, 480, 220, 32, 'mesaWall'));

  // Stage 3: Sunset Oasis Run along -X
  blocks.push(ramp(-620, -500, -5980, 1140, 240, 400, 'x', 'both', 'mesaRamp'));
  blocks.push(ramp(-1900, -660, -5780, 1160, 240, 400, 'x', 'both', 'mesaRamp'));

  // Stage 4 Launch Rim (turn right back toward -Z)
  blocks.push(box(-2860, -580, -5840, 480, 48, 420, 'stage', { stage: 4, spawnYaw: 0 }));
  blocks.push(pillar(-3126, -628, -5840, 32, 240, 420, 'mesaWall'));

  // Stage 4: Grand Oasis Finale Mega-Ramp -> Sunset Temple
  blocks.push(ramp(-2860, -960, -6760, 420, 260, 1300, 'z', 'both', 'mesaRamp'));
  blocks.push(box(-2860, -940, -7880, 640, 48, 540, 'end'));
  blocks.push(pillar(-3196, -988, -7880, 32, 300, 540, 'mesaWall'));
  blocks.push(pillar(-2524, -988, -7880, 32, 300, 540, 'mesaWall'));
  blocks.push(pillar(-2860, -988, -8166, 704, 300, 32, 'mesaWall'));

  return {
    id: 'surf_lagoon_breeze',
    name: 'surf_lagoon_breeze',
    mode: 'surf',
    theme: 'sunset',
    label: '绿洲微风滑翔',
    tier: 'SURF · Tier 1',
    desc: '大漠绿洲夕阳新图：超宽双面沙丘滑道与平缓落差，适合新手练习贴坡切边与稳定腾空。',
    killY: -1500,
    stages: [
      { stage: 1, x: 0, y: 562, z: 60, yaw: 0 },
      { stage: 2, x: 140, y: 222, z: -2940, yaw: 0 },
      { stage: 3, x: 240, y: -158, z: -5980, yaw: Math.PI / 2 },
      { stage: 4, x: -2860, y: -578, z: -5780, yaw: 0 }
    ],
    blocks
  };
}

function buildSurfNeonOverdrive() {
  // surf_neon_overdrive — Cyber Synthwave Night Theme (Tier 2 Fast V-Tunnel & Weave Surf)
  const blocks = [];

  // Stage 1: Neon Launch Bay (topY = 760)
  blocks.push(box(0, 760, 0, 440, 48, 340, 'start', { stage: 1 }));
  blocks.push(pillar(-236, 712, 0, 32, 240, 340, 'neonWall'));
  blocks.push(pillar(236, 712, 0, 32, 240, 340, 'neonWall'));
  blocks.push(pillar(0, 952, -154, 504, 32, 32, 'neonWall'));

  // Stage 1: High-speed V-tunnel wall ramps
  blocks.push(ramp(-230, 420, -820, 220, 260, 1240, 'z', 'right', 'neonRamp'));
  blocks.push(ramp(230, 420, -820, 220, 260, 1240, 'z', 'left', 'neonRamp'));
  for (let z = -520; z >= -1220; z -= 350) {
    blocks.push(pillar(-360, 380, z, 28, 460, 28, 'neonWall'));
    blocks.push(pillar(360, 380, z, 28, 460, 28, 'neonWall'));
    blocks.push(pillar(0, 800, z, 748, 28, 28, 'neonWall'));
  }

  // Central spine exit from the tunnel
  blocks.push(ramp(0, 160, -2140, 380, 240, 1200, 'z', 'both', 'neonRamp'));

  // Stage 2 Neon Deck
  blocks.push(box(0, 260, -3060, 480, 48, 380, 'stage', { stage: 2, spawnYaw: 0 }));

  // Stage 2: Offset Neon Spine S-Weave
  blocks.push(ramp(-200, -40, -3900, 360, 240, 1120, 'z', 'both', 'neonRamp'));
  blocks.push(ramp(220, -240, -5140, 360, 240, 1120, 'z', 'both', 'neonRamp'));
  blocks.push(ramp(-160, -440, -6380, 360, 240, 1120, 'z', 'both', 'neonRamp'));

  // Stage 3 Neon Hub (turn right toward +X)
  blocks.push(box(-160, -340, -7300, 480, 48, 400, 'stage', { stage: 3, spawnYaw: -Math.PI / 2 }));

  // Stage 3: Overdrive Corridor along +X
  blocks.push(ramp(720, -680, -7300, 1180, 240, 380, 'x', 'both', 'neonRamp'));
  blocks.push(ramp(2080, -880, -7120, 1180, 240, 380, 'x', 'both', 'neonRamp'));

  // Stage 4 Launch Platform (turn left toward -Z)
  blocks.push(box(3040, -800, -7180, 480, 48, 420, 'stage', { stage: 4, spawnYaw: 0 }));

  // Stage 4: Twin Parallel Overdrive Ramps + Final Portal
  blocks.push(ramp(2860, -1160, -8080, 220, 260, 1360, 'z', 'right', 'neonRamp'));
  blocks.push(ramp(3220, -1160, -8080, 220, 260, 1360, 'z', 'left', 'neonRamp'));
  blocks.push(box(3040, -1140, -9180, 640, 48, 540, 'end'));
  blocks.push(pillar(2714, -1188, -9180, 32, 300, 540, 'neonWall'));
  blocks.push(pillar(3366, -1188, -9180, 32, 300, 540, 'neonWall'));
  blocks.push(pillar(3040, -900, -8940, 684, 32, 32, 'end'));

  return {
    id: 'surf_neon_overdrive',
    name: 'surf_neon_overdrive',
    mode: 'surf',
    theme: 'cyber',
    label: '霓虹超速回廊',
    tier: 'SURF · Tier 2',
    desc: '赛博超速新图：V 型霓虹隧道、连续交错脊线 S 弯与双线高速回廊，考验空中切边节奏。',
    killY: -1800,
    stages: [
      { stage: 1, x: 0, y: 762, z: 60, yaw: 0 },
      { stage: 2, x: 0, y: 262, z: -3020, yaw: 0 },
      { stage: 3, x: -160, y: -338, z: -7300, yaw: -Math.PI / 2 },
      { stage: 4, x: 3040, y: -798, z: -7120, yaw: 0 }
    ],
    blocks
  };
}

function buildSurfFrostSpire() {
  // surf_frost_spire — Arctic Aurora Crystal Ice Theme (Tier 3 Long Steep Spire Surf)
  const blocks = [];

  // Stage 1: Spire Summit Start (topY = 1020)
  blocks.push(box(0, 1020, 0, 440, 48, 340, 'start', { stage: 1 }));
  blocks.push(pillar(-236, 972, 0, 32, 240, 340, 'iceWall'));
  blocks.push(pillar(236, 972, 0, 32, 240, 340, 'iceWall'));
  blocks.push(pillar(0, 972, 186, 504, 240, 32, 'iceWall'));

  // Steep summit plunge ice ramps
  blocks.push(ramp(0, 560, -900, 420, 300, 1400, 'z', 'both', 'iceRamp'));
  blocks.push(ramp(240, 260, -2500, 400, 280, 1320, 'z', 'both', 'iceRamp'));
  blocks.push(pillar(-520, 480, -1000, 160, 700, 180, 'iceWall'));
  blocks.push(pillar(700, 200, -1700, 160, 760, 180, 'iceWall'));

  // Stage 2 High Glacier Shelf (turn right toward +X)
  blocks.push(box(240, 360, -3540, 480, 48, 380, 'stage', { stage: 2, spawnYaw: -Math.PI / 2 }));

  // Stage 2: Sweeping Aurora Arc along +X
  blocks.push(ramp(1200, 0, -3540, 1360, 280, 400, 'x', 'both', 'iceRamp'));
  blocks.push(ramp(2760, -260, -3320, 1360, 280, 400, 'x', 'both', 'iceRamp'));
  blocks.push(pillar(1900, -320, -4040, 160, 980, 160, 'iceWall'));
  blocks.push(pillar(2300, -380, -2700, 160, 980, 160, 'iceWall'));

  // Stage 3 Twin-Track Ice Canyon Deck (turn left toward -Z)
  blocks.push(box(3740, -180, -3360, 480, 48, 420, 'stage', { stage: 3, spawnYaw: 0 }));

  // Stage 3: Choose Left or Right Twin Ice Ramps -> Central Crossover Mega-Spine
  blocks.push(ramp(3480, -540, -4300, 260, 240, 1280, 'z', 'both', 'iceRamp'));
  blocks.push(ramp(4000, -540, -4300, 260, 240, 1280, 'z', 'both', 'iceRamp'));
  blocks.push(ramp(3740, -780, -5780, 400, 280, 1340, 'z', 'both', 'iceRamp'));

  // Stage 4: Final Summit Plunge Deck
  blocks.push(box(3740, -700, -6860, 480, 48, 420, 'stage', { stage: 4, spawnYaw: 0 }));

  // Stage 4: Colossal Frost Mega-Ramp -> Open Sky Leap into Finish Sanctuary!
  blocks.push(ramp(3740, -1180, -7960, 460, 320, 1680, 'z', 'both', 'iceRamp'));
  blocks.push(box(3740, -1160, -9260, 700, 48, 580, 'end'));
  blocks.push(pillar(3374, -1208, -9260, 32, 320, 580, 'iceWall'));
  blocks.push(pillar(4106, -1208, -9260, 32, 320, 580, 'iceWall'));
  blocks.push(pillar(3740, -1208, -9576, 764, 320, 32, 'iceWall'));

  return {
    id: 'surf_frost_spire',
    name: 'surf_frost_spire',
    mode: 'surf',
    theme: 'arctic',
    label: '霜峰极速之巅',
    tier: 'SURF · Tier 3',
    desc: '极光冰川新图：高落差冰峰俯冲、双线冰脊择道与 1680u 巨型冰坡飞跃，挑战极限航速。',
    killY: -1820,
    stages: [
      { stage: 1, x: 0, y: 1022, z: 60, yaw: 0 },
      { stage: 2, x: 240, y: 362, z: -3500, yaw: -Math.PI / 2 },
      { stage: 3, x: 3740, y: -178, z: -3300, yaw: 0 },
      { stage: 4, x: 3740, y: -698, z: -6800, yaw: 0 }
    ],
    blocks
  };
}

// ==================== SCENIC BEGINNER KZ MAP (W + SPACE FRIENDLY!) ====================

function buildKzPineValley() {
  // kz_pine_valley — Peaceful alpine village, waterfall, pine treehouses & summit bell pavilion
  // Designed for 100% plain W + Space climbing (no air-strafe speed-stacking, no orange timeout pads!)
  const blocks = [];

  function addPineTree(x, baseY, z, scale = 1.0) {
    const th = Math.round(110 * scale);
    blocks.push(box(x, baseY + th, z, Math.round(22 * scale), th, Math.round(22 * scale), 'woodDark', { noCollide: true }));
    blocks.push(box(x, baseY + Math.round(135 * scale), z, Math.round(120 * scale), Math.round(52 * scale), Math.round(120 * scale), 'foliage', { noCollide: true }));
    blocks.push(box(x, baseY + Math.round(182 * scale), z, Math.round(92 * scale), Math.round(50 * scale), Math.round(92 * scale), 'foliage', { noCollide: true }));
    blocks.push(box(x, baseY + Math.round(224 * scale), z, Math.round(58 * scale), Math.round(46 * scale), Math.round(58 * scale), 'foliage', { noCollide: true }));
  }

  function addLanternPost(x, baseY, z) {
    blocks.push(box(x, baseY + 62, z, 10, 62, 10, 'woodDark', { noCollide: true }));
    blocks.push(box(x, baseY + 76, z, 18, 16, 18, 'lantern', { noCollide: true }));
    blocks.push(box(x, baseY + 82, z, 26, 6, 26, 'roof', { noCollide: true }));
  }

  // ---- ENVIRONMENT BACKDROP: Turquoise Alpine Lake & Surrounding Mountain Slopes ----
  blocks.push(box(-400, -28, -1200, 4400, 12, 4200, 'water', { noCollide: true }));
  // Surrounding grassy shorebanks & mountain backdrop hills
  blocks.push(box(0, -10, 260, 1400, 80, 560, 'grass'));
  blocks.push(box(-980, 40, -680, 680, 160, 1500, 'grass'));
  blocks.push(box(860, 60, -820, 680, 180, 1600, 'grass'));
  blocks.push(box(-120, 320, -2550, 2400, 420, 680, 'stone')); // Grand waterfall cliff backdrop (front face z = -2210)
  blocks.push(box(-120, 344, -2550, 2420, 24, 700, 'grass'));  // Lush grassy cliff crown (front face z = -2200)

  // Scenic pine trees framing the lake & village
  addPineTree(-340, -10, 140, 1.15);
  addPineTree(330, -10, 160, 1.25);
  addPineTree(-420, -10, -20, 0.95);
  addPineTree(410, -10, -80, 1.1);
  addPineTree(-780, 40, -320, 1.35);
  addPineTree(-760, 40, -820, 1.45);
  addPineTree(680, 60, -450, 1.3);
  addPineTree(720, 60, -980, 1.4);

  // ---------- STAGE 1: 湖畔木栈道 Lakeside Pier & Stepping Stones (y: 0 -> 104) ----------
  blocks.push(box(0, 0, 0, 340, 36, 280, 'start', { stage: 1 }));
  // Wooden pier railings & welcoming lanterns
  addLanternPost(-150, 0, -110);
  addLanternPost(150, 0, -110);

  // Relaxed stone & cedar dock steps across the shimmering lake (gaps ~70-95u, height +24..28u)
  blocks.push(box(0, 16, -270, 160, 56, 130, 'wood'));
  blocks.push(box(120, 40, -460, 150, 72, 130, 'stone'));
  blocks.push(box(0, 64, -660, 150, 96, 130, 'wood'));
  blocks.push(box(-110, 88, -860, 150, 120, 130, 'stone'));
  addLanternPost(-170, 88, -860);

  // Village Cottage 1 (Stage 2 on its wide porch/deck at y = 104)
  blocks.push(box(0, 104, -1110, 280, 140, 240, 'plaster'));
  blocks.push(box(0, 108, -1110, 296, 12, 256, 'stage', { stage: 2, spawnYaw: 0 })); // Stage 2 Cottage Deck!
  addLanternPost(126, 108, -1210);

  // ---------- STAGE 2: 村庄屋檐 Village Rooftops & Timber Bridge (y: 108 -> 204) ----------
  // Hop up to Cottage 2 terracotta roof -> stone garden wall -> wooden suspension bridge
  blocks.push(box(150, 136, -1350, 180, 168, 160, 'plaster'));
  blocks.push(box(150, 146, -1350, 200, 14, 180, 'roof'));
  blocks.push(box(20, 168, -1580, 190, 200, 160, 'plaster'));
  blocks.push(box(20, 178, -1580, 210, 14, 180, 'roof'));
  addLanternPost(110, 178, -1580);

  // Cozy village side house (pure scenery!)
  blocks.push(box(-290, 130, -1380, 200, 170, 200, 'plaster'));
  blocks.push(box(-290, 152, -1380, 224, 24, 224, 'roof'));
  addPineTree(-320, -10, -1160, 1.1);

  // Rustic wooden footbridge steps leading up to Waterfall Overlook
  blocks.push(box(-120, 196, -1800, 150, 24, 140, 'wood'));
  blocks.push(box(-20, 204, -2030, 300, 48, 240, 'stage', { stage: 3, spawnYaw: 0 })); // Stage 3 Waterfall Overlook!
  addLanternPost(-150, 204, -2120);

  // ---------- STAGE 3: 飞瀑青石 Cascading Waterfall & Mossy Boulders (y: 204 -> 344) ----------
  // Shimmering turquoise waterfall pouring down the stone cliff at x = 220!
  blocks.push(box(220, 344, -2196, 160, 376, 18, 'water', { noCollide: true }));
  blocks.push(box(220, -18, -2110, 280, 16, 180, 'water', { noCollide: true })); // Splash pool

  // Wide, easy mossy cliff boulders right beside the waterfall (+32u steps, plain W+Space!)
  blocks.push(box(-170, 236, -2100, 150, 44, 140, 'stone'));
  blocks.push(box(-330, 268, -2100, 150, 44, 140, 'stone'));
  blocks.push(box(-470, 300, -2100, 150, 44, 140, 'stone'));
  // Friendly wooden cliff ladder right on the front face of Stage 4 (z = -2176) up to y = 352!
  blocks.push(ladder(-470, 300, -2174, 56, 56, 14, 0, 1));

  // Stage 4 Waterfall Crest Meadow (y = 344, front face z = -2180, turning right along +X into Pine Canopy!)
  blocks.push(box(-470, 344, -2320, 320, 48, 280, 'stage', { stage: 4, spawnYaw: -Math.PI / 2 }));
  addLanternPost(-340, 344, -2210);

  // ---------- STAGE 4: 松林树屋栈道 Pine Canopy Treehouses (y: 344 -> 464) ----------
  // Giant pine trees along the cliff ridge with wooden treehouse decks wrapped around them!
  addPineTree(-170, 344, -2450, 1.55);
  blocks.push(box(-170, 376, -2320, 176, 24, 156, 'wood'));
  addLanternPost(-170, 376, -2385);

  addPineTree(100, 344, -2460, 1.65);
  blocks.push(box(100, 408, -2320, 176, 24, 156, 'wood'));

  addPineTree(370, 344, -2440, 1.7);
  blocks.push(box(370, 438, -2300, 176, 24, 156, 'wood'));
  addLanternPost(370, 438, -2365);

  // Stage 5 Ancient Ruins Archway (y = 464, turning toward +Z along eastern ridge!)
  blocks.push(box(660, 464, -2280, 300, 48, 280, 'stage', { stage: 5, spawnYaw: Math.PI }));
  // Scenic mossy stone archway framing Stage 5
  blocks.push(pillar(520, 464, -2160, 36, 180, 36, 'stone'));
  blocks.push(pillar(800, 464, -2160, 36, 180, 36, 'stone'));
  blocks.push(pillar(660, 644, -2160, 316, 32, 44, 'stone'));

  // ---------- STAGE 5: 古道石阶 Ancient Mountain Ruins (y: 464 -> 572) ----------
  // Scenic stepped stone slabs curving gently back along the high eastern ridge (+28..32u steps)
  blocks.push(box(660, 492, -1950, 164, 36, 140, 'stone'));
  blocks.push(box(780, 520, -1740, 160, 36, 140, 'stone'));
  addLanternPost(845, 520, -1740);
  blocks.push(box(640, 548, -1530, 160, 36, 140, 'stone'));
  blocks.push(box(720, 572, -1260, 300, 48, 280, 'stage', { stage: 6, spawnYaw: Math.PI })); // Stage 6 Summit Base!
  addPineTree(910, 480, -1340, 1.3);

  // ---------- STAGE 6: 山顶钟亭 Summit Bell Pavilion (y: 572 -> 660) ----------
  // Final scenic wooden steps + triumphant arrival at the Golden Summit Bell Pavilion!
  blocks.push(box(720, 600, -1000, 160, 28, 130, 'wood'));
  blocks.push(box(620, 630, -800, 160, 28, 130, 'wood'));
  addLanternPost(556, 630, -800);

  // Grand Golden Summit Bell Pavilion (END ZONE at y = 660!)
  blocks.push(box(720, 660, -480, 420, 48, 380, 'end'));
  // Pavilion timber pillars & warm terracotta pagoda roof overlooking the whole valley!
  blocks.push(pillar(530, 660, -650, 28, 210, 28, 'woodDark'));
  blocks.push(pillar(910, 660, -650, 28, 210, 28, 'woodDark'));
  blocks.push(pillar(530, 660, -310, 28, 210, 28, 'woodDark'));
  blocks.push(pillar(910, 660, -310, 28, 210, 28, 'woodDark'));
  blocks.push(box(720, 892, -480, 480, 28, 440, 'roof'));
  blocks.push(box(720, 920, -480, 340, 28, 300, 'roof'));
  blocks.push(box(720, 948, -480, 160, 28, 140, 'roof'));
  // Glowing golden summit bell lantern hanging in the center of the pavilion
  blocks.push(box(720, 820, -480, 44, 52, 44, 'lantern', { noCollide: true }));

  return {
    id: 'kz_pine_valley',
    name: 'kz_pine_valley',
    mode: 'kz',
    theme: 'classic',
    label: '松林山谷 · 风景入门',
    tier: 'KZ · Tier 1 入门',
    desc: '轻松风景向入门 KZ：无需叠加速，纯 W+空格 即可畅爬！穿越碧蓝湖畔木栈道、红瓦村屋檐、飞瀑青石、松林树屋与古道石阶，登顶山顶钟亭俯瞰全景。',
    killY: -36,
    stages: [
      { stage: 1, x: 0,    y: 2,   z: 50,    yaw: 0 },
      { stage: 2, x: 0,    y: 110, z: -1110, yaw: 0 },
      { stage: 3, x: -20,  y: 206, z: -2030, yaw: 0 },
      { stage: 4, x: -470, y: 346, z: -2320, yaw: -Math.PI / 2 },
      { stage: 5, x: 660,  y: 466, z: -2280, yaw: Math.PI },
      { stage: 6, x: 720,  y: 574, z: -1260, yaw: Math.PI }
    ],
    blocks
  };
}

// ==================== KZ EPIC MEGA-MAP (10 STAGES · 0u -> 2240u) ====================

function buildKzOdyssey() {
  // kz_monolith_odyssey — Inspired by kz_synergy_x, kz_giantbean, kz_longjumps2 & kz_colors
  const blocks = [];

  // ---------- STAGE 1: 迎宾阶梯 Warmup Courtyard (y: 0 -> 200) ----------
  blocks.push(box(0, 0, 0, 420, 48, 340, 'start', { stage: 1 }));
  blocks.push(pillar(-226, -48, 0, 32, 260, 340, 'wall'));
  blocks.push(pillar(226, -48, 0, 32, 260, 340, 'wall'));
  blocks.push(pillar(0, -48, 186, 484, 260, 32, 'wall'));

  // Ascending warm sandstone/concrete steps along -Z (+36..40u per jump, gaps ~100-130u)
  blocks.push(box(0, 36, -320, 160, 32, 128, 'kzBlock'));
  blocks.push(box(110, 76, -540, 144, 32, 128, 'kzBlock'));
  blocks.push(box(-20, 116, -770, 144, 32, 128, 'kzBlock'));
  blocks.push(box(-130, 156, -1000, 144, 32, 128, 'kzBlock'));
  blocks.push(box(0, 196, -1240, 160, 32, 128, 'kzBlock'));

  // Architectural courtyard framing pillars
  blocks.push(pillar(-290, -120, -640, 64, 520, 64, 'dark'));
  blocks.push(pillar(290, -120, -960, 64, 560, 64, 'dark'));

  // Stage 2 Terrace (y = 200)
  blocks.push(box(0, 200, -1560, 340, 48, 300, 'stage', { stage: 2, spawnYaw: 0 }));

  // ---------- STAGE 2: 双塔绕柱 Pillar Wraps & Side-Strafes (y: 200 -> 360) ----------
  // Classic kz_synergy wrap dividers — strafe smoothly around walls!
  blocks.push(box(-120, 232, -1860, 128, 32, 128, 'kzBlock'));
  blocks.push(pillar(0, 160, -2010, 120, 280, 48, 'wall')); // Divider 1
  blocks.push(box(130, 264, -2140, 128, 32, 128, 'kzBlock'));
  blocks.push(pillar(0, 190, -2290, 120, 280, 48, 'wall')); // Divider 2
  blocks.push(box(-130, 296, -2420, 128, 32, 128, 'kzBlock'));
  blocks.push(pillar(0, 220, -2570, 120, 280, 48, 'wall')); // Divider 3
  blocks.push(box(120, 328, -2700, 128, 32, 128, 'kzBlock'));
  blocks.push(box(0, 360, -2960, 160, 32, 128, 'kzBlock'));

  // Stage 3 Cliff Base (y = 360)
  blocks.push(box(0, 360, -3280, 340, 48, 300, 'stage', { stage: 3, spawnYaw: 0 }));

  // ---------- STAGE 3: 铁梯绝壁 The Ladder Cliffs (y: 360 -> 800) ----------
  // Tall vertical concrete cliff tower with 3 climbable steel-rung ladders & offset decks!
  blocks.push(pillar(0, 312, -3520, 280, 488, 80, 'wall')); // Cliff Face 1 (top flush at y = 800)
  blocks.push(ladder(0, 360, -3474, 56, 176, 14, 0, 1));    // Ladder 1: y 360 -> 536
  blocks.push(box(0, 528, -3380, 180, 24, 160, 'kzBlock')); // Mid Ledge 1 (y = 528)

  // Hop right to Cliff Face 2
  blocks.push(box(240, 556, -3420, 160, 28, 160, 'kzBlock'));
  blocks.push(pillar(240, 520, -3560, 220, 320, 72, 'wall')); // Cliff Face 2
  blocks.push(ladder(240, 556, -3518, 56, 152, 14, 0, 1));    // Ladder 2: y 556 -> 708
  blocks.push(box(240, 700, -3430, 180, 24, 140, 'kzBlock')); // Mid Ledge 2 (y = 700)

  // Hop left to final ladder onto Stage 4 Deck
  blocks.push(box(0, 724, -3440, 160, 28, 140, 'kzBlock'));
  blocks.push(ladder(0, 724, -3474, 56, 92, 14, 0, 1));       // Ladder 3: y 724 -> 816

  // Stage 4 High Terrace (y = 800, turning left toward -X)
  blocks.push(box(0, 800, -3660, 360, 48, 320, 'stage', { stage: 4, spawnYaw: Math.PI / 2 }));

  // ---------- STAGE 4: 橙色连跳长廊 KZ Bhop Tech Bridge (y: 800 -> 840) ----------
  // Classic KZ mid-course orange bhop bridge along -X with a safe mid-rest island!
  blocks.push(box(-320, 800, -3660, 156, 28, 164, 'bhop'));
  blocks.push(box(-600, 804, -3600, 156, 28, 164, 'bhop'));
  blocks.push(box(-880, 808, -3720, 156, 28, 164, 'bhop'));
  blocks.push(box(-1160, 812, -3660, 156, 28, 164, 'bhop'));
  // Mid-bridge safe concrete rest island
  blocks.push(box(-1480, 816, -3660, 220, 36, 220, 'kzBlock'));
  blocks.push(box(-1790, 820, -3600, 156, 28, 164, 'bhop'));
  blocks.push(box(-2070, 824, -3720, 156, 28, 164, 'bhop'));
  blocks.push(box(-2350, 832, -3660, 156, 28, 164, 'bhop'));

  // Stage 5 Base Deck (y = 840)
  blocks.push(box(-2700, 840, -3660, 340, 48, 320, 'stage', { stage: 5, spawnYaw: Math.PI / 2 }));

  // ---------- STAGE 5: 螺旋巨柱 The Spiral Monolith (y: 840 -> 1240) ----------
  // Massive central obsidian monolith at (-3240, -3660) with 360-degree ascending climb ledges!
  blocks.push(pillar(-3240, 740, -3660, 300, 620, 300, 'dark'));

  // Spiral climb around the 4 faces (+40u per jump -> crisp KZ rhythm!)
  blocks.push(box(-3020, 880, -3560, 128, 28, 128, 'kzBlock'));
  blocks.push(box(-3020, 920, -3800, 128, 28, 128, 'kzBlock'));
  blocks.push(box(-3240, 960, -3890, 128, 28, 128, 'kzBlock'));
  blocks.push(box(-3460, 1000, -3800, 128, 28, 128, 'kzBlock'));
  blocks.push(box(-3460, 1040, -3560, 128, 28, 128, 'kzBlock'));
  blocks.push(box(-3240, 1080, -3430, 128, 28, 128, 'kzBlock'));
  blocks.push(box(-3020, 1120, -3520, 128, 28, 128, 'kzBlock'));
  blocks.push(box(-3020, 1164, -3760, 128, 28, 128, 'kzBlock')); // +44u jump
  blocks.push(box(-3240, 1216, -3890, 136, 28, 128, 'kzBlock')); // +52u crouch-jump!

  // Stage 6 Deck at top-north of Monolith (y = 1240, facing -Z)
  blocks.push(box(-3240, 1240, -4220, 340, 48, 320, 'stage', { stage: 6, spawnYaw: 0 }));

  // ---------- STAGE 6: 长跳试炼场 Longjump Gallery (y: 1240 -> 1240) ----------
  // Classic kz_longjumps2 red-white striped LJ pads (180u -> 195u -> 210u -> 220u -> 228u)!
  // Flat elevation so every clean landing triggers live LJ distance & sync telemetry!
  blocks.push(box(-3240, 1240, -4640, 220, 36, 200, 'ljBlock')); // gap 160u (warmup)
  blocks.push(box(-3240, 1240, -5025, 220, 36, 200, 'ljBlock')); // gap 185u
  blocks.push(box(-3240, 1240, -5425, 220, 36, 200, 'ljBlock')); // gap 200u
  blocks.push(box(-3240, 1240, -5840, 220, 36, 200, 'ljBlock')); // gap 215u
  blocks.push(box(-3240, 1240, -6265, 220, 36, 200, 'ljBlock')); // gap 225u

  // Framing skylight gallery ribs
  for (let z = -4640; z >= -6240; z -= 400) {
    blocks.push(pillar(-3420, 1200, z, 32, 260, 32, 'wall'));
    blocks.push(pillar(-3060, 1200, z, 32, 260, 32, 'wall'));
    blocks.push(pillar(-3240, 1460, z, 392, 28, 32, 'dark'));
  }

  // Stage 7 Deck (y = 1240, turning right toward +X)
  blocks.push(box(-3240, 1240, -6660, 340, 48, 320, 'stage', { stage: 7, spawnYaw: -Math.PI / 2 }));

  // ---------- STAGE 7: 空中折返桥 Zig-Zag Skybeams (y: 1240 -> 1520) ----------
  // Narrow precision steel beams stepping skyward along +X over the cloud sea!
  blocks.push(box(-2920, 1276, -6600, 140, 24, 80, 'kzBlock'));
  blocks.push(box(-2660, 1312, -6740, 140, 24, 80, 'kzBlock'));
  blocks.push(box(-2400, 1348, -6580, 140, 24, 80, 'kzBlock'));
  blocks.push(box(-2140, 1384, -6740, 140, 24, 80, 'kzBlock'));
  blocks.push(box(-1880, 1424, -6600, 140, 24, 80, 'kzBlock'));
  blocks.push(box(-1620, 1464, -6720, 140, 24, 80, 'kzBlock'));
  blocks.push(box(-1360, 1504, -6620, 140, 24, 80, 'kzBlock'));

  // Stage 8 Tower Entry (y = 1520)
  blocks.push(box(-1020, 1520, -6660, 340, 48, 340, 'stage', { stage: 8, spawnYaw: -Math.PI / 2 }));

  // ---------- STAGE 8: 高塔梯井 Vertical Shaft & Box Jumps (y: 1520 -> 1900) ----------
  // Enclosed sunlit concrete tower shaft centered around (-580, -6660)
  blocks.push(pillar(-580, 1472, -6900, 460, 520, 32, 'wall')); // North wall
  blocks.push(pillar(-580, 1472, -6420, 460, 520, 32, 'wall')); // South wall
  blocks.push(pillar(-350, 1472, -6660, 32, 428, 480, 'wall')); // East wall (top flush with Stage 9 at y = 1900)

  // Interior shaft ascent: box crouch-jumps + opposing ladder climb!
  blocks.push(box(-720, 1564, -6580, 136, 28, 136, 'kzBlock'));
  blocks.push(box(-560, 1612, -6740, 136, 28, 136, 'kzBlock')); // +48u crouch-jump
  blocks.push(box(-440, 1660, -6580, 136, 28, 136, 'kzBlock'));
  // Tall shaft steel ladder up the East interior wall (y 1660 -> 1910)
  blocks.push(ladder(-374, 1660, -6580, 14, 254, 56, -1, 0));

  // Stage 9 Roof Terrace right atop the East shaft wall (y = 1900, facing +X)
  blocks.push(box(-180, 1900, -6660, 360, 48, 360, 'stage', { stage: 9, spawnYaw: -Math.PI / 2 }));

  // ---------- STAGE 9: 天际断桥 The Skyway Gauntlet (y: 1900 -> 2080) ----------
  // High-altitude precision islands + boost launch + spire corner wrap!
  blocks.push(box(140, 1932, -6580, 108, 28, 108, 'kzBlock'));
  blocks.push(box(380, 1964, -6740, 108, 28, 108, 'kzBlock'));
  blocks.push(box(620, 1996, -6580, 108, 28, 108, 'kzBlock'));
  blocks.push(box(880, 2004, -6660, 160, 28, 160, 'boost', { boostVel: [520, 380, 0] }));
  blocks.push(box(1380, 2040, -6660, 240, 36, 240, 'kzBlock')); // Boost landing deck!
  blocks.push(pillar(1620, 1980, -6660, 48, 240, 140, 'wall')); // Final wrap divider
  blocks.push(box(1640, 2072, -6460, 128, 28, 128, 'kzBlock'));

  // Stage 10 Summit Base (y = 2080, facing +Z)
  blocks.push(box(1640, 2080, -6160, 340, 48, 320, 'stage', { stage: 10, spawnYaw: Math.PI }));

  // ---------- STAGE 10: 登顶圣殿 Summit Spire Ascent (y: 2080 -> 2240) ----------
  // Final heroic climb to the Golden Summit Citadel overlooking the entire 10-stage world!
  blocks.push(box(1640, 2116, -5860, 136, 28, 128, 'kzBlock'));
  blocks.push(box(1500, 2156, -5640, 128, 28, 128, 'kzBlock'));
  blocks.push(box(1740, 2196, -5440, 128, 28, 128, 'kzBlock'));
  blocks.push(box(1640, 2236, -5200, 160, 28, 128, 'ljBlock'));

  // Final Summit Ladder Spire + Golden Finish Citadel (y = 2240)
  blocks.push(box(1640, 2240, -4780, 520, 56, 460, 'end'));
  blocks.push(pillar(1364, 2184, -4780, 32, 320, 460, 'wall'));
  blocks.push(pillar(1916, 2184, -4780, 32, 320, 460, 'wall'));
  blocks.push(pillar(1640, 2184, -4534, 584, 320, 32, 'wall'));
  blocks.push(pillar(1640, 2504, -5000, 584, 36, 36, 'end')); // Golden Triumph Arch!

  return {
    id: 'kz_monolith_odyssey',
    name: 'kz_monolith_odyssey',
    mode: 'kz',
    theme: 'classic',
    label: '巨构天梯 · 10 段史诗攀爬',
    tier: 'KZ · 超长巨图',
    desc: '致敬经典 CS KZ 长图：10 大区域连续攀登 2240u 高度，含铁梯攀爬、双塔绕柱、橙块连跳桥、螺旋巨柱、长跳试炼场（实时 LJ 测距）与登顶圣殿！支持正式 1 存点 / 2 读点 / 3 回退。',
    killY: -420,
    stages: [
      { stage: 1,  x: 0,     y: 2,    z: 60,    yaw: 0 },
      { stage: 2,  x: 0,     y: 202,  z: -1560, yaw: 0 },
      { stage: 3,  x: 0,     y: 362,  z: -3280, yaw: 0 },
      { stage: 4,  x: 0,     y: 802,  z: -3660, yaw: Math.PI / 2 },
      { stage: 5,  x: -2700, y: 842,  z: -3660, yaw: Math.PI / 2 },
      { stage: 6,  x: -3240, y: 1242, z: -4220, yaw: 0 },
      { stage: 7,  x: -3240, y: 1242, z: -6660, yaw: -Math.PI / 2 },
      { stage: 8,  x: -1020, y: 1522, z: -6660, yaw: -Math.PI / 2 },
      { stage: 9,  x: -180,  y: 1902, z: -6660, yaw: -Math.PI / 2 },
      { stage: 10, x: 1640,  y: 2082, z: -6160, yaw: Math.PI }
    ],
    blocks
  };
}

export const MAPS = [
  buildMap1(),
  buildMap2(),
  buildMap3(),
  buildSurfMesa(),
  buildSurfKitsune(),
  buildSurfGlacial(),
  buildSurfLagoon(),
  buildSurfNeonOverdrive(),
  buildSurfFrostSpire(),
  buildKzPineValley(),
  buildKzOdyssey()
];
