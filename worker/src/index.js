import { DurableObject } from 'cloudflare:workers';

const ALLOWED_MAPS = new Set([
  'bhop_dev_eazy',
  'bhop_orange_towers',
  'bhop_skyway_pro',
  'surf_mesa_sunset',
  'surf_kitsune_neon',
  'surf_glacial_zen',
  'surf_lagoon_breeze',
  'surf_neon_overdrive',
  'surf_frost_spire',
  'kz_pine_valley',
  'kz_monolith_odyssey'
]);
const PALETTE = [
  '#38bdf8', '#fb923c', '#34d399', '#f472b6',
  '#a78bfa', '#fbbf24', '#2dd4bf', '#f87171'
];

function cleanNick(raw) {
  const s = String(raw || '').replace(/[\r\n\t<>]/g, '').trim().slice(0, 16);
  return s || 'BHopper';
}

function cleanChat(raw) {
  return String(raw || '').replace(/[\r\n\t]/g, ' ').trim().slice(0, 120);
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  };
}

export class BhopRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.states = new Map();       // id -> latest position snapshot
    this.recentChat = [];          // rolling last 12 messages
    this.rateLimit = new Map();    // id -> last chat timestamp ms
  }

  getSockets() {
    return this.ctx.getWebSockets();
  }

  broadcast(payload, excludeWs = null) {
    const raw = JSON.stringify(payload);
    for (const ws of this.getSockets()) {
      if (ws === excludeWs) continue;
      try {
        ws.send(raw);
      } catch {
        // Ignore broken sockets; close handler cleans them up
      }
    }
  }

  async getLeaderboard() {
    const list = await this.ctx.storage.get('leaderboard');
    return Array.isArray(list) ? list : [];
  }

  async recordFinish(nick, time, maxSpeed, jumps, sync) {
    if (!Number.isFinite(time) || time < 3 || time > 3600) return { isWR: false, board: await this.getLeaderboard() };
    const board = await this.getLeaderboard();
    const prevWR = board.length > 0 ? board[0].time : Infinity;
    const isWR = time < prevWR;

    const existing = board.find((r) => r.nick === nick);
    if (existing) {
      if (time < existing.time) {
        existing.time = time;
        existing.maxSpeed = Math.round(maxSpeed || 0);
        existing.jumps = Math.round(jumps || 0);
        existing.sync = Math.round(sync || 0);
        existing.at = Date.now();
      }
    } else {
      board.push({
        nick,
        time,
        maxSpeed: Math.round(maxSpeed || 0),
        jumps: Math.round(jumps || 0),
        sync: Math.round(sync || 0),
        at: Date.now()
      });
    }

    board.sort((a, b) => a.time - b.time);
    const trimmed = board.slice(0, 10);
    await this.ctx.storage.put('leaderboard', trimmed);
    return { isWR, board: trimmed };
  }

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/mp/, '') || '/';

    if (path === '/info') {
      const sockets = this.getSockets();
      const board = await this.getLeaderboard();
      return Response.json(
        { online: sockets.length, leaderboard: board },
        { headers: corsHeaders() }
      );
    }

    if (path === '/ghost') {
      if (request.method === 'GET') {
        const ghost = await this.ctx.storage.get('wr_ghost');
        return Response.json({ ghost: ghost || null }, { headers: corsHeaders() });
      }
      if (request.method === 'POST') {
        const rawText = await request.text();
        if (rawText.length > 120000) {
          return Response.json({ ok: false, error: 'Replay too large' }, { status: 413, headers: corsHeaders() });
        }
        let data;
        try { data = JSON.parse(rawText); } catch {
          return Response.json({ ok: false, error: 'Invalid JSON' }, { status: 400, headers: corsHeaders() });
        }
        const time = Number(data.time);
        const hz = Math.max(10, Math.min(30, Math.round(Number(data.hz) || 20)));
        const frames = Array.isArray(data.frames) ? data.frames : null;
        if (!Number.isFinite(time) || time < 3 || time > 600 || !frames || frames.length < 12 || frames.length > 24000 || frames.length % 6 !== 0) {
          return Response.json({ ok: false, error: 'Invalid replay payload' }, { status: 400, headers: corsHeaders() });
        }
        // Sanitize numbers
        const cleanFrames = new Array(frames.length);
        for (let i = 0; i < frames.length; i++) {
          const v = Number(frames[i]);
          if (!Number.isFinite(v)) {
            return Response.json({ ok: false, error: 'NaN in frames' }, { status: 400, headers: corsHeaders() });
          }
          cleanFrames[i] = v;
        }
        const existing = await this.ctx.storage.get('wr_ghost');
        const board = await this.getLeaderboard();
        const wrTime = board.length > 0 ? board[0].time : Infinity;
        const existingTime = existing && Number.isFinite(existing.time) ? existing.time : Infinity;

        // Accept if no WR ghost exists yet or this run matches/beats WR
        if (!existing || time <= Math.min(wrTime, existingTime) + 0.05) {
          const ghost = {
            nick: cleanNick(data.nick),
            time,
            maxSpeed: Math.round(Number(data.maxSpeed) || 0),
            jumps: Math.round(Number(data.jumps) || 0),
            sync: Math.round(Number(data.sync) || 0),
            hz,
            frames: cleanFrames,
            at: Date.now()
          };
          await this.ctx.storage.put('wr_ghost', ghost);
          this.broadcast({ type: 'wr_ghost_updated', nick: ghost.nick, time: ghost.time });
          return Response.json({ ok: true, saved: true }, { headers: corsHeaders() });
        }
        return Response.json({ ok: true, saved: false }, { headers: corsHeaders() });
      }
      return new Response('Method Not Allowed', { status: 405, headers: corsHeaders() });
    }

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket', { status: 426, headers: corsHeaders() });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const id = crypto.randomUUID().slice(0, 8);
    const mapId = url.searchParams.get('map') || 'bhop_dev_eazy';
    const nick = cleanNick(url.searchParams.get('nick') || `BHopper_${id.slice(0, 4)}`);
    const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id, nick, color, mapId });

    // Collect current players in this room
    const players = [];
    for (const ws of this.getSockets()) {
      if (ws === server) continue;
      const meta = ws.deserializeAttachment();
      if (!meta) continue;
      const st = this.states.get(meta.id) || { x: 0, y: 2, z: 60, yaw: 0, speed: 0, crouching: false, stage: 1 };
      players.push({ id: meta.id, nick: meta.nick, color: meta.color, ...st });
    }

    const leaderboard = await this.getLeaderboard();

    // Send welcome snapshot to new player
    server.send(JSON.stringify({
      type: 'welcome',
      id,
      nick,
      color,
      mapId,
      online: this.getSockets().length,
      players,
      recentChat: this.recentChat,
      leaderboard
    }));

    // Announce join to everyone else in the same map room
    this.broadcast({
      type: 'join',
      id,
      nick,
      color,
      online: this.getSockets().length
    }, server);

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    if (typeof message !== 'string' || message.length > 2048) return;
    const meta = ws.deserializeAttachment();
    if (!meta) return;

    let msg;
    try {
      msg = JSON.parse(message);
    } catch {
      return;
    }

    if (msg.type === 's') {
      // Position & movement snapshot (20Hz)
      const x = Number(msg.x);
      const y = Number(msg.y);
      const z = Number(msg.z);
      const yaw = Number(msg.yaw);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || !Number.isFinite(yaw)) return;
      const st = {
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        z: Math.round(z * 10) / 10,
        yaw: Math.round(yaw * 1000) / 1000,
        speed: Math.max(0, Math.min(99999, Math.round(Number(msg.speed) || 0))),
        crouching: Boolean(msg.c),
        stage: Math.max(1, Math.min(20, Math.round(Number(msg.st) || 1)))
      };
      this.states.set(meta.id, st);
      this.broadcast({
        type: 's',
        id: meta.id,
        x: st.x,
        y: st.y,
        z: st.z,
        yaw: st.yaw,
        speed: st.speed,
        c: st.crouching ? 1 : 0,
        st: st.stage
      }, ws);
      return;
    }

    if (msg.type === 'chat') {
      const now = Date.now();
      const last = this.rateLimit.get(meta.id) || 0;
      if (now - last < 650) {
        ws.send(JSON.stringify({ type: 'warn', text: '发言太快，请稍等片刻。' }));
        return;
      }
      const text = cleanChat(msg.text);
      if (!text) return;
      this.rateLimit.set(meta.id, now);

      const entry = {
        type: 'chat',
        id: meta.id,
        nick: meta.nick,
        color: meta.color,
        text,
        at: now
      };
      this.recentChat.push(entry);
      if (this.recentChat.length > 12) this.recentChat.shift();
      this.broadcast(entry);
      return;
    }

    if (msg.type === 'nick') {
      const nextNick = cleanNick(msg.nick);
      if (nextNick === meta.nick) return;
      const oldNick = meta.nick;
      meta.nick = nextNick;
      ws.serializeAttachment(meta);
      this.broadcast({
        type: 'nick',
        id: meta.id,
        oldNick,
        nick: nextNick
      });
      return;
    }

    if (msg.type === 'finish') {
      const time = Number(msg.time);
      const maxSpeed = Number(msg.maxSpeed) || 0;
      const jumps = Number(msg.jumps) || 0;
      const sync = Number(msg.sync) || 0;
      const { isWR, board } = await this.recordFinish(meta.nick, time, maxSpeed, jumps, sync);
      this.broadcast({
        type: 'finish',
        id: meta.id,
        nick: meta.nick,
        color: meta.color,
        time,
        maxSpeed: Math.round(maxSpeed),
        jumps: Math.round(jumps),
        sync: Math.round(sync),
        isWR,
        leaderboard: board
      });
      return;
    }

    if (msg.type === 'ping') {
      ws.send(JSON.stringify({ type: 'pong', t: msg.t }));
    }
  }

  handleDisconnect(ws) {
    const meta = ws.deserializeAttachment();
    if (!meta) return;
    this.states.delete(meta.id);
    this.rateLimit.delete(meta.id);
    const remaining = Math.max(0, this.getSockets().filter((s) => s !== ws).length);
    this.broadcast({
      type: 'leave',
      id: meta.id,
      nick: meta.nick,
      online: remaining
    }, ws);
  }

  async webSocketClose(ws) {
    this.handleDisconnect(ws);
    try { ws.close(); } catch {}
  }

  async webSocketError(ws) {
    this.handleDisconnect(ws);
    try { ws.close(); } catch {}
  }
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/mp/, '') || '/';

    if (path === '/health') {
      return Response.json({ ok: true, service: 'nmsl-bhop-mp' }, { headers: corsHeaders() });
    }

    if (path === '/ws' || path === '/info' || path === '/ghost') {
      const mapId = url.searchParams.get('map') || 'bhop_dev_eazy';
      if (!ALLOWED_MAPS.has(mapId)) {
        return new Response('Unknown map', { status: 400, headers: corsHeaders() });
      }
      const roomId = env.BHOP_ROOM.idFromName(`room:${mapId}`);
      const stub = env.BHOP_ROOM.get(roomId);
      return stub.fetch(request);
    }

    return new Response('nmsl-bhop-mp WebSocket room server', { status: 200, headers: corsHeaders() });
  }
};
