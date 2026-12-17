import * as THREE from '../vendor/three.module.min.js';

// Same-origin Worker Route on nmsl.kz.ci/mp/* (works directly in mainland China without VPN!)
export const MP_BASE_URL = (typeof location !== 'undefined' && location.hostname === 'nmsl.kz.ci')
  ? `wss://${location.host}/mp`
  : 'wss://nmsl.kz.ci/mp';

function makeLabelTexture(lines, opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = opts.width || 384;
  canvas.height = opts.height || 96;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (opts.bubble) {
    ctx.fillStyle = 'rgba(12, 16, 22, 0.88)';
    ctx.strokeStyle = opts.borderColor || 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(10, 8, canvas.width - 20, canvas.height - 22, 18);
    ctx.fill();
    ctx.stroke();

    // Little pointer triangle
    ctx.fillStyle = 'rgba(12, 16, 22, 0.88)';
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 12, canvas.height - 15);
    ctx.lineTo(canvas.width / 2 + 12, canvas.height - 15);
    ctx.lineTo(canvas.width / 2, canvas.height - 2);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(10, 14, 20, 0.68)';
    ctx.beginPath();
    ctx.roundRect(16, 12, canvas.width - 32, canvas.height - 24, 14);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (lines.length === 1) {
    ctx.font = opts.font || 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = opts.color || '#ffffff';
    ctx.fillText(lines[0], canvas.width / 2, opts.bubble ? canvas.height / 2 - 4 : canvas.height / 2, canvas.width - 48);
  } else {
    ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = opts.color || '#ffffff';
    ctx.fillText(lines[0], canvas.width / 2, 34, canvas.width - 48);
    ctx.font = 'bold 20px ui-monospace, Consolas, monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(lines[1], canvas.width / 2, 64, canvas.width - 48);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createRemoteAvatar(info) {
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(info.color || '#38bdf8'),
    roughness: 0.55,
    metalness: 0.1,
    transparent: true,
    opacity: 0.72
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.5,
    transparent: true,
    opacity: 0.8
  });
  const visorMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  const body = new THREE.Mesh(new THREE.BoxGeometry(26, 46, 20), bodyMat);
  body.position.y = 23;
  root.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(18, 18, 18), headMat);
  head.position.y = 58;
  root.add(head);

  // Visor faces -Z (same forward convention as Three.js camera when yaw = 0)
  const visor = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 3), visorMat);
  visor.position.set(0, 59, -8.5);
  root.add(visor);

  // Nametag sprite
  const tagTex = makeLabelTexture([info.nick || 'BHopper', '0 u/s'], { color: info.color || '#ffffff' });
  const tagMat = new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthTest: false });
  const tagSprite = new THREE.Sprite(tagMat);
  tagSprite.position.set(0, 86, 0);
  tagSprite.scale.set(66, 16.5, 1);
  tagSprite.renderOrder = 20;
  root.add(tagSprite);

  // Overhead chat bubble sprite (hidden by default)
  const bubbleMat = new THREE.SpriteMaterial({ transparent: true, depthTest: false, opacity: 0 });
  const bubbleSprite = new THREE.Sprite(bubbleMat);
  bubbleSprite.position.set(0, 112, 0);
  bubbleSprite.scale.set(112, 26, 1);
  bubbleSprite.visible = false;
  bubbleSprite.renderOrder = 21;
  root.add(bubbleSprite);

  return {
    id: info.id,
    nick: info.nick || 'BHopper',
    color: info.color || '#38bdf8',
    root,
    body,
    head,
    visor,
    tagSprite,
    bubbleSprite,
    bubbleTimer: 0,
    lastTagSpeed: -1,
    x: info.x || 0,
    y: info.y || 2,
    z: info.z || 60,
    yaw: info.yaw || 0,
    tx: info.x || 0,
    ty: info.y || 2,
    tz: info.z || 60,
    tyaw: info.yaw || 0,
    speed: info.speed || 0,
    crouching: Boolean(info.crouching)
  };
}

function disposeAvatar(av) {
  av.root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (obj.material.map) obj.material.map.dispose();
      obj.material.dispose();
    }
  });
}

function shortestAngleDiff(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class MultiplayerClient {
  constructor(scene, callbacks = {}) {
    this.scene = scene;
    this.cb = callbacks;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.ws = null;
    this.connected = false;
    this.myId = null;
    this.mapId = null;
    this.nick = 'Player';
    this.online = 1;
    this.pingMs = null;
    this.hidden = false;

    this.avatars = new Map(); // id -> avatar
    this.reconnectTimer = null;
    this.reconnectDelay = 2000;
    this.mapUnsupported = false;
    this.sendAccum = 0;
    this.pingAccum = 0;
  }

  setHidden(hide) {
    this.hidden = Boolean(hide);
    this.group.visible = !this.hidden;
  }

  clearAvatars() {
    for (const av of this.avatars.values()) {
      this.group.remove(av.root);
      disposeAvatar(av);
    }
    this.avatars.clear();
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      const old = this.ws;
      this.ws = null;
      old.onclose = null;
      old.onerror = null;
      old.onmessage = null;
      try { old.close(); } catch {}
    }
    this.connected = false;
    this.myId = null;
    this.pingMs = null;
    this.mapUnsupported = false;
    this.clearAvatars();
  }

  connect(mapId, nick, spawn = null) {
    this.mapId = mapId;
    this.nick = nick || 'Player';
    this.spawn = spawn || null;
    this.disconnect();
    this.mapUnsupported = false;

    if (!MP_BASE_URL) {
      this.online = 1;
      if (this.cb.onStatus) this.cb.onStatus({ connected: false, online: 1, pingMs: null, unconfigured: true });
      return;
    }

    const qs = new URLSearchParams({ map: mapId, nick: this.nick });
    if (spawn && Number.isFinite(spawn.x) && Number.isFinite(spawn.y) && Number.isFinite(spawn.z)) {
      qs.set('sx', String(Math.round(spawn.x * 10) / 10));
      qs.set('sy', String(Math.round(spawn.y * 10) / 10));
      qs.set('sz', String(Math.round(spawn.z * 10) / 10));
      if (Number.isFinite(spawn.yaw)) qs.set('syaw', String(Math.round(spawn.yaw * 1000) / 1000));
    }
    const wsUrl = `${MP_BASE_URL}/ws?${qs.toString()}`;
    let ws;
    try {
      ws = new WebSocket(wsUrl);
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.connected = true;
      this.reconnectDelay = 2000;
      this.send({ type: 'ping', t: Date.now() });
      if (this.cb.onStatus) this.cb.onStatus({ connected: true, online: this.online, pingMs: this.pingMs });
    };

    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      this.handleMessage(msg);
    };

    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.connected = false;
      this.ws = null;
      this.clearAvatars();
      this.online = 1;
      if (this.cb.onStatus) this.cb.onStatus({ connected: false, online: 1, pingMs: null });

      // A pre-upgrade 400 ("Unknown map") has no WebSocket close status, so probe
      // /info to distinguish an outdated Worker from a normal network drop.
      const failedMapId = this.mapId;
      this.probeMapSupport(failedMapId).then((supported) => {
        if (this.mapId !== failedMapId || this.ws || this.mapUnsupported) return;
        if (supported === false) {
          this.mapUnsupported = true;
          if (this.cb.onStatus) {
            this.cb.onStatus({ connected: false, online: 1, pingMs: null, mapUnsupported: true });
          }
          if (this.cb.onWarn) {
            this.cb.onWarn('当前联机服务未更新这张地图（Unknown map），已切换为单机模式。');
          }
          return;
        }
        this.scheduleReconnect();
      });
    };

    ws.onerror = () => {
      // onclose will handle cleanup and reconnect
    };
  }

  async probeMapSupport(mapId) {
    const base = this.getHttpBase();
    if (!base || !mapId) return null;
    try {
      const res = await fetch(`${base}/info?map=${encodeURIComponent(mapId)}`, { cache: 'no-store' });
      if (res.status === 400) {
        const text = await res.text().catch(() => '');
        if (/unknown map/i.test(text)) return false;
      }
    } catch {}
    return null;
  }

  scheduleReconnect() {
    if (!MP_BASE_URL || this.reconnectTimer) return;
    const delay = this.reconnectDelay;
    this.reconnectDelay = Math.min(12000, Math.floor(this.reconnectDelay * 1.6));
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.mapId) this.connect(this.mapId, this.nick, this.spawn);
    }, delay);
  }

  send(obj) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify(obj));
      return true;
    } catch {
      return false;
    }
  }

  sendChat(text) {
    return this.send({ type: 'chat', text });
  }

  sendNick(nick) {
    this.nick = nick;
    return this.send({ type: 'nick', nick });
  }

  sendFinish(time, maxSpeed, jumps, sync) {
    return this.send({ type: 'finish', time, maxSpeed, jumps, sync });
  }

  getHttpBase() {
    if (!MP_BASE_URL) return '';
    return MP_BASE_URL.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:');
  }

  async fetchWrGhost(mapId) {
    const base = this.getHttpBase();
    if (!base) return null;
    try {
      const res = await fetch(`${base}/ghost?map=${encodeURIComponent(mapId)}`, { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      return data && data.ghost ? data.ghost : null;
    } catch {
      return null;
    }
  }

  async uploadWrGhost(mapId, payload) {
    const base = this.getHttpBase();
    if (!base) return { ok: false, saved: false };
    try {
      const res = await fetch(`${base}/ghost?map=${encodeURIComponent(mapId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) return { ok: false, saved: false };
      return await res.json();
    } catch {
      return { ok: false, saved: false };
    }
  }

  upsertAvatar(info) {
    if (!info.id || info.id === this.myId) return null;
    let av = this.avatars.get(info.id);
    if (!av) {
      av = createRemoteAvatar(info);
      av.root.position.set(av.x, av.y, av.z);
      av.root.rotation.y = av.yaw;
      this.group.add(av.root);
      this.avatars.set(info.id, av);
    }
    return av;
  }

  refreshNametag(av, force = false) {
    const rounded = Math.round(av.speed / 5) * 5;
    if (!force && rounded === av.lastTagSpeed) return;
    av.lastTagSpeed = rounded;
    const tex = makeLabelTexture([av.nick, `${Math.round(av.speed)} u/s`], { color: av.color });
    if (av.tagSprite.material.map) av.tagSprite.material.map.dispose();
    av.tagSprite.material.map = tex;
    av.tagSprite.material.needsUpdate = true;
  }

  showOverheadBubble(av, text) {
    const clipped = text.length > 26 ? text.slice(0, 26) + '…' : text;
    const tex = makeLabelTexture([clipped], {
      width: 512,
      height: 96,
      bubble: true,
      borderColor: av.color,
      color: '#ffffff',
      font: 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif'
    });
    if (av.bubbleSprite.material.map) av.bubbleSprite.material.map.dispose();
    av.bubbleSprite.material.map = tex;
    av.bubbleSprite.material.opacity = 1;
    av.bubbleSprite.material.needsUpdate = true;
    av.bubbleSprite.visible = true;
    av.bubbleTimer = 4.6;
  }

  handleMessage(msg) {
    if (msg.type === 'welcome') {
      this.myId = msg.id;
      this.online = msg.online || 1;
      this.clearAvatars();
      if (Array.isArray(msg.players)) {
        msg.players.forEach((p) => {
          const av = this.upsertAvatar(p);
          if (av) this.refreshNametag(av, true);
        });
      }
      if (this.cb.onStatus) this.cb.onStatus({ connected: true, online: this.online, pingMs: this.pingMs });
      if (this.cb.onLeaderboard && Array.isArray(msg.leaderboard)) {
        this.cb.onLeaderboard(msg.leaderboard);
      }
      if (Array.isArray(msg.recentChat) && msg.recentChat.length > 0 && this.cb.onChat) {
        msg.recentChat.slice(-4).forEach((c) => this.cb.onChat(c, true));
      }
      if (this.cb.onSystem) {
        this.cb.onSystem(`已连入联机房间 ${this.mapId}（当前在线 ${this.online} 人）`);
      }
      return;
    }

    if (msg.type === 'join') {
      this.online = msg.online || (this.avatars.size + 2);
      this.upsertAvatar(msg);
      if (this.cb.onStatus) this.cb.onStatus({ connected: true, online: this.online, pingMs: this.pingMs });
      if (this.cb.onSystem) this.cb.onSystem(`${msg.nick} 加入了地图`);
      return;
    }

    if (msg.type === 'leave') {
      this.online = msg.online || Math.max(1, this.avatars.size);
      const av = this.avatars.get(msg.id);
      if (av) {
        this.group.remove(av.root);
        disposeAvatar(av);
        this.avatars.delete(msg.id);
      }
      if (this.cb.onStatus) this.cb.onStatus({ connected: true, online: this.online, pingMs: this.pingMs });
      if (this.cb.onSystem) this.cb.onSystem(`${msg.nick} 离开了地图`);
      return;
    }

    if (msg.type === 's') {
      const av = this.upsertAvatar({ id: msg.id, x: msg.x, y: msg.y, z: msg.z, yaw: msg.yaw, speed: msg.speed });
      if (!av) return;
      av.tx = msg.x;
      av.ty = msg.y;
      av.tz = msg.z;
      av.tyaw = msg.yaw;
      av.speed = msg.speed || 0;
      av.crouching = Boolean(msg.c);
      this.refreshNametag(av, false);
      return;
    }

    if (msg.type === 'chat') {
      const av = this.avatars.get(msg.id);
      if (av) this.showOverheadBubble(av, msg.text);
      if (this.cb.onChat) this.cb.onChat(msg, false);
      return;
    }

    if (msg.type === 'nick') {
      const av = this.avatars.get(msg.id);
      if (av) {
        av.nick = msg.nick;
        this.refreshNametag(av, true);
      }
      if (this.cb.onSystem) this.cb.onSystem(`${msg.oldNick} 改名为 ${msg.nick}`);
      return;
    }

    if (msg.type === 'finish') {
      if (this.cb.onLeaderboard && Array.isArray(msg.leaderboard)) {
        this.cb.onLeaderboard(msg.leaderboard);
      }
      if (msg.id !== this.myId && this.cb.onRemoteFinish) {
        this.cb.onRemoteFinish(msg);
      }
      return;
    }

    if (msg.type === 'wr_ghost_updated') {
      if (this.cb.onWrGhostUpdated) this.cb.onWrGhostUpdated(msg);
      return;
    }

    if (msg.type === 'warn') {
      if (this.cb.onWarn) this.cb.onWarn(msg.text);
      return;
    }

    if (msg.type === 'pong' && typeof msg.t === 'number') {
      this.pingMs = Math.max(1, Date.now() - msg.t);
      if (this.cb.onStatus) this.cb.onStatus({ connected: true, online: this.online, pingMs: this.pingMs });
    }
  }

  update(dt, localState) {
    // Send local position at 20Hz
    if (this.connected && localState) {
      this.sendAccum += dt;
      if (this.sendAccum >= 0.05) {
        this.sendAccum = 0;
        this.send({
          type: 's',
          x: Math.round(localState.x * 10) / 10,
          y: Math.round(localState.y * 10) / 10,
          z: Math.round(localState.z * 10) / 10,
          yaw: Math.round(localState.yaw * 1000) / 1000,
          speed: Math.round(localState.speed),
          c: localState.crouching ? 1 : 0,
          st: localState.stage
        });
      }

      this.pingAccum += dt;
      if (this.pingAccum >= 25) {
        this.pingAccum = 0;
        this.send({ type: 'ping', t: Date.now() });
      }
    }

    // Interpolate all remote player avatars smoothly
    const alpha = Math.min(1, dt * 16);
    for (const av of this.avatars.values()) {
      // Teleport immediately if remote player respawned far away
      const dist = Math.hypot(av.tx - av.x, av.ty - av.y, av.tz - av.z);
      if (dist > 320) {
        av.x = av.tx;
        av.y = av.ty;
        av.z = av.tz;
        av.yaw = av.tyaw;
      } else {
        av.x += (av.tx - av.x) * alpha;
        av.y += (av.ty - av.y) * alpha;
        av.z += (av.tz - av.z) * alpha;
        av.yaw += shortestAngleDiff(av.yaw, av.tyaw) * alpha;
      }

      av.root.position.set(av.x, av.y, av.z);
      av.root.rotation.y = av.yaw;

      // Smooth crouch pose
      const targetBodyScale = av.crouching ? 0.72 : 1.0;
      av.body.scale.y += (targetBodyScale - av.body.scale.y) * Math.min(1, dt * 14);
      av.body.position.y = 23 * av.body.scale.y;
      av.head.position.y = 46 * av.body.scale.y + 11;
      av.visor.position.y = av.head.position.y + 1;
      av.tagSprite.position.y = av.head.position.y + 27;
      av.bubbleSprite.position.y = av.head.position.y + 53;

      if (av.bubbleTimer > 0) {
        av.bubbleTimer -= dt;
        if (av.bubbleTimer <= 0) {
          av.bubbleSprite.visible = false;
        } else if (av.bubbleTimer < 0.7) {
          av.bubbleSprite.material.opacity = Math.max(0, av.bubbleTimer / 0.7);
        }
      }
    }
  }
}
