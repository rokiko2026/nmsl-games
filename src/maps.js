// Classic CS Dev-Texture BHOP Maps (Hammer units: 1 unit = 1u, player jump height ~57u, base flat jump ~215u)
// Helper: box(cx, topY, cz, w, h, d, type, extra)
function box(cx, topY, cz, w, h, d, type = 'grey', extra = {}) {
  return {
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

// Architectural decorative pillar/wall helper (solid so players can bounce/surf or orient visually)
function pillar(cx, baseY, cz, w, h, d, type = 'dark') {
  return box(cx, baseY + h, cz, w, h, d, type);
}

function buildMap1() {
  // bhop_dev_eazy — Tier 1 classic grey/orange starter course (4 Stages)
  const blocks = [];

  // Stage 1: Start Zone (facing -Z, yaw = 0)
  blocks.push(box(0, 0, 0, 384, 48, 320, 'start', { stage: 1 }));
  // Framing arch & walls around Start
  blocks.push(pillar(-208, -48, 0, 32, 240, 320, 'wall'));
  blocks.push(pillar(208, -48, 0, 32, 240, 320, 'wall'));
  blocks.push(pillar(0, -48, 176, 448, 240, 32, 'wall'));
  blocks.push(pillar(0, 192, -144, 448, 32, 32, 'dark'));

  // 5 generous straight BHOP pads (edge gap ~124-144u)
  blocks.push(box(0, 0, -340, 208, 28, 176, 'bhop'));
  blocks.push(box(32, 0, -640, 192, 28, 176, 'bhop'));
  blocks.push(box(-32, 0, -940, 192, 28, 176, 'bhop'));
  blocks.push(box(24, 0, -1240, 192, 28, 176, 'bhop'));
  blocks.push(box(0, 0, -1540, 192, 28, 176, 'bhop'));

  // Decorative side Dev-pillars along Stage 1 corridor
  for (let z = -400; z >= -1600; z -= 400) {
    blocks.push(pillar(-260, -180, z, 48, 420, 48, 'dark'));
    blocks.push(pillar(260, -180, z, 48, 420, 48, 'dark'));
  }

  // Stage 2 Safe Platform (turning left toward -X)
  blocks.push(box(0, 0, -1900, 320, 48, 300, 'stage', { stage: 2, spawnYaw: Math.PI / 2 }));
  blocks.push(pillar(0, -48, -2066, 360, 220, 32, 'wall')); // Backstop wall so players read the left turn

  // Stage 2: Smooth left curve pads heading -X (yaw = +PI/2 looks -X)
  blocks.push(box(-340, 0, -1900, 184, 28, 184, 'bhop'));
  blocks.push(box(-640, 0, -1840, 184, 28, 184, 'bhop'));
  blocks.push(box(-940, 0, -1720, 184, 28, 184, 'bhop'));
  blocks.push(box(-1240, 0, -1780, 184, 28, 184, 'bhop'));
  blocks.push(box(-1540, 0, -1900, 184, 28, 184, 'bhop'));

  // Stage 3 Safe Platform (descending stagger)
  blocks.push(box(-1900, 0, -1900, 300, 48, 300, 'stage', { stage: 3, spawnYaw: Math.PI / 2 }));
  blocks.push(pillar(-1900, -48, -2066, 300, 180, 28, 'dark'));

  // Stage 3: Descending speed pads along -X (height drops boost air-strafe time!)
  blocks.push(box(-2240, -32, -1840, 184, 28, 176, 'bhop'));
  blocks.push(box(-2560, -64, -1960, 184, 28, 176, 'bhop'));
  blocks.push(box(-2890, -96, -1820, 184, 28, 176, 'bhop'));
  blocks.push(box(-3220, -128, -1940, 184, 28, 176, 'bhop'));

  // Stage 4 Safe Platform (turn right back toward -Z for finale)
  blocks.push(box(-3580, -128, -1900, 320, 48, 320, 'stage', { stage: 4, spawnYaw: 0 }));
  blocks.push(pillar(-3756, -176, -1900, 32, 240, 320, 'wall'));

  // Stage 4: Final sprint + Cyan Boost jump to Finish!
  blocks.push(box(-3580, -128, -2250, 192, 28, 176, 'bhop'));
  blocks.push(box(-3540, -128, -2560, 184, 28, 176, 'bhop'));
  blocks.push(box(-3620, -128, -2870, 184, 28, 176, 'bhop'));
  blocks.push(box(-3580, -128, -3190, 208, 28, 192, 'boost', { boostVel: [0, 390, -760] }));

  // Golden END ZONE
  blocks.push(box(-3580, -128, -3820, 420, 48, 380, 'end'));
  blocks.push(pillar(-3790, -176, -3820, 32, 260, 380, 'wall'));
  blocks.push(pillar(-3370, -176, -3820, 32, 260, 380, 'wall'));
  blocks.push(pillar(-3580, -176, -4026, 452, 260, 32, 'wall'));
  blocks.push(pillar(-3580, 84, -3640, 452, 32, 32, 'end'));

  return {
    id: 'bhop_dev_eazy',
    name: 'bhop_dev_eazy',
    label: '经典新手训练',
    tier: 'Tier 1 · 入门',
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
  // bhop_orange_towers — Tier 2 CS:S Orange Tower Ascent & Plunge (4 Stages)
  const blocks = [];

  // Stage 1: Start Hall
  blocks.push(box(0, 0, 0, 360, 48, 300, 'start', { stage: 1 }));
  blocks.push(pillar(-196, -48, 0, 32, 280, 300, 'wall'));
  blocks.push(pillar(196, -48, 0, 32, 280, 300, 'wall'));

  // Alternating zig-zag towers
  blocks.push(box(-72, 0, -330, 160, 32, 160, 'bhop'));
  blocks.push(box(76, 16, -630, 160, 32, 160, 'bhop'));
  blocks.push(box(-76, 32, -930, 160, 32, 160, 'bhop'));
  blocks.push(box(72, 48, -1230, 160, 32, 160, 'bhop'));
  blocks.push(box(0, 48, -1540, 160, 32, 160, 'bhop'));

  // Stage 2: Base of Central Monolith Tower
  blocks.push(box(0, 48, -1920, 320, 48, 300, 'stage', { stage: 2, spawnYaw: -Math.PI / 2 }));
  // Central architectural monolith around (-240, -2360)
  blocks.push(pillar(0, -160, -2380, 220, 560, 220, 'dark'));

  // Ascending clockwise spiral around the central monolith (+24u per hop)
  blocks.push(box(280, 68, -2060, 168, 28, 168, 'bhop'));
  blocks.push(box(310, 92, -2380, 168, 28, 168, 'bhop'));
  blocks.push(box(270, 116, -2700, 168, 28, 168, 'bhop'));
  blocks.push(box(0, 140, -2760, 168, 28, 168, 'bhop'));
  blocks.push(box(-270, 164, -2700, 168, 28, 168, 'bhop'));
  blocks.push(box(-310, 188, -2380, 168, 28, 168, 'bhop'));

  // Stage 3: High Tower Deck (heading -Z)
  blocks.push(box(-310, 192, -2020, 280, 48, 280, 'stage', { stage: 3, spawnYaw: Math.PI / 2 }));

  // Narrow sky-bridge precision pads heading -X
  blocks.push(box(-650, 192, -2020, 168, 28, 136, 'bhop'));
  blocks.push(box(-980, 192, -1960, 168, 28, 136, 'bhop'));
  blocks.push(box(-1310, 192, -2080, 168, 28, 136, 'bhop'));
  blocks.push(box(-1640, 192, -2020, 168, 28, 136, 'bhop'));

  // Architectural Dev Arches framing the sky-bridge
  for (let x = -780; x >= -1540; x -= 380) {
    blocks.push(pillar(x, 120, -2220, 40, 260, 40, 'wall'));
    blocks.push(pillar(x, 120, -1820, 40, 260, 40, 'wall'));
    blocks.push(pillar(x, 380, -2020, 40, 32, 440, 'dark'));
  }

  // Stage 4: Plunge Deck
  blocks.push(box(-2020, 192, -2020, 300, 48, 300, 'stage', { stage: 4, spawnYaw: 0 }));

  // Dramatic drop-down speed chain heading -Z
  blocks.push(box(-2020, 96, -2420, 210, 28, 190, 'bhop'));
  blocks.push(box(-1960, 64, -2780, 192, 28, 184, 'bhop'));
  blocks.push(box(-2080, 32, -3140, 192, 28, 184, 'bhop'));
  blocks.push(box(-2020, 32, -3500, 192, 28, 184, 'bhop'));

  // Finish Hall
  blocks.push(box(-2020, 32, -3960, 400, 48, 360, 'end'));
  blocks.push(pillar(-2236, -16, -3960, 32, 240, 360, 'wall'));
  blocks.push(pillar(-1804, -16, -3960, 32, 240, 360, 'wall'));
  blocks.push(pillar(-2020, -16, -4156, 464, 240, 32, 'wall'));

  return {
    id: 'bhop_orange_towers',
    name: 'bhop_orange_towers',
    label: '橙灰高塔进阶',
    tier: 'Tier 2 · 进阶',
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
  // bhop_skyway_pro — Tier 3 High-Speed Strafe Arena (4 Stages)
  const blocks = [];

  // Stage 1: Sky Launch Runway
  blocks.push(box(0, 0, 0, 360, 48, 320, 'start', { stage: 1 }));

  // Wide momentum-building S-curve
  blocks.push(box(0, 0, -360, 176, 28, 176, 'bhop'));
  blocks.push(box(120, 0, -700, 168, 28, 176, 'bhop'));
  blocks.push(box(200, 0, -1060, 168, 28, 176, 'bhop'));
  blocks.push(box(80, 0, -1420, 168, 28, 176, 'bhop'));
  blocks.push(box(-80, 0, -1780, 168, 28, 176, 'bhop'));
  blocks.push(box(-160, 0, -2140, 168, 28, 176, 'bhop'));

  // Stage 2: Pillar Weave Hall (strafe around central dividers!)
  blocks.push(box(-160, 0, -2540, 320, 48, 280, 'stage', { stage: 2, spawnYaw: 0 }));

  blocks.push(box(-260, 0, -2900, 152, 28, 168, 'bhop'));
  blocks.push(pillar(-160, -40, -3080, 88, 280, 88, 'wall'));
  blocks.push(box(-40, 0, -3260, 152, 28, 168, 'bhop'));
  blocks.push(pillar(-160, -40, -3440, 88, 280, 88, 'wall'));
  blocks.push(box(-280, 0, -3620, 152, 28, 168, 'bhop'));
  blocks.push(pillar(-160, -40, -3800, 88, 280, 88, 'wall'));
  blocks.push(box(-40, 0, -3980, 152, 28, 168, 'bhop'));

  // Stage 3: Boost Skyway
  blocks.push(box(-160, 0, -4380, 320, 48, 280, 'stage', { stage: 3, spawnYaw: -Math.PI / 2 }));

  // Heading +X across giant boost-assisted sky gaps
  blocks.push(box(190, 0, -4380, 192, 28, 192, 'boost', { boostVel: [760, 390, 0] }));
  blocks.push(box(860, 0, -4380, 224, 28, 224, 'bhop'));
  blocks.push(box(1260, -32, -4300, 176, 28, 184, 'bhop'));
  blocks.push(box(1640, -64, -4460, 176, 28, 184, 'bhop'));
  blocks.push(box(2020, -64, -4380, 192, 28, 192, 'boost', { boostVel: [680, 360, 0] }));

  // Stage 4: Final Speed Descent
  blocks.push(box(2740, -64, -4380, 320, 48, 300, 'stage', { stage: 4, spawnYaw: -Math.PI / 2 }));

  blocks.push(box(3120, -104, -4300, 176, 28, 176, 'bhop'));
  blocks.push(box(3500, -144, -4460, 176, 28, 176, 'bhop'));
  blocks.push(box(3880, -184, -4320, 176, 28, 176, 'bhop'));
  blocks.push(box(4260, -224, -4380, 192, 28, 192, 'bhop'));

  // Finish Arena
  blocks.push(box(4740, -224, -4380, 440, 48, 420, 'end'));
  blocks.push(pillar(4976, -272, -4380, 32, 280, 420, 'wall'));
  blocks.push(pillar(4740, -272, -4606, 440, 280, 32, 'wall'));
  blocks.push(pillar(4740, -272, -4154, 440, 280, 32, 'wall'));

  return {
    id: 'bhop_skyway_pro',
    name: 'bhop_skyway_pro',
    label: '高空竞速赛道',
    tier: 'Tier 3 · 竞速',
    desc: '专为 600–1200+ u/s 空中加速打造：大弧度 S 弯、柱阵绕跳、双加速跳板与高速下坡冲线。',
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

export const MAPS = [buildMap1(), buildMap2(), buildMap3()];
