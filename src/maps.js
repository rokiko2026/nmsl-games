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

export const MAPS = [
  buildMap1(),
  buildMap2(),
  buildMap3(),
  buildSurfMesa(),
  buildSurfKitsune(),
  buildSurfGlacial()
];
