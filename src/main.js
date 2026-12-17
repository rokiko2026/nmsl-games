import * as THREE from '../vendor/three.module.min.js';
import { createMaterials, createTiledBoxGeometry, createSurfRampGeometry, createLadderMesh, createSkyDome, createSkyEnvironment } from './textures.js?v=15';
import { BhopPhysics, TICK_DT } from './physics.js?v=15';
import { MAPS } from './maps.js?v=16';
import { sfx } from './audio.js?v=8';
import { createKnifeViewmodel, KNIFE_SKINS } from './viewmodel.js?v=8';
import { MultiplayerClient } from './net.js?v=9';
import { GhostRecorder, GhostPlayer, GHOST_HZ, compactGhostReplay } from './ghost.js?v=8';
import { UltraPostFX } from './postfx.js?v=10';
import { createWorldAtmosphere } from './worldfx.js?v=11';

const STORAGE_KEY = 'nmsl_bhop_v1_';

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, val) {
  try {
    localStorage.setItem(STORAGE_KEY + key, JSON.stringify(val));
  } catch {
    // Ignore private mode / quota errors
  }
}

function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) return '00:00.00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec - Math.floor(sec)) * 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function speedColor(spd) {
  if (spd >= 1000) return '#f472b6';
  if (spd >= 750) return '#fbbf24';
  if (spd >= 520) return '#34d399';
  if (spd >= 340) return '#38bdf8';
  return '#f8fafc';
}

const isCoarsePointer = Boolean(
  (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
  ('ontouchstart' in window && Math.min(window.innerWidth, window.innerHeight) <= 960)
);

function randomNick() {
  return 'BHopper_' + String(Math.floor(1000 + Math.random() * 9000));
}

// Persistent player settings & records
const settings = loadJSON('settings', {
  sens: 2.2,
  fov: 100,
  autoBhop: true,
  airAccel: 150,
  viewmodel: true,
  knifeSkin: 'fade',
  hidePlayers: false,
  showGhost: true,
  mobileAssist: true,
  autoFullscreen: !isCoarsePointer,
  quality: isCoarsePointer ? 'standard' : 'ultra',
  muted: false,
  touchMode: isCoarsePointer,
  nick: randomNick(),
  mapIndex: 0
});
if (typeof settings.touchMode !== 'boolean') settings.touchMode = isCoarsePointer;
if (typeof settings.hidePlayers !== 'boolean') settings.hidePlayers = false;
if (typeof settings.showGhost !== 'boolean') settings.showGhost = true;
if (typeof settings.mobileAssist !== 'boolean') settings.mobileAssist = true;
if (typeof settings.autoFullscreen !== 'boolean') settings.autoFullscreen = !isCoarsePointer;
if (!['ultra', 'high', 'standard'].includes(settings.quality)) {
  settings.quality = isCoarsePointer ? 'standard' : 'ultra';
}
if (!KNIFE_SKINS[settings.knifeSkin]) settings.knifeSkin = 'fade';
if (!settings.nick || settings.nick === 'Player') {
  settings.nick = randomNick();
  saveJSON('settings', settings);
}

const records = loadJSON('records', {}); // { [mapId]: { bestTime, bestMaxSpeed, clears } }

function persistSettings() {
  saveJSON('settings', settings);
}

function persistRecords() {
  saveJSON('records', records);
}

// DOM refs
const container = document.getElementById('viewport');
const speedVignette = document.getElementById('speedVignette');
const hudMap = document.getElementById('hudMap');
const hudStage = document.getElementById('hudStage');
const hudTimer = document.getElementById('hudTimer');
const hudPb = document.getElementById('hudPb');
const hudJumps = document.getElementById('hudJumps');
const hudStatusPill = document.getElementById('hudStatusPill');
const hudNetPill = document.getElementById('hudNetPill');
const menuNetStatus = document.getElementById('menuNetStatus');
const nickInput = document.getElementById('nickInput');
const nickSaveBtn = document.getElementById('nickSaveBtn');
const hidePlayersToggle = document.getElementById('hidePlayersToggle');
const ghostToggle = document.getElementById('ghostToggle');
const wrTitle = document.getElementById('wrTitle');
const wrGhostStatus = document.getElementById('wrGhostStatus');
const wrList = document.getElementById('wrList');
const speedVal = document.getElementById('speedVal');
const speedDelta = document.getElementById('speedDelta');
const syncVal = document.getElementById('syncVal');
const bannerEl = document.getElementById('centerBanner');
const chatWrap = document.getElementById('chatWrap');
const chatLog = document.getElementById('chatLog');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');
const chatCancelBtn = document.getElementById('chatCancelBtn');
const menuOverlay = document.getElementById('menuOverlay');
const pcFsBtn = document.getElementById('pcFsBtn');
const resumeBtn = document.getElementById('resumeBtn');
const restartBtn = document.getElementById('restartBtn');
const mapGrid = document.getElementById('mapGrid');
const modeTabs = document.getElementById('modeTabs');
let mapFilterMode = 'all';
const sensSlider = document.getElementById('sensSlider');
const sensNum = document.getElementById('sensNum');
const fovSlider = document.getElementById('fovSlider');
const fovNum = document.getElementById('fovNum');
const autoFsToggle = document.getElementById('autoFsToggle');
const touchToggle = document.getElementById('touchToggle');
const mobileAssistToggle = document.getElementById('mobileAssistToggle');
const qualitySelect = document.getElementById('qualitySelect');
const autoToggle = document.getElementById('autoToggle');
const vmToggle = document.getElementById('vmToggle');
const knifeSkinSelect = document.getElementById('knifeSkinSelect');
const muteToggle = document.getElementById('muteToggle');
const aaSelect = document.getElementById('aaSelect');

// Mobile touch DOM refs
const touchDpad = document.getElementById('touchDpad');
const dpadEls = {
  w: document.getElementById('tdW'),
  a: document.getElementById('tdA'),
  s: document.getElementById('tdS'),
  d: document.getElementById('tdD')
};
const touchLookZone = document.getElementById('touchLookZone');
const tMenuBtn = document.getElementById('tMenuBtn');
const tChatBtn = document.getElementById('tChatBtn');
const tRestartBtn = document.getElementById('tRestartBtn');
const tCpBtn = document.getElementById('tCpBtn');
const tTpBtn = document.getElementById('tTpBtn');
const tFsBtn = document.getElementById('tFsBtn');
const tJumpBtn = document.getElementById('tJumpBtn');
const tHopLockBtn = document.getElementById('tHopLockBtn');
const tCrouchBtn = document.getElementById('tCrouchBtn');
const tInspectBtn = document.getElementById('tInspectBtn');

const keyEls = {
  w: document.getElementById('kW'),
  a: document.getElementById('kA'),
  s: document.getElementById('kS'),
  d: document.getElementById('kD'),
  jump: document.getElementById('kJump'),
  crouch: document.getElementById('kCrouch')
};

// Three.js scene setup (with ACES Filmic tone mapping, soft sun shadows & PBR sky reflections)
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc4e8);
scene.fog = new THREE.FogExp2(0xbed5ec, 0.000125);

const camera = new THREE.PerspectiveCamera(settings.fov, window.innerWidth / window.innerHeight, 2, 24000);
scene.add(camera);

// Classic bright Source 2 daylight lighting + player-following 4K directional shadow frustum
const hemiLight = new THREE.HemisphereLight(0xa6d4ff, 0x6b5f52, 0.78);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff5e0, 1.55);
sunLight.position.set(1100, 2100, 850);
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 200;
sunLight.shadow.camera.far = 5600;
sunLight.shadow.camera.left = -1400;
sunLight.shadow.camera.right = 1400;
sunLight.shadow.camera.top = 1400;
sunLight.shadow.camera.bottom = -1400;
sunLight.shadow.bias = -0.00038;
sunLight.shadow.normalBias = 1.8;
scene.add(sunLight);
scene.add(sunLight.target);

const fillLight = new THREE.DirectionalLight(0x8ec5fc, 0.45);
fillLight.position.set(-1400, 950, -1600);
scene.add(fillLight);

// Subtle camera-space specular glint light so the VFX butterfly knife gleams crisply while spinning
const knifeGlintLight = new THREE.PointLight(0xfff4e0, 1.35, 85, 1.4);
knifeGlintLight.position.set(14, 10, -8);
camera.add(knifeGlintLight);

let skyDomeMesh = createSkyDome('classic');
let activeTheme = 'classic';
scene.add(skyDomeMesh);
const skyEnvRT = createSkyEnvironment(renderer);
const postFX = new UltraPostFX(renderer);
const atmosphere = createWorldAtmosphere(scene);

const THEME_LIGHTING = {
  classic: {
    bg: 0x9fc4e8, fog: 0xbed5ec, fogDensity: 0.000125,
    hemiSky: 0xa6d4ff, hemiGround: 0x6b5f52, hemiInt: 0.78,
    sunCol: 0xfff5e0, sunInt: 1.55,
    fillCol: 0x8ec5fc, fillInt: 0.45
  },
  sunset: {
    bg: 0xd88c6a, fog: 0xe2a07a, fogDensity: 0.00011,
    hemiSky: 0xffcfa3, hemiGround: 0x5c3645, hemiInt: 0.85,
    sunCol: 0xffb76b, sunInt: 1.75,
    fillCol: 0xa78bfa, fillInt: 0.48
  },
  cyber: {
    bg: 0x0b0e22, fog: 0x12142b, fogDensity: 0.000105,
    hemiSky: 0x38bdf8, hemiGround: 0x4c1d95, hemiInt: 0.92,
    sunCol: 0xc4b5fd, sunInt: 1.25,
    fillCol: 0xf472b6, fillInt: 0.65
  },
  arctic: {
    bg: 0x7cb8d8, fog: 0x9ccfe8, fogDensity: 0.00010,
    hemiSky: 0x99f6e4, hemiGround: 0x3b5978, hemiInt: 0.92,
    sunCol: 0xe6f7ff, sunInt: 1.48,
    fillCol: 0x7dd3fc, fillInt: 0.55
  },
  abyss: {
    bg: 0x03101c, fog: 0x061b2b, fogDensity: 0.00008,
    hemiSky: 0x5eead4, hemiGround: 0x04111b, hemiInt: 0.72,
    sunCol: 0x67e8f9, sunInt: 1.15,
    fillCol: 0x0e7490, fillInt: 0.58
  }
};

function applyMapTheme(theme = 'classic') {
  const key = THEME_LIGHTING[theme] ? theme : 'classic';
  const cfg = THEME_LIGHTING[key];
  scene.background.setHex(cfg.bg);
  scene.fog.color.setHex(cfg.fog);
  scene.fog.density = cfg.fogDensity;
  hemiLight.color.setHex(cfg.hemiSky);
  hemiLight.groundColor.setHex(cfg.hemiGround);
  hemiLight.intensity = cfg.hemiInt;
  sunLight.color.setHex(cfg.sunCol);
  sunLight.intensity = cfg.sunInt;
  fillLight.color.setHex(cfg.fillCol);
  fillLight.intensity = cfg.fillInt;

  if (activeTheme !== key) {
    activeTheme = key;
    if (skyDomeMesh) {
      scene.remove(skyDomeMesh);
      if (skyDomeMesh.geometry) skyDomeMesh.geometry.dispose();
      if (skyDomeMesh.material) {
        if (skyDomeMesh.material.map) skyDomeMesh.material.map.dispose();
        skyDomeMesh.material.dispose();
      }
    }
    skyDomeMesh = createSkyDome(key);
    scene.add(skyDomeMesh);
  }
}

// World-space impact/boost 3D spark bursts
const WORLD_PARTICLES = 64;
const wpPos = new Float32Array(WORLD_PARTICLES * 3);
const wpCol = new Float32Array(WORLD_PARTICLES * 3);
const wpPool = Array.from({ length: WORLD_PARTICLES }, () => ({
  active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4, r: 1, g: 1, b: 1
}));
let wpCursor = 0;
const wpGeo = new THREE.BufferGeometry();
wpGeo.setAttribute('position', new THREE.BufferAttribute(wpPos, 3));
wpGeo.setAttribute('color', new THREE.BufferAttribute(wpCol, 3));
const wpPoints = new THREE.Points(wpGeo, new THREE.PointsMaterial({
  size: 10,
  vertexColors: true,
  transparent: true,
  opacity: 0.85,
  blending: THREE.AdditiveBlending,
  depthWrite: false
}));
wpPoints.frustumCulled = false;
scene.add(wpPoints);

function spawnWorldBurst(x, y, z, hexColor, count = 12, speed = 150) {
  if (settings.quality === 'standard') return;
  const col = new THREE.Color(hexColor);
  for (let i = 0; i < count; i++) {
    const p = wpPool[wpCursor];
    wpCursor = (wpCursor + 1) % WORLD_PARTICLES;
    const ang = Math.random() * Math.PI * 2;
    const sp = (0.35 + Math.random() * 0.65) * speed;
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 18;
    p.y = y + 4;
    p.z = z + (Math.random() - 0.5) * 18;
    p.vx = Math.cos(ang) * sp;
    p.vy = 70 + Math.random() * 140;
    p.vz = Math.sin(ang) * sp;
    p.maxLife = 0.28 + Math.random() * 0.25;
    p.life = p.maxLife;
    p.r = col.r; p.g = col.g; p.b = col.b;
  }
}

function updateWorldParticles(dt) {
  let any = false;
  for (let i = 0; i < WORLD_PARTICLES; i++) {
    const p = wpPool[i];
    const pi = i * 3;
    if (p.active) {
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        wpPos[pi] = 99999; wpPos[pi + 1] = 99999; wpPos[pi + 2] = 99999;
      } else {
        any = true;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 420 * dt;
        const a = p.life / p.maxLife;
        wpPos[pi] = p.x; wpPos[pi + 1] = p.y; wpPos[pi + 2] = p.z;
        wpCol[pi] = p.r * a; wpCol[pi + 1] = p.g * a; wpCol[pi + 2] = p.b * a;
      }
    } else {
      wpPos[pi] = 99999; wpPos[pi + 1] = 99999; wpPos[pi + 2] = 99999;
    }
  }
  wpPoints.visible = any;
  if (any) {
    wpGeo.attributes.position.needsUpdate = true;
    wpGeo.attributes.color.needsUpdate = true;
  }
}

function applyGraphicsQuality() {
  const q = settings.quality;
  const isUltra = q === 'ultra';
  const isHighOrUltra = q === 'ultra' || q === 'high';

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isUltra ? 2 : isHighOrUltra ? 1.75 : 1.25));
  renderer.shadowMap.enabled = isHighOrUltra;
  sunLight.castShadow = isHighOrUltra;

  const desiredShadowRes = isUltra ? Math.min(4096, renderer.capabilities.maxTextureSize || 2048) : 2048;
  if (sunLight.shadow.mapSize.width !== desiredShadowRes) {
    sunLight.shadow.mapSize.set(desiredShadowRes, desiredShadowRes);
    if (sunLight.shadow.map) {
      sunLight.shadow.map.dispose();
      sunLight.shadow.map = null;
    }
  }

  scene.environment = isHighOrUltra ? skyEnvRT.texture : null;
  knifeGlintLight.visible = isHighOrUltra;
  atmosphere.setVisible(isHighOrUltra);
  postFX.enabled = isUltra;

  if (!isHighOrUltra) {
    speedVignette.style.opacity = '0';
  }
  if (typeof materials !== 'undefined' && materials) {
    Object.values(materials).forEach((m) => {
      m.normalScale.set(isHighOrUltra ? (isUltra ? 1.0 : 0.75) : 0.0, isHighOrUltra ? (isUltra ? 1.0 : 0.75) : 0.0);
      m.needsUpdate = true;
    });
  }
  renderer.shadowMap.needsUpdate = true;
}

const materials = createMaterials();
const viewmodel = createKnifeViewmodel(settings.knifeSkin);
viewmodel.group.visible = settings.viewmodel;
camera.add(viewmodel.group);

const ghostRecorder = new GhostRecorder();
const ghostPlayer = new GhostPlayer(scene);
ghostPlayer.setEnabled(settings.showGhost);

// Physics & runtime state
const physics = new BhopPhysics({
  autoBhop: settings.autoBhop,
  airAccel: settings.airAccel
});
sfx.setMuted(settings.muted);

let currentMap = MAPS[Math.max(0, Math.min(MAPS.length - 1, settings.mapIndex || 0))];
let mapGroup = null;
let blockMeshes = new Map();
let flashPads = []; // { mesh, timer }
let zoneBeacons = [];

let currentStage = 1;
let runState = 'start'; // 'start' | 'running' | 'finished' | 'practice'
let runTime = 0;
let practiceCP = null; // { x, y, z, yaw } (used on BHOP/Surf)
let kzCheckpoints = []; // Official KZ CP stack: [{ x, y, z, yaw, stage }]
let kzCpCount = 0;
let kzTpCount = 0;
let inStartZone = true;
let pointerLocked = false;
let pointerLockWarmup = 0; // Drop first 2 mousemove events after lock (Windows cursor recenter spike)
let chatOpen = false;
let bannerTimer = 0;

// Input state (keyboard + multi-touch)
const keysDown = new Set();
let pendingYawDelta = 0;
let tickYawDelta = 0;
let jumpPressedQueued = false;

let touchJoyForward = 0;
let touchJoySide = 0;
let touchJumpHeld = false;
let touchHopLock = false;
let touchCrouch = false;

function isPlaying() {
  if (chatOpen) return false;
  if (settings.touchMode) return menuOverlay.classList.contains('hidden');
  return pointerLocked;
}

function syncPhysicsAssist() {
  physics.cvars.mobileAssist = Boolean(settings.touchMode && settings.mobileAssist);
  updateHudStatic();
}

function applyTouchMode() {
  document.body.classList.toggle('touch-mode', settings.touchMode);
  if (settings.touchMode && document.pointerLockElement) {
    document.exitPointerLock();
  }
  if (settings.touchMode && settings.mobileAssist) {
    const wantHopLock = currentMap && currentMap.mode === 'bhop';
    touchHopLock = wantHopLock;
    tHopLockBtn.classList.toggle('active', wantHopLock);
    tHopLockBtn.textContent = wantHopLock ? '连跳锁: 开' : '连跳锁: 关';
  } else if (!settings.touchMode) {
    touchJoyForward = 0;
    touchJoySide = 0;
    touchJumpHeld = false;
    touchHopLock = false;
    touchCrouch = false;
    tHopLockBtn.classList.remove('active');
    tHopLockBtn.textContent = '连跳锁: 关';
    tCrouchBtn.classList.remove('active');
    tJumpBtn.classList.remove('active');
  }
  syncPhysicsAssist();
}

// Chat system (multiplayer live chat + local commands)
function addChat(text, cls = 'sys') {
  const line = document.createElement('div');
  line.className = `chat-line ${cls}`;
  line.textContent = text;
  chatLog.appendChild(line);
  while (chatLog.children.length > 40) {
    chatLog.removeChild(chatLog.firstChild);
  }
  chatLog.scrollTop = chatLog.scrollHeight;
}

function addPlayerChat(nick, color, text, isHistory = false) {
  const line = document.createElement('div');
  line.className = 'chat-line player';
  if (isHistory) line.style.opacity = '0.72';
  const nameSpan = document.createElement('span');
  nameSpan.className = 'chat-nick';
  nameSpan.style.color = color || '#38bdf8';
  nameSpan.textContent = `${nick}:`;
  const msgSpan = document.createElement('span');
  msgSpan.textContent = text;
  line.appendChild(nameSpan);
  line.appendChild(msgSpan);
  chatLog.appendChild(line);
  while (chatLog.children.length > 40) {
    chatLog.removeChild(chatLog.firstChild);
  }
  chatLog.scrollTop = chatLog.scrollHeight;
}

function renderLeaderboard(board) {
  wrTitle.textContent = `${currentMap.name} 全服最快榜 (WR)`;
  wrList.innerHTML = '';
  if (!board || board.length === 0) {
    const empty = document.createElement('div');
    empty.style.color = 'var(--muted)';
    empty.textContent = '暂无通关记录，成为第一个创造 WR 的玩家！';
    wrList.appendChild(empty);
    return;
  }
  board.slice(0, 5).forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'wr-row';
    const left = document.createElement('span');
    left.textContent = `#${idx + 1} ${item.nick}`;
    if (idx === 0) left.style.color = '#fbbf24';
    const right = document.createElement('span');
    right.textContent = `${formatTime(item.time)} · ${item.maxSpeed || 0} u/s`;
    row.appendChild(left);
    row.appendChild(right);
    wrList.appendChild(row);
  });
}

// Multiplayer WebSocket client
const mp = new MultiplayerClient(scene, {
  onStatus({ connected, online, pingMs, unconfigured, mapUnsupported }) {
    if (connected) {
      const pingStr = pingMs ? ` · ${pingMs}ms` : '';
      const txt = `● 在线 ${online} 人${pingStr}`;
      hudNetPill.textContent = txt;
      hudNetPill.className = 'pill online';
      menuNetStatus.textContent = txt;
      menuNetStatus.style.color = '#34d399';
    } else {
      const txt = unconfigured
        ? '○ 单机模式'
        : mapUnsupported
          ? '○ 该地图暂未开放联机'
          : '○ 重连中（单机可玩）';
      hudNetPill.textContent = txt;
      hudNetPill.className = 'pill offline';
      menuNetStatus.textContent = txt;
      menuNetStatus.style.color = '#94a3b8';
    }
  },
  onSystem(text) {
    addChat(`[房间] ${text}`, 'info');
  },
  onWarn(text) {
    addChat(`[提示] ${text}`, 'warn');
  },
  onChat(msg, isHistory) {
    addPlayerChat(msg.nick, msg.color, msg.text, isHistory);
  },
  onRemoteFinish(msg) {
    const tag = msg.isWR ? ' ★ 新全服纪录 WR!' : '';
    addChat(`[全服] ${msg.nick} 通关 ${currentMap.name}！用时 ${formatTime(msg.time)} · 极速 ${msg.maxSpeed} u/s${tag}`, msg.isWR ? 'pb' : 'info');
    if (msg.isWR) {
      showBanner(`${msg.nick} 刷新全服纪录 ${formatTime(msg.time)}!`, '#fbbf24', 2.4);
    }
  },
  onLeaderboard(board) {
    renderLeaderboard(board);
  },
  onWrGhostUpdated(msg) {
    if (currentMap) {
      const mapId = currentMap.id;
      loadGhostForMap(mapId, false).then((applied) => {
        if (!applied || !currentMap || currentMap.id !== mapId) return;
        addChat(`[幽灵] 全服第一回放已更新：${msg.nick} (${formatTime(msg.time)})`, 'pb');
      });
    }
  }
});
mp.setHidden(settings.hidePlayers);

async function loadGhostForMap(mapId, announce = false) {
  wrGhostStatus.textContent = '幽灵加载中...';
  const serverGhost = await mp.fetchWrGhost(mapId);
  // Guard against rapid map switch
  if (!currentMap || currentMap.id !== mapId) return false;

  if (serverGhost && ghostPlayer.load(serverGhost, 'WR')) {
    wrGhostStatus.textContent = `★ WR 回放：${serverGhost.nick} (${formatTime(serverGhost.time)})`;
    if (announce) {
      addChat(`[幽灵] 已加载全服第一回放：${serverGhost.nick} (${formatTime(serverGhost.time)})，按 G 可开关。`, 'info');
    }
    return true;
  }

  const localPbGhost = loadJSON('pb_ghost_' + mapId, null);
  if (localPbGhost && ghostPlayer.load(localPbGhost, 'PB')) {
    wrGhostStatus.textContent = `★ 本地 PB 回放：${formatTime(localPbGhost.time)}`;
    return true;
  }

  ghostPlayer.clear();
  wrGhostStatus.textContent = '暂无回放（通关即录制）';
  return true;
}

function showBanner(text, color = '#fbbf24', duration = 1.6) {
  bannerEl.textContent = text;
  bannerEl.style.color = color;
  bannerEl.classList.add('show');
  bannerTimer = duration;
}

function getStageSpawn(stageNum) {
  return currentMap.stages.find((s) => s.stage === stageNum) || currentMap.stages[0];
}

function spawnAt(stageNum, resetTimer = false) {
  const sp = getStageSpawn(stageNum);
  currentStage = sp.stage;
  physics.resetState(sp.x, sp.y, sp.z, sp.yaw);
  if (resetTimer) {
    runState = 'start';
    runTime = 0;
    inStartZone = true;
    practiceCP = null;
    kzCheckpoints = [];
    kzCpCount = 0;
    kzTpCount = 0;
    physics.resetRunMetrics();
    ghostRecorder.clear();
  }
  updateHudStatic();
}

function loadMap(index, announce = true) {
  let safeIndex = Number(index);
  if (!Number.isInteger(safeIndex)) safeIndex = Number(settings.mapIndex) || 0;
  safeIndex = Math.max(0, Math.min(MAPS.length - 1, safeIndex));
  settings.mapIndex = safeIndex;
  persistSettings();
  currentMap = MAPS[safeIndex];

  if (mapGroup) {
    scene.remove(mapGroup);
    const sharedMaterials = new Set(Object.values(materials));
    const disposedMaterials = new Set();
    mapGroup.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((mat) => {
        if (mat && !sharedMaterials.has(mat) && !disposedMaterials.has(mat)) {
          mat.dispose();
          disposedMaterials.add(mat);
        }
      });
    });
  }

  mapGroup = new THREE.Group();
  blockMeshes = new Map();
  flashPads = [];
  zoneBeacons = [];

  currentMap.blocks.forEach((b) => {
    if (b.type === 'ladder') {
      const ladderObj = createLadderMesh(b, materials);
      mapGroup.add(ladderObj);
      blockMeshes.set(b, ladderObj);
      return;
    }

    const isRamp = b.shape === 'ramp';
    const geo = isRamp
      ? createSurfRampGeometry(b.w, b.h, b.d, b.axis || 'z', b.side || 'both', 128)
      : createTiledBoxGeometry(b.w, b.h, b.d, 128);

    let mat = materials[b.type] || materials.grey;
    if (b.type === 'bhop') mat = materials.orange;

    const mesh = new THREE.Mesh(geo, mat);
    if (isRamp) {
      mesh.position.set(b.cx, b.baseY, b.cz);
    } else {
      mesh.position.set(b.cx, b.topY - b.h / 2, b.cz);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mapGroup.add(mesh);
    blockMeshes.set(b, mesh);

    // Crisp glowing corner pillars & zone frame for Start / End zones
    if (b.type === 'start' || b.type === 'end') {
      const col = b.type === 'start' ? 0x34d399 : 0xfbbf24;
      const beamGeo = new THREE.BoxGeometry(b.w + 4, 8, b.d + 4);
      const beamMat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.35,
        wireframe: true
      });
      const frame = new THREE.Mesh(beamGeo, beamMat);
      frame.position.set(b.cx, b.topY + 6, b.cz);
      frame.userData.baseY = b.topY + 6;
      mapGroup.add(frame);
      zoneBeacons.push(frame);

      const postGeo = new THREE.CylinderGeometry(3.5, 5, 110, 8);
      const postMat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const corners = [
        [b.minX + 10, b.minZ + 10], [b.maxX - 10, b.minZ + 10],
        [b.minX + 10, b.maxZ - 10], [b.maxX - 10, b.maxZ - 10]
      ];
      corners.forEach(([px, pz]) => {
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(px, b.topY + 55, pz);
        mapGroup.add(post);
      });
    }
  });

  // Configure per-map physics & visual theme (KZ / Surf / BHOP; ONLY start zone is speed-capped!)
  const isSurf = currentMap.mode === 'surf';
  const isKz = currentMap.mode === 'kz';
  physics.cvars.isSurfMap = isSurf;
  physics.cvars.isKzMap = isKz;
  physics.cvars.startSpeedCap = isSurf ? 330 : 290;
  applyMapTheme(currentMap.theme || 'classic');
  if (settings.touchMode) applyTouchMode();

  scene.add(mapGroup);
  spawnAt(1, true);
  renderMapCards();
  renderLeaderboard([]);
  ghostPlayer.clear();
  mp.connect(currentMap.id, settings.nick, getStageSpawn(1));
  loadGhostForMap(currentMap.id, announce);

  if (announce) {
    addChat(`[系统] 已加载地图 ${currentMap.name}（${currentMap.label} · ${currentMap.tier}）`, 'info');
    showBanner(`${currentMap.name}`, '#f8fafc', 1.5);
  }
}

function updateHudStatic() {
  hudMap.textContent = currentMap.name;
  hudStage.textContent = `Stage ${currentStage}/${currentMap.stages.length}`;
  const rec = records[currentMap.id];
  hudPb.textContent = rec && rec.bestTime ? `PB ${formatTime(rec.bestTime)}` : 'PB --:--.--';
  if (currentMap.mode === 'kz') {
    hudStatusPill.textContent = 'KZ (GOKZ) · 100AA · 6.5A · 5.2F';
  } else {
    const modeLabel = currentMap.mode === 'surf' ? 'SURF' : (settings.autoBhop ? 'AUTO' : 'SCROLL');
    const assistTag = physics.cvars.mobileAssist ? ' · 手机辅助' : '';
    hudStatusPill.textContent = `${modeLabel} · ${settings.airAccel}AA · 无限速${assistTag}`;
  }
}

function renderMapCards() {
  mapGrid.innerHTML = '';
  MAPS.forEach((m, idx) => {
    if (mapFilterMode !== 'all' && m.mode !== mapFilterMode) return;
    const rec = records[m.id];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `map-card ${m.id === currentMap.id ? 'active' : ''}`;
    const tierCls = m.mode === 'surf' ? 'surf' : m.mode === 'kz' ? 'kz' : '';
    card.innerHTML = `
      <div class="map-card-top">
        <span class="map-name">${m.name}</span>
        <span class="map-tier ${tierCls}">${m.tier}</span>
      </div>
      <div class="map-label">${m.label}</div>
      <div class="map-desc">${m.desc}</div>
      <div class="map-meta">
        <span>PB: ${rec && rec.bestTime ? formatTime(rec.bestTime) : '--:--.--'}</span>
        <span>极速: ${rec && rec.bestMaxSpeed ? Math.round(rec.bestMaxSpeed) + ' u/s' : '--'}</span>
      </div>
    `;
    card.addEventListener('click', () => {
      loadMap(idx, true);
      lockPointer();
    });
    mapGrid.appendChild(card);
  });
}

modeTabs.querySelectorAll('.mode-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    mapFilterMode = tab.getAttribute('data-mode') || 'all';
    modeTabs.querySelectorAll('.mode-tab').forEach((t) => t.classList.toggle('active', t === tab));
    renderMapCards();
  });
});

function syncMenuControls() {
  sensSlider.value = String(settings.sens);
  sensNum.textContent = settings.sens.toFixed(1);
  fovSlider.value = String(settings.fov);
  fovNum.textContent = String(settings.fov);
  autoFsToggle.checked = settings.autoFullscreen;
  touchToggle.checked = settings.touchMode;
  mobileAssistToggle.checked = settings.mobileAssist;
  qualitySelect.value = settings.quality;
  autoToggle.checked = settings.autoBhop;
  hidePlayersToggle.checked = settings.hidePlayers;
  ghostToggle.checked = settings.showGhost;
  vmToggle.checked = settings.viewmodel;
  knifeSkinSelect.value = settings.knifeSkin;
  muteToggle.checked = !settings.muted;
  aaSelect.value = String(settings.airAccel);
  nickInput.value = settings.nick;
  updateHudStatic();
}

autoFsToggle.addEventListener('change', () => {
  settings.autoFullscreen = autoFsToggle.checked;
  persistSettings();
});

mobileAssistToggle.addEventListener('change', () => {
  settings.mobileAssist = mobileAssistToggle.checked;
  persistSettings();
  applyTouchMode();
});

qualitySelect.addEventListener('change', () => {
  settings.quality = qualitySelect.value;
  persistSettings();
  applyGraphicsQuality();
});

// PC Fullscreen + Keyboard Lock API (prevents Ctrl+W from closing the browser tab!)
function lockFullscreenKeys() {
  if (navigator.keyboard && typeof navigator.keyboard.lock === 'function') {
    navigator.keyboard.lock([
      'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyT', 'KeyF', 'KeyC',
      'ControlLeft', 'ControlRight', 'ShiftLeft', 'Space'
    ]).catch(() => {});
  }
}

function unlockFullscreenKeys() {
  if (navigator.keyboard && typeof navigator.keyboard.unlock === 'function') {
    try { navigator.keyboard.unlock(); } catch {}
  }
}

function syncFullscreenBtn() {
  const isFs = Boolean(document.fullscreenElement);
  pcFsBtn.textContent = isFs ? '✕ 退出全屏' : '⛶ 全屏模式';
  if (isFs) lockFullscreenKeys();
  else unlockFullscreenKeys();
}

function enterFullscreen() {
  if (!document.documentElement.requestFullscreen || document.fullscreenElement) {
    if (document.fullscreenElement) lockFullscreenKeys();
    return;
  }
  document.documentElement.requestFullscreen().then(lockFullscreenKeys).catch(() => {});
}

function toggleFullscreen() {
  if (!document.documentElement.requestFullscreen) return;
  if (!document.fullscreenElement) {
    enterFullscreen();
  } else {
    unlockFullscreenKeys();
    document.exitFullscreen().catch(() => {});
  }
}

if (!document.documentElement.requestFullscreen) {
  pcFsBtn.style.display = 'none';
} else {
  pcFsBtn.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', syncFullscreenBtn);
  syncFullscreenBtn();
}

// Secondary safety net: warn before accidentally closing tab via Ctrl+W while playing outside fullscreen
window.addEventListener('beforeunload', (e) => {
  if (pointerLocked) {
    e.preventDefault();
    e.returnValue = '';
  }
});

hidePlayersToggle.addEventListener('change', () => {
  settings.hidePlayers = hidePlayersToggle.checked;
  mp.setHidden(settings.hidePlayers);
  persistSettings();
});

ghostToggle.addEventListener('change', () => {
  settings.showGhost = ghostToggle.checked;
  ghostPlayer.setEnabled(settings.showGhost);
  persistSettings();
});

function saveNickFromInput() {
  const cleaned = nickInput.value.replace(/[\r\n\t<>]/g, '').trim().slice(0, 16);
  if (!cleaned) return;
  settings.nick = cleaned;
  nickInput.value = cleaned;
  persistSettings();
  mp.sendNick(cleaned);
  addChat(`[系统] 昵称已设为 ${cleaned}。`, 'sys');
}
nickSaveBtn.addEventListener('click', saveNickFromInput);
nickInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    saveNickFromInput();
  }
});

touchToggle.addEventListener('change', () => {
  settings.touchMode = touchToggle.checked;
  persistSettings();
  applyTouchMode();
});

sensSlider.addEventListener('input', () => {
  settings.sens = parseFloat(sensSlider.value);
  sensNum.textContent = settings.sens.toFixed(1);
  persistSettings();
});

fovSlider.addEventListener('input', () => {
  settings.fov = parseInt(fovSlider.value, 10);
  fovNum.textContent = String(settings.fov);
  camera.fov = settings.fov;
  camera.updateProjectionMatrix();
  persistSettings();
});

autoToggle.addEventListener('change', () => {
  settings.autoBhop = autoToggle.checked;
  physics.cvars.autoBhop = settings.autoBhop;
  persistSettings();
  updateHudStatic();
});

vmToggle.addEventListener('change', () => {
  settings.viewmodel = vmToggle.checked;
  viewmodel.group.visible = settings.viewmodel;
  persistSettings();
});

knifeSkinSelect.addEventListener('change', () => {
  settings.knifeSkin = knifeSkinSelect.value;
  viewmodel.setSkin(settings.knifeSkin);
  sfx.butterflyClick(1.1);
  persistSettings();
});

muteToggle.addEventListener('change', () => {
  settings.muted = !muteToggle.checked;
  sfx.setMuted(settings.muted);
  persistSettings();
});

aaSelect.addEventListener('change', () => {
  settings.airAccel = parseInt(aaSelect.value, 10);
  physics.cvars.airAccel = settings.airAccel;
  persistSettings();
  updateHudStatic();
});

// Enter play mode (PC: optional Auto-Fullscreen + Keyboard Lock against Ctrl+W + PointerLock)
function lockPointer() {
  if (chatOpen) closeChat();
  menuOverlay.classList.add('hidden');
  if (settings.touchMode) return;
  if (settings.autoFullscreen && !document.fullscreenElement) {
    enterFullscreen();
  } else if (document.fullscreenElement) {
    lockFullscreenKeys();
  }
  const el = renderer.domElement;
  if (!el.requestPointerLock) return;
  try {
    const res = el.requestPointerLock({ unadjustedMovement: true });
    if (res && typeof res.catch === 'function') {
      res.catch(() => {
        try {
          const fallback = el.requestPointerLock();
          if (fallback && typeof fallback.catch === 'function') fallback.catch(() => {});
        } catch {
          // Ignore pointer lock rejection in embedded frames
        }
      });
    }
  } catch {
    try {
      const fallback = el.requestPointerLock();
      if (fallback && typeof fallback.catch === 'function') fallback.catch(() => {});
    } catch {
      // Ignore pointer lock rejection
    }
  }
}

function openMenu() {
  if (chatOpen) closeChat();
  keysDown.clear();
  clearTouchDpad();
  touchJumpHeld = false;
  tJumpBtn.classList.remove('active');
  if (document.pointerLockElement) document.exitPointerLock();
  menuOverlay.classList.remove('hidden');
}

document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === renderer.domElement;
  if (!pointerLocked && !chatOpen && !settings.touchMode) {
    menuOverlay.classList.remove('hidden');
    keysDown.clear();
  } else if (pointerLocked) {
    pointerLockWarmup = 2;
    pendingYawDelta = 0;
    menuOverlay.classList.add('hidden');
  }
});

window.addEventListener('blur', () => {
  keysDown.clear();
  clearTouchDpad();
  touchJumpHeld = false;
  tJumpBtn.classList.remove('active');
});

resumeBtn.addEventListener('click', lockPointer);
restartBtn.addEventListener('click', () => {
  spawnAt(1, true);
  sfx.startRun();
  lockPointer();
});

renderer.domElement.addEventListener('click', () => {
  if (!pointerLocked && !chatOpen && menuOverlay.classList.contains('hidden')) {
    lockPointer();
  }
});

// Chat / command box
function openChat() {
  chatOpen = true;
  keysDown.clear();
  touchJoyForward = 0;
  touchJoySide = 0;
  touchJumpHeld = false;
  tJumpBtn.classList.remove('active');
  if (document.pointerLockElement) document.exitPointerLock();
  menuOverlay.classList.add('hidden');
  chatWrap.classList.add('chat-active');
  chatForm.classList.add('open');
  chatInput.focus();
}

function closeChat() {
  chatOpen = false;
  chatWrap.classList.remove('chat-active');
  chatForm.classList.remove('open');
  chatInput.value = '';
  chatInput.blur();
}

function handleCommand(raw) {
  const text = raw.trim();
  if (!text) return;

  if (!text.startsWith('/')) {
    if (mp.connected) {
      mp.sendChat(text);
    } else {
      addPlayerChat(settings.nick, '#38bdf8', text, false);
    }
    return;
  }

  const parts = text.slice(1).split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg = parts[1];

  if (cmd === 'r' || cmd === 'restart') {
    spawnAt(1, true);
    sfx.startRun();
    addChat('[系统] 已回到起点，计时器重置。', 'sys');
  } else if (cmd === 'cp' || cmd === 's') {
    savePracticeCP();
  } else if (cmd === 'tp' || cmd === 't') {
    loadPracticeCP();
  } else if (cmd === 'prev') {
    prevKzCP();
  } else if (cmd === 'map') {
    const idx = parseInt(arg, 10) - 1;
    if (idx >= 0 && idx < MAPS.length) {
      loadMap(idx, true);
    } else {
      const list = MAPS.map((m, i) => `/map ${i + 1} (${m.name})`).join(', ');
      addChat(`[系统] 可用地图：${list}`, 'sys');
    }
  } else if (cmd === 'auto') {
    settings.autoBhop = !settings.autoBhop;
    physics.cvars.autoBhop = settings.autoBhop;
    persistSettings();
    syncMenuControls();
    addChat(`[系统] Auto-BHOP 已${settings.autoBhop ? '开启' : '关闭'}。`, 'sys');
  } else if (cmd === 'aa') {
    const v = parseInt(arg, 10);
    if (v >= 10 && v <= 2000) {
      settings.airAccel = v;
      physics.cvars.airAccel = v;
      persistSettings();
      syncMenuControls();
      addChat(`[系统] sv_airaccelerate 已设为 ${v}。`, 'sys');
    } else {
      addChat('[系统] 用法：/aa 100 | /aa 150 | /aa 1000', 'sys');
    }
  } else if (cmd === 'fov') {
    const v = parseInt(arg, 10);
    if (v >= 75 && v <= 125) {
      settings.fov = v;
      camera.fov = v;
      camera.updateProjectionMatrix();
      persistSettings();
      syncMenuControls();
      addChat(`[系统] 视角 FOV 已设为 ${v}。`, 'sys');
    } else {
      addChat('[系统] 用法：/fov 90~120', 'sys');
    }
  } else if (cmd === 'sens') {
    const v = parseFloat(arg);
    if (v >= 0.2 && v <= 10) {
      settings.sens = v;
      persistSettings();
      syncMenuControls();
      addChat(`[系统] 鼠标灵敏度已设为 ${v.toFixed(1)}。`, 'sys');
    } else {
      addChat('[系统] 用法：/sens 0.5~8.0', 'sys');
    }
  } else if (cmd === 'nick' && arg) {
    settings.nick = parts.slice(1).join(' ').replace(/[\r\n\t<>]/g, '').trim().slice(0, 16) || settings.nick;
    persistSettings();
    syncMenuControls();
    mp.sendNick(settings.nick);
    addChat(`[系统] 昵称已修改为 ${settings.nick}。`, 'sys');
  } else if (cmd === 'hide') {
    settings.hidePlayers = !settings.hidePlayers;
    mp.setHidden(settings.hidePlayers);
    persistSettings();
    syncMenuControls();
    addChat(`[系统] 其他玩家已${settings.hidePlayers ? '隐藏' : '显示'}。`, 'sys');
  } else if (cmd === 'ghost') {
    settings.showGhost = !settings.showGhost;
    ghostPlayer.setEnabled(settings.showGhost);
    persistSettings();
    syncMenuControls();
    addChat(`[幽灵] 全服第一回放已${settings.showGhost ? '开启' : '关闭'}。`, 'sys');
  } else if (cmd === 'vm') {
    settings.viewmodel = !settings.viewmodel;
    viewmodel.group.visible = settings.viewmodel;
    persistSettings();
    syncMenuControls();
    addChat(`[系统] 蝴蝶刀已${settings.viewmodel ? '显示' : '隐藏'}。`, 'sys');
  } else if (cmd === 'knife') {
    const keys = Object.keys(KNIFE_SKINS);
    const nextKey = arg && KNIFE_SKINS[arg.toLowerCase()]
      ? arg.toLowerCase()
      : keys[(keys.indexOf(settings.knifeSkin) + 1) % keys.length];
    settings.knifeSkin = nextKey;
    viewmodel.setSkin(nextKey);
    sfx.butterflyClick(1.12);
    persistSettings();
    syncMenuControls();
    addChat(`[涂装] 蝴蝶刀已切换为 ${KNIFE_SKINS[nextKey].name}。`, 'info');
  } else if (cmd === 'help') {
    addChat('[指令] /r 重开 · /cp 存点 · /tp 读点 · /map 1|2|3 切图 · /knife 换刀皮 · /ghost 幽灵回放 · /hide 隐藏他人 · /nick 改名', 'info');
  } else {
    addChat(`[系统] 未知指令 /${cmd}，输入 /help 查看帮助。`, 'warn');
  }
}

function savePracticeCP() {
  if (!physics.grounded) {
    addChat('[存点] 需落地后才能存点。', 'warn');
    return;
  }
  if (currentMap.mode === 'kz') {
    kzCheckpoints.push({ x: physics.x, y: physics.y + 1, z: physics.z, yaw: physics.yaw, stage: currentStage });
    if (kzCheckpoints.length > 30) kzCheckpoints.shift();
    kzCpCount++;
    sfx.stage();
    showBanner(`KZ 存点 #${kzCpCount}`, '#34d399', 0.85);
    return;
  }
  practiceCP = { x: physics.x, y: physics.y + 1, z: physics.z, yaw: physics.yaw };
  runState = 'practice';
  ghostRecorder.clear();
  sfx.stage();
  addChat('[练习] 已保存自定义存点（练习模式不计入正式 PB，按 R 重开）。', 'sys');
}

function loadPracticeCP() {
  if (currentMap.mode === 'kz') {
    const top = kzCheckpoints[kzCheckpoints.length - 1];
    if (top) {
      physics.resetState(top.x, top.y, top.z, top.yaw);
      kzTpCount++;
      sfx.teleport();
      showBanner(`读点 (TP #${kzTpCount})`, '#38bdf8', 0.75);
    } else {
      spawnAt(currentStage, currentStage === 1);
      sfx.teleport();
    }
    return;
  }
  if (practiceCP) {
    physics.resetState(practiceCP.x, practiceCP.y, practiceCP.z, practiceCP.yaw);
    runState = 'practice';
    sfx.teleport();
  } else {
    spawnAt(currentStage, currentStage === 1);
    sfx.teleport();
  }
}

function prevKzCP() {
  if (currentMap.mode !== 'kz' || kzCheckpoints.length < 2) {
    addChat('[存点] 没有更早的存点可回退。', 'warn');
    return;
  }
  kzCheckpoints.pop();
  const prev = kzCheckpoints[kzCheckpoints.length - 1];
  physics.resetState(prev.x, prev.y, prev.z, prev.yaw);
  kzTpCount++;
  sfx.teleport();
  showBanner(`回退至上一个存点 (TP #${kzTpCount})`, '#fbbf24', 0.9);
}

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  handleCommand(chatInput.value);
  closeChat();
  lockPointer();
});

chatCancelBtn.addEventListener('click', () => {
  closeChat();
  lockPointer();
});

// ==================== MOBILE MULTI-TOUCH CONTROLS ====================
// Dedicated WASD D-pad with seamless thumb-slide switching (pure A/D strafing, zero W bleed!)
const dpadPointers = new Map(); // pointerId -> 'w' | 'a' | 's' | 'd'

function recomputeTouchDpad() {
  let w = false, a = false, s = false, d = false;
  for (const dir of dpadPointers.values()) {
    if (dir === 'w') w = true;
    else if (dir === 'a') a = true;
    else if (dir === 's') s = true;
    else if (dir === 'd') d = true;
  }
  touchJoyForward = (w ? 1 : 0) - (s ? 1 : 0);
  touchJoySide = (d ? 1 : 0) - (a ? 1 : 0);
  dpadEls.w.classList.toggle('active', w);
  dpadEls.a.classList.toggle('active', a);
  dpadEls.s.classList.toggle('active', s);
  dpadEls.d.classList.toggle('active', d);
}

function clearTouchDpad() {
  dpadPointers.clear();
  recomputeTouchDpad();
}

function resolveDpadDir(clientX, clientY) {
  const rect = touchDpad.getBoundingClientRect();
  const relX = clientX - rect.left;
  const relY = clientY - rect.top;
  const w = rect.width;
  const h = rect.height;
  // Top band = W (only center strip so sliding A/D never leaks W)
  if (relY < h * 0.30 && relX > w * 0.22 && relX < w * 0.78) return 'w';
  // Bottom band = S
  if (relY > h * 0.74 && relX > w * 0.22 && relX < w * 0.78) return 's';
  // Wide middle band = pure A (left half) or pure D (right half) — zero dead gap!
  return relX < w * 0.5 ? 'a' : 'd';
}

touchDpad.addEventListener('pointerdown', (e) => {
  if (!settings.touchMode || !isPlaying()) return;
  e.preventDefault();
  e.stopPropagation();
  touchDpad.setPointerCapture(e.pointerId);
  dpadPointers.set(e.pointerId, resolveDpadDir(e.clientX, e.clientY));
  recomputeTouchDpad();
});

touchDpad.addEventListener('pointermove', (e) => {
  if (!dpadPointers.has(e.pointerId)) return;
  e.preventDefault();
  dpadPointers.set(e.pointerId, resolveDpadDir(e.clientX, e.clientY));
  recomputeTouchDpad();
});

function releaseDpad(e) {
  if (!dpadPointers.has(e.pointerId)) return;
  dpadPointers.delete(e.pointerId);
  recomputeTouchDpad();
}
touchDpad.addEventListener('pointerup', releaseDpad);
touchDpad.addEventListener('pointercancel', releaseDpad);

// Right-half smooth touch look pad
let lookPointerId = null;
let lookLastX = 0;
let lookLastY = 0;

function applyTouchLookDelta(dx, dy) {
  const factor = 0.0024 * settings.sens;
  const dyaw = -dx * factor;
  const dpitch = -dy * factor;
  physics.yaw += dyaw;
  physics.pitch = Math.max(-Math.PI * 0.485, Math.min(Math.PI * 0.485, physics.pitch + dpitch));
  pendingYawDelta += dyaw;
}

touchLookZone.addEventListener('pointerdown', (e) => {
  if (!settings.touchMode || !isPlaying() || lookPointerId !== null) return;
  e.preventDefault();
  lookPointerId = e.pointerId;
  lookLastX = e.clientX;
  lookLastY = e.clientY;
  touchLookZone.setPointerCapture(e.pointerId);
});

touchLookZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== lookPointerId) return;
  e.preventDefault();
  const dx = e.clientX - lookLastX;
  const dy = e.clientY - lookLastY;
  lookLastX = e.clientX;
  lookLastY = e.clientY;
  applyTouchLookDelta(dx, dy);
});

function releaseLook(e) {
  if (e.pointerId !== lookPointerId) return;
  lookPointerId = null;
}
touchLookZone.addEventListener('pointerup', releaseLook);
touchLookZone.addEventListener('pointercancel', releaseLook);

// JUMP button with simultaneous drag-to-look (hold JUMP + swipe thumb to air-strafe!)
let jumpPointerId = null;
let jumpLastX = 0;
let jumpLastY = 0;

tJumpBtn.addEventListener('pointerdown', (e) => {
  if (!settings.touchMode || !isPlaying()) return;
  e.preventDefault();
  e.stopPropagation();
  jumpPointerId = e.pointerId;
  jumpLastX = e.clientX;
  jumpLastY = e.clientY;
  tJumpBtn.setPointerCapture(e.pointerId);
  touchJumpHeld = true;
  jumpPressedQueued = true;
  tJumpBtn.classList.add('active');
});

tJumpBtn.addEventListener('pointermove', (e) => {
  if (e.pointerId !== jumpPointerId) return;
  e.preventDefault();
  const dx = e.clientX - jumpLastX;
  const dy = e.clientY - jumpLastY;
  jumpLastX = e.clientX;
  jumpLastY = e.clientY;
  applyTouchLookDelta(dx, dy);
});

function releaseJump(e) {
  if (e.pointerId !== jumpPointerId) return;
  jumpPointerId = null;
  touchJumpHeld = false;
  tJumpBtn.classList.remove('active');
}
tJumpBtn.addEventListener('pointerup', releaseJump);
tJumpBtn.addEventListener('pointercancel', releaseJump);

// Hop-Lock toggle (hands-free auto-bhop so right thumb focuses 100% on air-strafing)
tHopLockBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  touchHopLock = !touchHopLock;
  tHopLockBtn.classList.toggle('active', touchHopLock);
  tHopLockBtn.textContent = touchHopLock ? '连跳锁: 开' : '连跳锁: 关';
  if (touchHopLock) jumpPressedQueued = true;
});

tCrouchBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  touchCrouch = !touchCrouch;
  tCrouchBtn.classList.toggle('active', touchCrouch);
});

tInspectBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const variant = viewmodel.triggerInspect();
  sfx.butterflyTrick(variant);
});

tMenuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  openMenu();
});

tChatBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  openChat();
});

tRestartBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  spawnAt(1, true);
  sfx.startRun();
  showBanner('重新计时', '#34d399', 0.9);
});

tCpBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  savePracticeCP();
});

tTpBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  loadPracticeCP();
});

if (!document.documentElement.requestFullscreen) {
  tFsBtn.style.display = 'none';
} else {
  tFsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });
}

// Mouse & Keyboard events
// Filter out Windows Chromium PointerLock cursor-warp spikes (e.g. sudden +/-400px single-frame jumps)
const MAX_MOUSE_DELTA = 220;
let lastMouseX = 0;
let lastMouseY = 0;

document.addEventListener('mousemove', (e) => {
  if (!pointerLocked) return;
  if (pointerLockWarmup > 0) {
    pointerLockWarmup--;
    lastMouseX = 0;
    lastMouseY = 0;
    return;
  }
  const mx = e.movementX || 0;
  const my = e.movementY || 0;

  // Drop bogus OS cursor-recenter spikes (sudden huge jump disconnected from previous motion)
  if (Math.abs(mx) > MAX_MOUSE_DELTA && Math.abs(lastMouseX) < 60) return;
  if (Math.abs(my) > MAX_MOUSE_DELTA && Math.abs(lastMouseY) < 60) return;

  const clampedX = Math.max(-MAX_MOUSE_DELTA, Math.min(MAX_MOUSE_DELTA, mx));
  const clampedY = Math.max(-MAX_MOUSE_DELTA, Math.min(MAX_MOUSE_DELTA, my));
  lastMouseX = clampedX;
  lastMouseY = clampedY;

  const factor = 0.00072 * settings.sens;
  const dyaw = -clampedX * factor;
  const dpitch = -clampedY * factor;
  physics.yaw += dyaw;
  physics.pitch = Math.max(-Math.PI * 0.485, Math.min(Math.PI * 0.485, physics.pitch + dpitch));
  pendingYawDelta += dyaw;
});

window.addEventListener('wheel', (e) => {
  if (e.ctrlKey) {
    // Prevent accidental browser zoom if Ctrl + wheel happens
    e.preventDefault();
  }
  if (!pointerLocked) return;
  if (e.deltaY !== 0) {
    jumpPressedQueued = true;
  }
}, { passive: false });

document.addEventListener('keydown', (e) => {
  if (chatOpen) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeChat();
      lockPointer();
    }
    return;
  }

  const code = e.code;
  if (e.repeat) return;

  // Open chat with T or Enter when playing
  if ((code === 'KeyT' || code === 'Enter') && pointerLocked) {
    e.preventDefault();
    openChat();
    return;
  }

  if (!pointerLocked) return;

  // Prevent browser shortcuts & Chinese IME candidate popups while playing
  if (
    code === 'Space' || code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD' ||
    code === 'KeyC' || code === 'ShiftLeft' || code === 'ShiftRight' || code === 'Tab' ||
    code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight'
  ) {
    e.preventDefault();
  }

  if (code === 'Space') {
    if (!keysDown.has('Space')) jumpPressedQueued = true;
  }

  if (code === 'KeyR') {
    e.preventDefault();
    spawnAt(1, true);
    sfx.startRun();
    showBanner('重新计时', '#34d399', 0.9);
    return;
  }
  if (code === 'Digit1') {
    savePracticeCP();
    return;
  }
  if (code === 'Digit2') {
    loadPracticeCP();
    return;
  }
  if (code === 'Digit3') {
    prevKzCP();
    return;
  }
  if (code === 'KeyF') {
    const variant = viewmodel.triggerInspect();
    sfx.butterflyTrick(variant);
    return;
  }
  if (code === 'KeyG') {
    settings.showGhost = !settings.showGhost;
    ghostPlayer.setEnabled(settings.showGhost);
    persistSettings();
    syncMenuControls();
    showBanner(settings.showGhost ? '已开启 WR 幽灵回放' : '已关闭 WR 幽灵回放', '#fbbf24', 0.9);
    return;
  }
  if (code === 'KeyH') {
    settings.hidePlayers = !settings.hidePlayers;
    mp.setHidden(settings.hidePlayers);
    persistSettings();
    syncMenuControls();
    showBanner(settings.hidePlayers ? '已隐藏其他玩家' : '已显示其他玩家', '#cbd5e1', 0.9);
    return;
  }
  if (code === 'KeyV') {
    settings.viewmodel = !settings.viewmodel;
    viewmodel.group.visible = settings.viewmodel;
    persistSettings();
    syncMenuControls();
    return;
  }
  if (code === 'KeyM') {
    settings.muted = !settings.muted;
    sfx.setMuted(settings.muted);
    persistSettings();
    syncMenuControls();
    return;
  }

  keysDown.add(code);
});

document.addEventListener('keyup', (e) => {
  keysDown.delete(e.code);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Zone checks & game callbacks
const physicsCallbacks = {
  onJump(spd) {
    sfx.jump(spd);
    const gain = physics.lastJumpGain;
    speedDelta.textContent = gain >= 0 ? `+${gain}` : `${gain}`;
    speedDelta.style.color = gain >= 0 ? '#34d399' : '#fb7185';
  },
  onLand(impact) {
    sfx.land(impact);
    if (impact > 220) {
      spawnWorldBurst(physics.x, physics.y, physics.z, 0xe2e8f0, 8, 120);
    }
  },
  onLongjump(lj) {
    const col = lj.dist >= 245 ? '#fbbf24' : lj.dist >= 230 ? '#34d399' : '#38bdf8';
    const txt = `LJ ${lj.dist.toFixed(1)} u · Pre ${lj.pre} · Max ${lj.max} · ${lj.strafes}S · ${lj.sync}%`;
    showBanner(txt, col, 1.5);
    if (lj.dist >= 225) {
      addChat(`[长跳] ${txt}`, lj.dist >= 245 ? 'pb' : 'info');
    }
  },
  onStep() {
    sfx.step();
  },
  onBoost() {
    sfx.boost();
    spawnWorldBurst(physics.x, physics.y, physics.z, 0x38bdf8, 22, 260);
    showBanner('BOOST!', '#38bdf8', 0.7);
  },
  onBhopFail(block) {
    const mesh = blockMeshes.get(block);
    if (mesh) {
      mesh.material = materials.orangeWarn;
      flashPads.push({ mesh, timer: 0.28 });
    }
    sfx.teleport();
    if (practiceCP || (currentMap.mode === 'kz' && kzCheckpoints.length > 0)) {
      loadPracticeCP();
    } else {
      spawnAt(currentStage, currentStage === 1);
    }
    showBanner('停留过久 · 回到存点/本段起点', '#fb7185', 0.9);
  }
};

function checkZones() {
  // Void fall check
  if (physics.y < currentMap.killY) {
    sfx.teleport();
    if (practiceCP || (currentMap.mode === 'kz' && kzCheckpoints.length > 0)) {
      loadPracticeCP();
    } else {
      spawnAt(currentStage, currentStage === 1);
    }
    return;
  }

  // Check if inside Start Zone XZ bounds
  const startBlock = currentMap.blocks.find((b) => b.type === 'start');
  const insideStart = startBlock &&
    physics.x >= startBlock.minX && physics.x <= startBlock.maxX &&
    physics.z >= startBlock.minZ && physics.z <= startBlock.maxZ &&
    physics.y >= startBlock.maxY - 8 && physics.y <= startBlock.maxY + 180;

  if (insideStart) {
    if (runState !== 'start') {
      runState = 'start';
      runTime = 0;
      currentStage = 1;
      practiceCP = null;
      kzCheckpoints = [];
      kzCpCount = 0;
      kzTpCount = 0;
      physics.resetRunMetrics();
      ghostRecorder.clear();
      updateHudStatic();
    }
    inStartZone = true;
    // Classic CS start-zone speed cap to keep runs fair
    const spd = physics.getHorizSpeed();
    if (spd > physics.cvars.startSpeedCap) {
      const s = physics.cvars.startSpeedCap / spd;
      physics.vx *= s;
      physics.vz *= s;
    }
  } else if (inStartZone && runState === 'start') {
    inStartZone = false;
    runState = 'running';
    runTime = 0;
    physics.resetRunMetrics();
    ghostRecorder.start({
      x: physics.x,
      y: physics.y,
      z: physics.z,
      yaw: physics.yaw,
      speed: physics.getHorizSpeed(),
      crouching: physics.crouching
    });
    sfx.startRun();
  }

  // Check grounded special zones (Stage & End). Surf ramps are airborne by
  // design, so their contact block lives on physics.rampBlock instead.
  const gb = physics.groundBlock;
  const triggerBlock = gb || (physics.onRamp ? physics.rampBlock : null);
  if (!triggerBlock) return;

  // SURF checkpoints can live directly on ramp ridges; stage 1 is the start deck.
  if (triggerBlock.stage && triggerBlock.stage > currentStage) {
    currentStage = triggerBlock.stage;
    updateHudStatic();
    sfx.stage();
    showBanner(`STAGE ${currentStage} / ${currentMap.stages.length}`, '#38bdf8', 1.1);
  }

  if ((triggerBlock.type === 'end' || triggerBlock.finish) && runState === 'running') {
    runState = 'finished';
    const prev = records[currentMap.id] || { bestTime: null, bestMaxSpeed: 0, clears: 0 };
    const isPB = !prev.bestTime || runTime < prev.bestTime;
    prev.clears = (prev.clears || 0) + 1;
    if (isPB) prev.bestTime = runTime;
    if (physics.maxSpeed > (prev.bestMaxSpeed || 0)) prev.bestMaxSpeed = physics.maxSpeed;
    records[currentMap.id] = prev;
    persistRecords();
    updateHudStatic();
    renderMapCards();

    sfx.finish(isPB);
    const rawGhostFrames = ghostRecorder.finish({
      x: physics.x,
      y: physics.y,
      z: physics.z,
      yaw: physics.yaw,
      speed: physics.getHorizSpeed(),
      crouching: physics.crouching
    });
    const ghostReplay = compactGhostReplay(rawGhostFrames, GHOST_HZ, runTime);
    const ghostPayload = {
      nick: settings.nick,
      time: runTime,
      maxSpeed: Math.round(physics.maxSpeed),
      jumps: physics.jumps,
      sync: physics.getSyncPercent(),
      hz: ghostReplay.hz,
      frames: ghostReplay.frames
    };
    const ghostFrames = ghostPayload.frames;
    if (isPB && ghostFrames.length >= 12) {
      saveJSON('pb_ghost_' + currentMap.id, ghostPayload);
      if (!ghostPlayer.data || ghostPlayer.data.source === 'PB') {
        ghostPlayer.load(ghostPayload, 'PB');
        wrGhostStatus.textContent = `★ 本地 PB 回放：${formatTime(runTime)}`;
      }
    }
    mp.sendFinish(runTime, physics.maxSpeed, physics.jumps, physics.getSyncPercent());
    if (ghostFrames.length >= 12) {
      const mapIdAtFinish = currentMap.id;
      mp.uploadWrGhost(mapIdAtFinish, ghostPayload).then((res) => {
        if (res && res.saved && currentMap.id === mapIdAtFinish) {
          ghostPlayer.load(ghostPayload, 'WR');
          wrGhostStatus.textContent = `★ WR 回放：${settings.nick} (${formatTime(runTime)})`;
        }
      });
    }
    const timeStr = formatTime(runTime);
    const kzTag = currentMap.mode === 'kz'
      ? (kzTpCount === 0 ? ' [PRO · 0 TP]' : ` [${kzTpCount} TP]`)
      : '';
    const msg = isPB
      ? `新纪录！${timeStr}${kzTag} · 极速 ${Math.round(physics.maxSpeed)} u/s`
      : `通关！${timeStr}${kzTag} · 极速 ${Math.round(physics.maxSpeed)} u/s`;
    showBanner(msg, isPB ? '#fbbf24' : '#34d399', 3.0);
    addChat(
      `[通关] ${settings.nick} 完成 ${currentMap.name}${kzTag}！用时 ${timeStr} | 跳跃 ${physics.jumps} 次 | 同步 ${physics.getSyncPercent()}% | 极速 ${Math.round(physics.maxSpeed)} u/s${isPB ? ' ★ NEW PB' : ''}`,
      isPB ? 'pb' : 'info'
    );
  }
}

function updateLiveHud() {
  const spd = Math.round(physics.getHorizSpeed());
  speedVal.textContent = String(spd);
  speedVal.style.color = speedColor(spd);
  syncVal.textContent = `SYNC ${physics.getSyncPercent()}%`;

  if (runState === 'practice') {
    hudTimer.textContent = 'PRACTICE';
    hudTimer.style.color = '#94a3b8';
  } else {
    hudTimer.textContent = formatTime(runTime);
    hudTimer.style.color = runState === 'finished' ? '#fbbf24' : runState === 'running' ? '#34d399' : '#e2e8f0';
  }
  if (currentMap.mode === 'kz') {
    hudJumps.textContent = kzTpCount === 0 ? `CP ${kzCpCount} · PRO` : `CP ${kzCpCount} · TP ${kzTpCount}`;
  } else {
    hudJumps.textContent = `${physics.jumps} 跳`;
  }

  keyEls.w.classList.toggle('on', keysDown.has('KeyW'));
  keyEls.a.classList.toggle('on', keysDown.has('KeyA'));
  keyEls.s.classList.toggle('on', keysDown.has('KeyS'));
  keyEls.d.classList.toggle('on', keysDown.has('KeyD'));
  keyEls.jump.classList.toggle('on', keysDown.has('Space'));
  keyEls.crouch.classList.toggle('on', keysDown.has('ShiftLeft') || keysDown.has('ShiftRight') || keysDown.has('KeyC'));
}

// Main 128Hz fixed-timestep game loop with render interpolation
let accumulator = 0;
let lastFrame = performance.now();

function tickFrame(now) {
  const frameDt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;

  if (isPlaying()) {
    accumulator += frameDt;
    const maxSteps = 8;
    let steps = 0;

    while (accumulator >= TICK_DT && steps < maxSteps) {
      const kForward = (keysDown.has('KeyW') ? 1 : 0) - (keysDown.has('KeyS') ? 1 : 0);
      const kSide = (keysDown.has('KeyD') ? 1 : 0) - (keysDown.has('KeyA') ? 1 : 0);
      const forward = Math.max(-1, Math.min(1, kForward + touchJoyForward));
      const side = Math.max(-1, Math.min(1, kSide + touchJoySide));
      const jumpHeld = keysDown.has('Space') || touchJumpHeld || touchHopLock;
      const crouch = keysDown.has('ShiftLeft') || keysDown.has('ShiftRight') || keysDown.has('KeyC') || touchCrouch;

      // Distribute accumulated mouse/touch yaw smoothly across ticks in this frame
      const remainingTicks = Math.max(1, Math.floor(accumulator / TICK_DT));
      tickYawDelta = pendingYawDelta / remainingTicks;
      pendingYawDelta -= tickYawDelta;

      physics.step(
        {
          forward,
          side,
          jumpHeld,
          jumpPressed: jumpPressedQueued || (touchHopLock && physics.grounded),
          crouch,
          yawDelta: tickYawDelta
        },
        currentMap.blocks,
        physicsCallbacks
      );
      jumpPressedQueued = false;

      if (runState === 'running') {
        runTime += TICK_DT;
        ghostRecorder.sample(TICK_DT, {
          x: physics.x,
          y: physics.y,
          z: physics.z,
          yaw: physics.yaw,
          speed: physics.getHorizSpeed(),
          crouching: physics.crouching
        });
      }
      checkZones();

      accumulator -= TICK_DT;
      steps++;
    }
    pendingYawDelta = 0;
  } else {
    accumulator = 0;
    pendingYawDelta = 0;
    jumpPressedQueued = false;
  }

  // Update visual timers (beacon bob, warn flash, center banner)
  const tSec = now * 0.001;
  zoneBeacons.forEach((b, i) => {
    b.position.y = b.userData.baseY + Math.sin(tSec * 2.5 + i) * 0.06;
  });

  for (let i = flashPads.length - 1; i >= 0; i--) {
    flashPads[i].timer -= frameDt;
    if (flashPads[i].timer <= 0) {
      flashPads[i].mesh.material = materials.orange;
      flashPads.splice(i, 1);
    }
  }

  if (bannerTimer > 0) {
    bannerTimer -= frameDt;
    if (bannerTimer <= 0) bannerEl.classList.remove('show');
  }

  // Smooth camera interpolation between previous & current physics tick
  const alpha = isPlaying() ? Math.min(1, accumulator / TICK_DT) : 1;
  const rx = physics.prevX + (physics.x - physics.prevX) * alpha;
  const ry = physics.prevY + (physics.y - physics.prevY) * alpha;
  const rz = physics.prevZ + (physics.z - physics.prevZ) * alpha;

  camera.position.set(rx, ry + physics.eyeOffset, rz);
  // Keep the sky dome centered on the camera so the 65,000u route never leaves it.
  if (skyDomeMesh) skyDomeMesh.position.copy(camera.position);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = physics.yaw;
  camera.rotation.x = physics.pitch;

  // Dynamic speed FOV kick + high-speed edge vignette + quantized 4K sun shadow tracking
  const curSpd = physics.getHorizSpeed();
  const isHighOrUltra = settings.quality === 'ultra' || settings.quality === 'high';
  const speedRatio = isHighOrUltra ? Math.max(0, Math.min(1, (curSpd - 420) / 600)) : 0;

  if (isHighOrUltra) {
    const targetFov = settings.fov + speedRatio * 9;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, frameDt * 8);
      camera.updateProjectionMatrix();
    }
    speedVignette.style.opacity = (speedRatio * 0.62).toFixed(3);

    const qx = Math.round(rx / 16) * 16;
    const qy = Math.round(ry / 16) * 16;
    const qz = Math.round(rz / 16) * 16;
    sunLight.position.set(qx + 1100, qy + 2100, qz + 850);
    sunLight.target.position.set(qx, qy, qz);
    sunLight.target.updateMatrixWorld();
  } else if (Math.abs(camera.fov - settings.fov) > 0.05) {
    camera.fov = settings.fov;
    camera.updateProjectionMatrix();
  }

  atmosphere.update(frameDt, rx, ry, rz);
  updateWorldParticles(frameDt);

  // Update CS knife viewmodel
  const sideInput = Math.max(-1, Math.min(1, (keysDown.has('KeyD') ? 1 : 0) - (keysDown.has('KeyA') ? 1 : 0) + touchJoySide));
  viewmodel.update(frameDt, {
    grounded: physics.grounded,
    horizSpeed: curSpd,
    vy: physics.vy,
    yawDelta: tickYawDelta,
    sideMove: sideInput
  });

  // Update WR Ghost playback
  ghostPlayer.update(frameDt);

  // Update multiplayer sync & smooth remote player interpolation
  mp.update(frameDt, {
    x: physics.x,
    y: physics.y,
    z: physics.z,
    yaw: physics.yaw,
    speed: physics.getHorizSpeed(),
    crouching: physics.crouching,
    stage: currentStage
  });

  updateLiveHud();
  postFX.render(scene, camera, speedRatio);
  requestAnimationFrame(tickFrame);
}

// Init
applyGraphicsQuality();
applyTouchMode();
syncMenuControls();
loadMap(settings.mapIndex || 0, false);
addChat('[系统] 欢迎来到 nmsl.kz.ci CS 经典 BHOP（已支持多人同图偶遇与实时聊天）。', 'info');
addChat('[提示] 按 T 发言或输入指令（/help），按 H 显隐他人，按 R 重开，按 F 检视小刀。', 'sys');
requestAnimationFrame(tickFrame);
