import { DurableObject } from 'cloudflare:workers';
import { ADMIN_HASH, SEED_V } from './config.js';
import { score, km } from './score.js';

const te = new TextEncoder(), td = new TextDecoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => crypto.subtle.digest('SHA-256', te.encode(s));
const rid = (n = 8) => { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(n))].map(b => A[b % A.length]).join(''); };
const clip = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const cap = s => typeof s === 'string' && s ? s[0].toLocaleUpperCase('sv') + s.slice(1) : s;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = s => clip(s, 200).toLowerCase().replace(/^(en|ett|a|an|the) /, '').replace(/[^\p{L}\p{N}]/gu, '');

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/ws' || u.pathname.startsWith('/media/') || u.pathname.startsWith('/api/'))
      return env.PARTY.get(env.PARTY.idFromName('party')).fetch(req);
    return env.ASSETS.fetch(req);
  }
};

const COLORS = ['#ff6b57', '#ffc93c', '#5cc8ff', '#b79bff', '#7be08a', '#ff8fc7', '#ffa24d', '#5fe3d0', '#e7f06a', '#9fb4ff', '#f3b8a0', '#d58cff', '#a8d672', '#ff7f9f', '#8fd8e8', '#e0c08a'];
export const TYPES = ['geo', 'quiz', 'near', 'bluff', 'who', 'write', 'draw', 'tap', 'react', 'clock', 'stroop', 'snake', 'flap'];
const VOTE = new Set(['bluff', 'write', 'draw']);
const SECS = { geo: 60, quiz: 20, near: 30, bluff: 60, who: 25, write: 75, draw: 90, tap: 25, react: 45, clock: 45, stroop: 35, snake: 65, flap: 65 };
const VSECS = { bluff: 35, write: 35, draw: 35 };
const GRACE = 1500;

export class Party extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      const g = await ctx.storage.get(['S', 'L']);
      this.S = g.get('S') || {
        code: rid(6).toUpperCase(), scene: 'lobby', paused: 0, players: {}, hist: [], cur: null,
        set: { drink: true, sips: 2, geo: 25, midnight: Date.UTC(2026, 11, 31, 23) }
      };
      this.L = g.get('L') || { games: [], items: {}, gone: [], seedV: 0 };
      this.seedKey = await ctx.storage.get('seedKey'); this.bk = await ctx.storage.get('bk'); if (!this.bk?.b) this.bk = { b: [], f: [] };
      if (!g.get('S')) await this.save();
    });
  }
  save() { return this.ctx.storage.put('S', this.S); }
  saveL() { return this.ctx.storage.put('L', this.L); }

  /* ---------- http ---------- */
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('ws', { status: 426 });
      const [a, b] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(b); b.serializeAttachment({});
      return new Response(null, { status: 101, webSocket: a });
    }
    if (u.pathname.startsWith('/media/')) {
      if ((u.searchParams.get('c') || '').toUpperCase() !== this.S.code) return new Response('nej', { status: 403 });
      return this.media(u.pathname.slice(7), u.origin);
    }
    if (u.pathname === '/api/photo' && req.method === 'POST') {
      if (!await this.isAdmin(req.headers.get('x-admin'))) return new Response('nej', { status: 403 });
      const b = await req.arrayBuffer();
      if (b.byteLength < 100 || b.byteLength > 1.9e6) return new Response('storlek', { status: 413 });
      const id = 'u' + rid(10); await this.ctx.storage.put('photo:' + id, b);
      return Response.json({ id });
    }
    return new Response('404', { status: 404 });
  }
  async isAdmin(k) { return !!k && k.length < 100 && hex(await sha('admin:' + k)) === ADMIN_HASH; }
  async unseal(path) {
    const r = await this.env.ASSETS.fetch(new Request('https://x/' + path));
    if (!r.ok) throw new Error('asset ' + path);
    const b = new Uint8Array(await r.arrayBuffer());
    const k = await crypto.subtle.importKey('raw', this.seedKey, 'AES-GCM', false, ['decrypt']);
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12));
  }
  async media(id) {
    const H = { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400' };
    try {
      const b = /^u\w+$/.test(id) && await this.ctx.storage.get('photo:' + id);
      if (b) return new Response(b, { headers: H });
    } catch (e) { console.log('media', e.message); }
    return new Response('404', { status: 404 });
  }
  async seed(key) {
    if (!this.seedKey) { this.seedKey = await sha('seed:' + key); await this.ctx.storage.put('seedKey', this.seedKey); }
    if (this.L.seedV >= SEED_V) return;
    const d = await this.defs(); const gone = new Set(this.L.gone);
    this.mergeGames(d);
    for (const it of d.items) if (!gone.has(it.id) && !gone.has(it.g) && !this.L.items[it.id]?.ed) { const old = this.L.items[it.id]; this.L.items[it.id] = old ? { ...it, o: old.o } : it; }
    this.L.seedV = SEED_V; await this.saveL();
  }

  async defs() { return JSON.parse(td.decode(await this.unseal('seed.bin'))); }
  // Lägger till nya block och fyller på befintliga med typ, kort och uppläsningstext. Egna namn och texter behålls.
  mergeGames(d) {
    const L = this.L;
    d.games.forEach((g, n) => {
      const x = L.games.find(y => y.id === g.id);
      if (x) { if (d.old[g.id] && x.title === d.old[g.id]) x.title = g.title; x.kind ??= g.kind; x.card ??= g.card; if (x.read == null || d.oldRead?.[g.id]?.includes(x.read)) x.read = g.read; if (d.oldCard?.[g.id] && x.card === d.oldCard[g.id]) x.card = g.card; if (d.oldHow?.[g.id] && x.how === d.oldHow[g.id]) x.how = g.how; }
      else if (!L.gone.includes(g.id)) { const prev = d.games.slice(0, n).reverse().map(p => L.games.findIndex(y => y.id === p.id)).find(i => i >= 0); L.games.splice(prev == null ? 0 : prev + 1, 0, g); }
    });
    // Var var vi? delas en gång: andra halvan av bilderna flyttas till del 2
    if (!L.split && L.games.some(g => g.id === 'geo2')) { const l = this.itemsOf('geo'); if (l.length > 1 && !this.itemsOf('geo2').length) { l.slice(Math.ceil(l.length / 2)).forEach(i => i.g = 'geo2'); L.split = 1; } }
  }

  /* ---------- sockets ---------- */
  socks() { return this.ctx.getWebSockets().filter(w => w.readyState === 1).map(w => [w, w.deserializeAttachment() || {}]); }
  online() { const s = new Set(); for (const [, a] of this.socks()) if (a.pid) s.add(a.pid); return s; }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) { } }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) { } this.cast(ws); }
  async webSocketError(ws) { this.cast(ws); }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 300000) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const at = ws.deserializeAttachment() || {}, S = this.S;
    const err = x => this.send(ws, { t: 'err', m: x });
    if (m.t === 'admin') {
      if (!await this.isAdmin(m.key)) return this.send(ws, { t: 'deny', m: 'Fel adminnyckel.' });
      ws.serializeAttachment({ role: 'admin' });
      try { await this.seed(m.key); } catch (e) { err('Kunde inte läsa in frågorna: ' + e.message); }
      this.lib(ws); return this.cast();
    }
    if (m.t === 'tv' || m.t === 'join' || m.t === 'back') {
      if (clip(m.code, 12).toUpperCase() !== S.code) return this.send(ws, { t: 'deny', m: 'Koden stämmer inte.' });
      if (m.t === 'tv') { ws.serializeAttachment({ role: 'tv' }); return this.cast(); }
      if (m.t === 'back') {
        const p = S.players[m.pid];
        if (!p || p.tok !== m.tok) return this.send(ws, { t: 'who' });
        p.gone = 0; ws.serializeAttachment({ pid: p.id }); this.send(ws, { t: 'me', pid: p.id, tok: p.tok }); await this.save(); return this.cast();
      }
      const name = clip(m.name, 16); if (!name) return err('Skriv ditt namn.');
      const on = this.online();
      let p = Object.values(S.players).find(x => x.name.toLowerCase() === name.toLowerCase());
      if (p && on.has(p.id)) return err('Namnet är upptaget – välj ett annat.');
      if (!p) {
        if (Object.keys(S.players).length >= 60) return err('Spelet är fullt.');
        const used = Object.values(S.players).map(x => x.color);
        const n = Object.keys(S.players).length;
        p = { id: rid(6), name, color: COLORS.find(c => !used.includes(c)) || COLORS[n % COLORS.length], adj: 0 };
        S.players[p.id] = p;
      }
      p.tok = rid(20); p.gone = 0;
      ws.serializeAttachment({ pid: p.id }); this.send(ws, { t: 'me', pid: p.id, tok: p.tok });
      await this.save(); return this.cast();
    }
    if (at.role === 'admin' && m.t === 'a') {
      try { await this.admin(ws, m); } catch (e) { console.log(e.stack); err('Något gick fel: ' + e.message); }
      return;
    }
    if (at.pid && S.players[at.pid]) {
      if (m.t === 'ans') return this.answer(ws, at.pid, m, err);
      if (m.t === 'pick') { if (S.scene === 'pick' && S.pick?.pid === at.pid && S.pick.step !== 'read') { await this.snapped(() => this.pickv(m.v)); await this.save(); this.cast(); } return; }
      if (m.t === 'give') { if (S.cur?.rid === m.rid && this.give(at.pid, m.to)) { await this.save(); this.cast(); } return; }
      if (m.t === 'leave') { S.players[at.pid].gone = 1; ws.serializeAttachment({}); await this.save(); return this.cast(); }
    }
  }

  /* ---------- svar ---------- */
  async answer(ws, pid, m, err) {
    const S = this.S, c = S.cur; if (!c || c.rid !== m.rid || S.scene !== 'round') return;
    const it = c.it, now = Date.now(), v = m.v;
    if (S.paused) return err('Spelet är pausat.');
    const num = (x, a, b) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b;
    if (c.phase === 'vote') {
      if (c.votes[pid] != null) return;
      const ch = c.choices.find(x => x.id === v); if (!ch || ch.by.includes(pid)) return;
      c.votes[pid] = v;
    } else if (c.phase === 'open') {
      if (c.ans[pid]) return;
      let a = null;
      if (it.t === 'geo' && v && num(v.lat, -90, 90) && num(v.lng, -180, 180)) a = { lat: v.lat, lng: v.lng };
      else if (it.t === 'quiz' && Number.isInteger(v) && v >= 0 && v < it.opts.length) a = { v };
      else if (it.t === 'near' && num(v, -1e15, 1e15)) a = { v };
      else if (it.t === 'who' && S.players[v] && !S.players[v].gone) a = { v };
      else if ((it.t === 'bluff' || it.t === 'write') && typeof v === 'string') {
        const s = clip(v, 90); if (!s) return;
        if (it.t === 'bluff' && [it.a, ...(it.alt || [])].some(x => norm(x) === norm(s))) return this.send(ws, { t: 'truth', m: 'Oj, det där är ju rätt svar! Hitta på något falskt i stället.' });
        a = { v: s };
      } else if (it.t === 'draw' && Array.isArray(v) && v.length && v.length <= 400) {
        const st = v.filter(s => s && Array.isArray(s.p) && s.p.length >= 2 && s.p.length <= 2000 && s.p.every(n => num(n, -50, 1050)))
          .map(s => ({ c: Math.max(0, Math.min(7, s.c | 0)), w: Math.max(1, Math.min(60, +s.w || 8)), p: s.p.map(Math.round) }));
        if (st.length && JSON.stringify(st).length < 48000) a = { v: st }; else return err('Bilden blev för stor – sudda lite.');
      } else if (it.t === 'tap' && num(v, 0, 400)) a = { v: Math.round(v) };
      else if (it.t === 'react' && num(v, 60, 5000)) a = { v: Math.round(v) };
      else if (it.t === 'clock' && num(v, 0, 120000)) a = { v: Math.round(v) };
      else if (it.t === 'stroop' && num(v, -200, 200)) a = { v: Math.round(v) };
      else if ((it.t === 'snake' || it.t === 'flap') && num(v, 0, 300)) a = { v: Math.round(v) };
      if (!a) return;
      a.at = now; a.left = c.ends ? Math.max(0, Math.min(1, (c.ends - now) / c.dur)) : 1;
      c.ans[pid] = a;
    } else return;
    await this.drop('f');
    await this.checkAll(); await this.save(); this.cast();
  }
  async checkAll() {
    const c = this.S.cur; if (!c || this.S.paused || !['open', 'vote'].includes(c.phase)) return;
    const on = [...this.online()].filter(p => !this.S.players[p]?.gone); if (!on.length) return;
    const got = c.phase === 'open' ? c.ans : c.votes;
    const must = c.phase === 'vote' ? on.filter(p => c.choices.some(x => !x.by.includes(p))) : on;
    if (must.length && must.every(p => got[p] != null)) await this.shut();
  }
  async shut() {
    const c = this.S.cur; await this.ctx.storage.deleteAlarm(); c.ends = null;
    if (c.phase === 'open') c.phase = 'closed'; else if (c.phase === 'vote') c.phase = 'voted';
  }
  async arm() { const c = this.S.cur; if (c?.ends && !this.S.paused) await this.ctx.storage.setAlarm(c.ends + GRACE); else await this.ctx.storage.deleteAlarm(); }
  async alarm() {
    const S = this.S, c = S.cur;
    if (!c || S.paused || !c.ends || !['open', 'vote'].includes(c.phase)) return;
    if (Date.now() < c.ends + GRACE - 60) return this.arm();
    if (!c.forced) { await this.stash('b', structuredClone(S)); await this.drop('f'); } await this.shut(); await this.save(); this.cast();
  }

  /* ---------- rundor ---------- */
  itemsOf(gid) { return Object.values(this.L.items).filter(i => i.g === gid).sort((a, b) => (a.o ?? 0) - (b.o ?? 0)); }
  played() { return new Set([...this.S.hist.map(h => h.iid), ...(this.S.skip || [])]); }
  nextIn(gid) { const d = this.played(); return this.itemsOf(gid).find(i => !i.off && !d.has(i.id)); }
  /* ---------- kvällens gång: intro, val av spelare, val av block ---------- */
  left(kind) { const done = this.S.done || []; return this.L.games.filter(g => (g.kind || 'prog') === kind && !done.includes(g.id) && this.nextIn(g.id)); }
  slides() { return ['hej', 'prog', 'mini', 'rundor', 'paus', 'valj', this.S.set.drink && 'drick', 'kor'].filter(Boolean); }
  finish(gid) { if (gid && !(this.S.done ||= []).includes(gid)) this.S.done.push(gid); }
  async goPick() {
    const S = this.S; await this.ctx.storage.deleteAlarm(); S.cur = null; S.paused = 0; S.gid = null; S.seen = 1; S.pick = null;
    if (!this.left('prog').length && !this.left('mini').length) { S.scene = 'score'; return; }
    S.scene = 'pick'; S.pick = { step: 'who' };
  }
  choose(pid) { const S = this.S; if (!S.players[pid] || S.players[pid].gone) return; S.pick = { pid, step: 'kind' }; S.scene = 'pick'; (S.turns ||= {})[pid] = (S.turns[pid] || 0) + 1; }
  random() {
    const S = this.S, on = [...this.online()].filter(p => S.players[p] && !S.players[p].gone), t = S.turns || {}; if (!on.length) return;
    const min = Math.min(...on.map(p => t[p] || 0)); this.choose(shuffle(on.filter(p => (t[p] || 0) === min))[0]);
  }
  async pickv(v) {
    const S = this.S, p = S.pick; if (!p?.pid) return;
    if (v === 'back') { p.step = 'kind'; p.gid = null; }
    else if (p.step === 'kind') { if (v === 'paus') { S.scene = 'break'; p.rested = 1; } else if (['prog', 'mini'].includes(v) && this.left(v).length) p.step = v; }
    else if (['prog', 'mini'].includes(p.step) && this.left(p.step).some(g => g.id === v)) { p.gid = v; p.kind = p.step; p.step = 'read'; }
  }
  async begin(iid, intro) {
    const it = this.L.items[iid]; if (!it) return; this.S.pick = null; this.S.seen = 1; if (this.S.done?.includes(it.g)) (this.S.since ||= {})[it.g] = Date.now(); this.S.done = (this.S.done || []).filter(x => x !== it.g);
    const g = this.L.games.find(x => x.id === it.g), S = this.S;
    const list = this.itemsOf(it.g).filter(i => !i.off || i.id === iid);
    S.cur = { rid: rid(8), iid, it: structuredClone(it), game: { id: g.id, title: g.title, how: g.how, color: g.color }, n: list.findIndex(i => i.id === iid) + 1, of: list.length, phase: 'intro', ans: {}, votes: {}, choices: null, ends: null };
    S.scene = 'round'; S.gid = it.g;
    if (!intro) await this.open(); else await this.ctx.storage.deleteAlarm();
  }
  async open() {
    const c = this.S.cur; c.phase = 'open'; c.start = Date.now();
    const s = c.it.secs ?? SECS[c.it.t]; c.dur = s * 1000; c.ends = s ? c.start + c.dur : null;
    if (c.it.t === 'react') c.delays = [0, 1, 2].map(() => 1500 + Math.floor(Math.random() * 3500));
    await this.arm();
  }
  async toVote() {
    const S = this.S, c = S.cur, it = c.it; let ch = [];
    if (it.t === 'bluff') {
      const by = new Map();
      for (const [p, a] of Object.entries(c.ans)) { const k = norm(a.v) || a.v; if (!by.has(k)) by.set(k, { v: a.v, by: [] }); by.get(k).by.push(p); }
      ch = [...by.values(), { v: it.a, by: [], truth: 1 }];
      for (const d of it.decoys || []) if (ch.length < 4 && !by.has(norm(d))) ch.push({ v: d, by: [] });
    } else ch = Object.entries(c.ans).map(([p, a]) => ({ v: a.v, by: [p] }));
    if (it.t === 'draw') for (const a of Object.values(c.ans)) a.v = 1; // teckningarna ligger nu i choices
    c.choices = shuffle(ch).map(x => ({ id: rid(5), ...x, v: it.t === 'write' ? x.v : cap(x.v) }));
    c.votes = {};
    if (it.t !== 'bluff' && c.choices.length < 2) return this.reveal();
    // Skrivrundor: svaren visas ett i taget innan röstningen öppnar
    if (it.t === 'write') { c.forced = 0; c.phase = 'one'; c.shown = 1; c.ends = null; await this.ctx.storage.deleteAlarm(); return; }
    await this.startVote();
  }
  async startVote() {
    const c = this.S.cur, it = c.it; c.forced = 0; c.phase = 'vote'; c.start = Date.now(); c.dur = VSECS[it.t] * 1000; c.ends = c.start + c.dur; await this.arm();
  }
  async reveal() {
    const S = this.S, c = S.cur; await this.ctx.storage.deleteAlarm(); c.ends = null;
    const part = Object.values(S.players).filter(p => !p.gone).map(p => p.id);
    const before = this.table();
    const on = this.online(), act = new Set(part.filter(p => on.has(p) || c.ans[p] || c.votes[p] != null));
    c.res = score(c, part, S.set, act); c.res.sip.lose = c.res.sip.lose.filter(x => part.includes(x.pid));
    c.phase = 'reveal'; c.choices = null;
    S.hist = S.hist.filter(h => h.rid !== c.rid);
    S.hist.push({ rid: c.rid, iid: c.iid, gid: c.game.id, title: c.game.title, q: clip(c.it.q || c.game.title, 60), pts: Object.fromEntries(c.res.rows.map(r => [r.pid, r.pts])), act: [...act], at: Date.now(), dr: Object.fromEntries(c.res.sip.lose.map(x => [x.pid, x.n])) });
    if (before.some(p => p.pts)) c.res.before = Object.fromEntries(before.map(p => [p.id, p.rank]));
  }
  /* ---------- klunkar och spelets resultat ---------- */
  owed() { const S = this.S, c = S.cur; return S.scene === 'round' && c?.phase === 'reveal' ? (c.res.sip?.give || []).filter(g => g.to == null && S.players[g.pid] && !S.players[g.pid].gone) : []; }
  give(pid, to) {
    const S = this.S, g = this.owed().find(x => x.pid === pid); if (!g || to === pid || !(to === 'admin' || S.players[to] && !S.players[to].gone)) return false;
    g.to = to; const h = S.hist.find(x => x.rid === S.cur.rid); if (h) (h.dr ||= {})[to] = (h.dr[to] || 0) + g.n; return true;
  }
  roundsOf(gid) { const t = this.S.since?.[gid] || 0; return this.S.hist.filter(h => h.gid === gid && (h.at || 0) >= t); }
  board(gid) { const S = this.S; if (this.roundsOf(gid).length < 2) return false; S.board = gid; S.scene = 'board'; S.gid = null; S.cur = null; S.pick = null; S.paused = 0; return true; }
  boardView() {
    const gid = this.S.board, g = this.L.games.find(x => x.id === gid), hs = this.roundsOf(gid), m = {};
    for (const h of hs) for (const p of h.act || Object.keys(h.pts)) if (this.S.players[p] && !this.S.players[p].gone) (m[p] ||= { pid: p, pts: 0, sips: 0 }).pts += h.pts[p] || 0;
    for (const h of hs) for (const [p, n] of Object.entries(h.dr || {})) if (m[p]) m[p].sips += n;
    const rows = Object.values(m).sort((a, b) => b.pts - a.pts), hi = rows[0]?.pts, lo = rows.at(-1)?.pts, of = x => hi > lo ? rows.filter(r => r.pts === x).map(r => r.pid) : [];
    return { id: gid, t: g?.t, title: g?.title || hs[0]?.title || '', color: g?.color || '#ffc93c', n: hs.length, rows, win: of(hi), last: of(lo) };
  }
  table() {
    const tot = {}; for (const h of this.S.hist) for (const [p, v] of Object.entries(h.pts)) tot[p] = (tot[p] || 0) + v;
    const l = Object.values(this.S.players).filter(p => !p.gone).map(p => ({ id: p.id, name: p.name, color: p.color, pts: (tot[p.id] || 0) + (p.adj || 0) })).sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name, 'sv'));
    l.forEach((p, i) => p.rank = i && l[i - 1].pts === p.pts ? l[i - 1].rank : i + 1); return l;
  }

  /* ---------- tillbaka och framåt ---------- */
  // Inom ett spel är det bara att bläddra: poäng och gissningar ligger kvar. Backar man till före spelet tas dess poäng bort.
  inGame(s = this.S) { return s.scene === 'board' ? s.board : s.cur && s.cur.phase !== 'intro' ? s.cur.game.id : null; }
  async stash(k, s) {
    const b = this.bk; try { await this.ctx.storage.put(k + b[k].length, { S: s, at: Date.now() }); } catch (e) { return console.log('stash', e.message); }
    b[k].push(this.inGame(s) || ''); await this.ctx.storage.put('bk', b);
  }
  async unstash(k) { const b = this.bk; if (!b[k].length) return; b[k].pop(); const id = k + b[k].length, u = await this.ctx.storage.get(id); await this.ctx.storage.delete(id); await this.ctx.storage.put('bk', b); return u; }
  async drop(k) { const b = this.bk; if (!b[k].length) return; for (let i = 0; i < b[k].length; i++) await this.ctx.storage.delete(k + i); b[k] = []; await this.ctx.storage.put('bk', b); }
  async snapped(fn) { const s = structuredClone(this.S), was = this.stamp(), n = s.hist.length; this.quiet = 1; try { await fn(); } finally { this.quiet = 0; } if (this.stamp() !== was || this.S.hist.length !== n) { await this.stash('b', s); await this.drop('f'); } this.cast(); } // skickas först när steget är sparat
  loses() { const g = this.inGame(); return !!g && this.bk.b.at(-1) !== g && (this.roundsOf(g).length > 0 || Object.keys(this.S.cur?.ans || {}).length > 0); }
  async restore(u) {
    const now = this.S, S = this.S = { ...u.S, players: now.players, set: now.set, canUndo: now.canUndo, canUndoL: now.canUndoL }, c = S.cur, o = now.cur, g = this.inGame();
    const have = new Map(now.hist.map(h => [h.rid, h])), old = new Set(S.hist.map(h => h.rid)); S.hist = [...S.hist.map(h => have.get(h.rid) || h), ...now.hist.filter(h => !old.has(h.rid) && g && h.gid === g)];
    if (c && c.phase === 'intro') c.rid = rid(8); // före spelet: börja om på riktigt
    if (c && o && o.rid === c.rid) { c.ans = { ...o.ans, ...c.ans }; if (c.phase === 'vote' && ['vote', 'voted'].includes(o.phase)) c.votes = { ...o.votes, ...c.votes }; }
    if (c) c.forced = 0;
    if (c?.ends && !S.paused) { const d = Date.now() - u.at; c.start += d; c.ends = Math.max(c.ends + d, Date.now() + 15000); c.dur = Math.max(c.dur, 15000); }
    for (const [w, a] of this.socks()) if (a.art) { delete a.art; w.serializeAttachment(a); }
    await this.arm();
  }
  async stepBack() { const g = this.inGame(), s = structuredClone(this.S), u = await this.unstash('b'); if (!u) return; await this.restore(u); if (g && this.inGame() === g) await this.stash('f', s); else await this.drop('f'); }
  async stepOn() { const s = structuredClone(this.S), u = await this.unstash('f'); if (!u) return; await this.restore(u); await this.stash('b', s); }

  /* ---------- admin ---------- */
  async admin(ws, m) {
    if (m.op === 'undo') { if (m.at && m.at !== this.stamp()) return; await this.stepBack(); await this.save(); return this.cast(); }
    if (m.op === 'next' && this.bk.f.length) { if (m.at && m.at !== this.stamp()) return; await this.stepOn(); await this.save(); return this.cast(); }
    if (['next', 'start', 'scene', 'show', 'pick', 'choose', 'pickv', 'back', 'skip', 'undoRound'].includes(m.op)) return this.snapped(() => this.op(ws, m));
    if (m.op === 'reset' || m.op === 'undoReset') { await this.drop('b'); await this.drop('f'); }
    return this.op(ws, m);
  }
  async op(ws, m) {
    const S = this.S, L = this.L, c = S.cur; let lib = false;
    const inRound = S.scene === 'round' && c;
    switch (m.op) {
      case 'start': if (S.paused) await this.resume(); await this.begin(m.iid, m.intro !== false); break;
      case 'next': {
        // Telefonen skickar vilket läge den såg, så ett dubbeltryck inte hoppar två steg
        if (m.at && m.at !== this.stamp()) return;
        if (S.paused) return;
        if (inRound) {
          if (c.phase === 'intro') { await this.open(); break; }
          if (c.phase === 'open' || c.phase === 'vote') { if (c.forced) return; c.ends = Date.now(); c.forced = 1; await this.arm(); break; }
          if (c.phase === 'closed') { VOTE.has(c.it.t) ? await this.toVote() : await this.reveal(); break; }
          if (c.phase === 'one') { if (c.shown < c.choices.length) c.shown++; else await this.startVote(); break; }
          if (c.phase === 'voted') { await this.reveal(); break; }
          if (this.owed().length) return; // vinnaren ska dela ut först
        }
        if (S.scene === 'show') { if (S.slide < this.slides().length - 1) S.slide++; else await this.goPick(); break; }
        if (S.scene === 'pick') { if (S.pick.step === 'who') this.random(); else if (S.pick.step === 'read') { const f = this.nextIn(S.pick.gid); if (f) await this.begin(f.id, true); else await this.goPick(); } else return; break; }
        if (S.pick) { S.scene = 'pick'; break; }
        if (c && c.phase !== 'reveal' && !inRound) { S.scene = 'round'; break; }
        if (S.scene === 'board') { if (this.left('prog').length || this.left('mini').length) await this.goPick(); else S.scene = 'end'; break; }
        const n = S.gid && this.nextIn(S.gid);
        if (n) { await this.begin(n.id, false); break; }
        if (S.gid && !(S.done || []).includes(S.gid)) { const g = S.gid; this.finish(g); if (this.board(g)) break; if (inRound) { await this.goPick(); break; } }
        if (!S.seen) { S.scene = 'show'; S.slide = 0; S.seen = 1; break; }
        if (!this.left('prog').length && !this.left('mini').length) S.scene = 'end'; else await this.goPick();
        break;
      }
      case 'scene': if (['lobby', 'score', 'midnight', 'end', 'break'].includes(m.v)) { if (inRound && c.ends && !S.paused) { S.paused = Date.now(); await this.ctx.storage.deleteAlarm(); } S.scene = m.v; } break;
      case 'show': S.scene = 'show'; S.slide = 0; S.seen = 1; break;
      case 'prevSlide': if (S.scene === 'show' && S.slide > 0) S.slide--; break;
      case 'pick': if (m.end) { const g = S.gid; this.finish(g); await this.ctx.storage.deleteAlarm(); if (g && this.board(g)) break; } await this.goPick(); break;
      case 'give': this.give(m.pid, m.to); break;
      case 'nogive': this.owed().forEach(g => g.to = '-'); break;
      case 'choose': if (S.scene === 'pick') this.choose(m.pid); break;
      case 'pickv': if (S.scene === 'pick') await this.pickv(m.v); break;
      case 'back': if (c) { S.scene = 'round'; await this.resume(); } break;
      case 'skip': if (c && c.phase !== 'reveal') (S.skip ||= []).push(c.iid); S.paused = 0; await this.ctx.storage.deleteAlarm(); S.cur = null; S.scene = 'score'; break;
      case 'time': if (inRound && c.ends && !S.paused) { c.ends += m.s * 1000; c.dur += m.s * 1000; await this.arm(); } break;
      case 'pause': if (!S.paused) { S.paused = Date.now(); await this.ctx.storage.deleteAlarm(); } break;
      case 'resume': await this.resume(); break;
      case 'undoRound': {
        const i = S.hist.findIndex(h => h.rid === m.rid); if (i < 0) break;
        S.hist.splice(i, 1); if (c?.rid === m.rid) { S.cur = null; if (S.scene === 'round') S.scene = 'score'; } break;
      }
      case 'adj': if (S.players[m.pid]) S.players[m.pid].adj = (S.players[m.pid].adj || 0) + Math.max(-5000, Math.min(5000, m.d | 0)); break;
      case 'kick': if (S.players[m.pid]) { S.players[m.pid].gone = 1; S.players[m.pid].tok = rid(20); for (const [w, a] of this.socks()) if (a.pid === m.pid) { this.send(w, { t: 'kicked' }); w.serializeAttachment({}); } await this.checkAll(); } break;
      case 'unkick': if (S.players[m.pid]) S.players[m.pid].gone = 0; break;
      case 'reset': {
        await this.ctx.storage.put('backup', { S: structuredClone(S), at: Date.now() }); await this.ctx.storage.deleteAlarm();
        S.hist = []; S.skip = []; S.done = []; S.turns = {}; S.since = {}; S.board = null; S.pick = null; S.seen = 0; S.cur = null; S.scene = 'lobby'; S.paused = 0; S.gid = null; for (const p of Object.values(S.players)) p.adj = 0;
        if (m.players) { S.players = {}; for (const [w, a] of this.socks()) if (a.pid) { this.send(w, { t: 'kicked' }); w.serializeAttachment({}); } }
        S.canUndo = 1; break;
      }
      case 'undoReset': { const b = await this.ctx.storage.get('backup'); if (b) { const now = S.players; this.S = b.S; for (const [k, p] of Object.entries(now)) { if (!this.S.players[k]) this.S.players[k] = p; else this.S.players[k].tok = p.tok; } if (this.S.cur && this.S.cur.ends) { this.S.paused = this.S.paused || b.at; } this.S.canUndo = 0; await this.ctx.storage.delete('backup'); } break; }
      case 'set': for (const [k, v] of Object.entries(m.v || {})) { if (k === 'drink') S.set.drink = !!v; if (k === 'sips') S.set.sips = Math.max(1, Math.min(10, v | 0)); if (k === 'q') S.set.q = Math.max(1, Math.min(10, v | 0)); if (k === 'host') S.set.host = clip(v, 16); if (k === 'geo') S.set.geo = Math.max(1, Math.min(5000, +v || 25)); } break;
      case 'item': { const it = this.clean(m.v); if (typeof it === 'string') return this.send(ws, { t: 'err', m: it }); const old = L.items[it.id]; it.o = old ? old.o : Math.max(0, ...this.itemsOf(it.g).map(i => i.o || 0)) + 1; it.ed = 1; L.items[it.id] = it; lib = true; this.send(ws, { t: 'saved', id: it.id }); break; }
      case 'off': if (L.items[m.id]) { L.items[m.id].off = m.v ? 1 : 0; L.items[m.id].ed = 1; lib = true; } break;
      case 'moveItem': { const it = L.items[m.id]; if (!it) break; const l = this.itemsOf(it.g); l.forEach((x, i) => x.o = i); const i = it.o, j = i + (m.d < 0 ? -1 : 1); if (l[j]) { l[j].o = i; it.o = j; } lib = true; break; }
      case 'delItem': { const it = L.items[m.id]; if (!it) break; delete L.items[m.id]; L.gone.push(it.id); (L.trash ||= []).push({ item: it }); lib = true; break; }
      case 'game': {
        const title = clip(m.v?.title, 40); if (!title || !TYPES.includes(m.v.t)) return this.send(ws, { t: 'err', m: 'Ge blocket ett namn.' });
        const g = L.games.find(x => x.id === m.v.id);
        const x = { title, how: clip(m.v.how, 200), kind: m.v.kind === 'mini' ? 'mini' : 'prog', card: clip(m.v.card, 90), read: clip(m.v.read, 600) }; if (g) Object.assign(g, x); else L.games.push({ id: 'g' + rid(6), t: m.v.t, color: m.v.color || '#ffc93c', ...x }); lib = true; break;
      }
      case 'moveGame': { const i = L.games.findIndex(g => g.id === m.id), dir = m.d < 0 ? -1 : 1; let j = i + dir; while (L.games[j] && (L.games[j].kind || 'prog') !== (L.games[i]?.kind || 'prog')) j += dir; if (i >= 0 && L.games[j]) { [L.games[i], L.games[j]] = [L.games[j], L.games[i]]; lib = true; } break; }
      case 'delGame': { const i = L.games.findIndex(g => g.id === m.id); if (i < 0) break; const g = L.games.splice(i, 1)[0], items = this.itemsOf(g.id); items.forEach(x => delete L.items[x.id]); L.gone.push(g.id); (L.trash ||= []).push({ game: g, i, items }); lib = true; break; }
      case 'undoDel': {
        const t = (L.trash ||= []).pop(); if (!t) break;
        if (t.item) { L.items[t.item.id] = t.item; L.gone = L.gone.filter(x => x !== t.item.id); }
        if (t.game) { L.games.splice(t.i, 0, t.game); t.items.forEach(x => L.items[x.id] = x); L.gone = L.gone.filter(x => x !== t.game.id); }
        lib = true; break;
      }
      case 'import': {
        const old = L, nu = { games: [], items: {}, gone: [], seedV: old.seedV, trash: [] };
        for (const g of (m.games || []).slice(0, 60)) if (TYPES.includes(g.t) && /^[\w-]{1,20}$/.test(g.id)) nu.games.push({ id: g.id, t: g.t, title: clip(g.title, 40) || 'Block', how: clip(g.how, 200), color: /^#[0-9a-f]{6}$/i.test(g.color) ? g.color : '#ffc93c', ...(g.kind ? { kind: g.kind === 'mini' ? 'mini' : 'prog', card: clip(g.card, 90), read: clip(g.read, 600) } : {}) });
        this.L = nu; const o = {};
        for (const v of (m.items || []).slice(0, 2000)) { const it = this.clean(v); if (typeof it === 'string') continue; it.o = o[it.g] = (o[it.g] ?? -1) + 1; it.ed = 1; nu.items[it.id] = it; }
        if (!nu.games.length) { this.L = old; return this.send(ws, { t: 'err', m: 'Filen innehåller inga block.' }); }
        nu.split = m.games.some(g => g.id === 'geo2') ? 1 : 0; if (!nu.split) this.mergeGames(await this.defs()); // äldre kopia
        await this.ctx.storage.put('Lold', old); S.canUndoL = 1; lib = true; this.send(ws, { t: 'imported', n: Object.keys(nu.items).length }); break;
      }
      case 'undoImport': { const o = await this.ctx.storage.get('Lold'); if (o) { this.L = o; await this.ctx.storage.delete('Lold'); S.canUndoL = 0; lib = true; } break; }
      default: return;
    }
    await this.save(); if (lib) { await this.saveL(); for (const [w, a] of this.socks()) if (a.role === 'admin') this.lib(w); }
    this.cast();
  }
  async resume() { const S = this.S; if (!S.paused) return; const d = Date.now() - S.paused; S.paused = 0; if (S.cur?.ends) { S.cur.ends += d; S.cur.start += d; } await this.arm(); }
  clean(v) {
    const g = this.L.games.find(x => x.id === v?.g); if (!g) return 'Blocket finns inte.';
    const it = { id: /^[\w-]{1,20}$/.test(v.id || '') ? v.id : 'i' + rid(8), g: g.id, t: g.t, q: clip(v.q, 240) };
    if (v.off) it.off = 1; if (v.fact) it.fact = clip(v.fact, 300); if (/^u\w+$/.test(v.photo || '')) it.photo = v.photo;
    if (v.secs !== '' && v.secs != null && Number.isFinite(+v.secs)) it.secs = Math.max(0, Math.min(600, +v.secs | 0));
    if (g.t === 'geo') { if (!it.photo) return 'Lägg till en bild.'; if (!Number.isFinite(v.lat) || !Number.isFinite(v.lng)) return 'Sätt nålen på kartan.'; it.lat = v.lat; it.lng = v.lng; it.name = clip(v.name, 80); if (v.late) it.late = 1; }
    else if (g.t !== 'clock' && !it.q && !['tap', 'react', 'stroop', 'snake', 'flap'].includes(g.t)) return 'Skriv en fråga.';
    if (g.t === 'quiz') { const o = (v.opts || []).map((s, i) => [clip(s, 80), i]).filter(x => x[0]); if (o.length < 2) return 'Minst två svarsalternativ.'; const a = o.findIndex(x => x[1] === v.a); if (a < 0) return 'Markera rätt svar.'; it.opts = o.map(x => x[0]); it.a = a; }
    if (g.t === 'near') { if (v.a === '' || v.a == null || !Number.isFinite(+v.a)) return 'Rätt svar måste vara ett tal.'; it.a = +v.a; it.unit = clip(v.unit, 20); }
    if (g.t === 'bluff') { it.a = clip(v.a, 90); if (!it.a) return 'Skriv det sanna svaret.'; it.decoys = (v.decoys || []).map(s => clip(s, 90)).filter(Boolean).slice(0, 4); if (v.alt) it.alt = v.alt.map(s => clip(s, 90)).slice(0, 6); }
    if (g.t === 'clock') it.a = Math.max(2, Math.min(60, +v.a || 10));
    return it;
  }
  stamp() { const S = this.S; return S.scene + ':' + (S.cur ? S.cur.rid + ':' + S.cur.phase + ':' + (S.cur.forced ? 1 : 0) + ':' + (S.cur.shown || '') : '') + '|' + (S.scene === 'show' ? S.slide : '') + '|' + (S.pick ? [S.pick.step, S.pick.pid, S.pick.gid].join() : ''); }
  lib(ws) {
    const d = this.played();
    this.send(ws, { t: 'lib', games: this.L.games, items: Object.values(this.L.items).sort((a, b) => (a.o ?? 0) - (b.o ?? 0)), trash: (this.L.trash || []).length, secs: SECS });
  }

  /* ---------- vyer ---------- */
  cast(skip) {
    if (this.quiet) return;
    const S = this.S, on = this.online(), tab = this.table(), now = Date.now(), c = S.cur;
    if (skip) { const a = skip.deserializeAttachment?.() || {}; if (a.pid && !this.socks().some(([w, x]) => w !== skip && x.pid === a.pid)) on.delete(a.pid); }
    const players = tab.map(p => ({ ...p, on: on.has(p.id) }));
    const base = { t: 's', now, scene: S.scene, paused: S.paused, set: { ...S.set, q: S.set.q ?? 1, host: S.set.host || 'Emil' }, players };
    if (S.scene === 'show') { const k = this.slides(), all = [...this.left('prog'), ...this.left('mini')]; base.show = { k: k[S.slide] || 'kor', i: S.slide, n: k.length, prog: this.left('prog').length, mini: this.left('mini').length, rounds: all.reduce((a, g) => a + this.itemsOf(g.id).filter(i => !i.off).length, 0) }; }
    if (S.scene === 'pick' && S.pick) {
      const p = S.pick, pub = (g, full) => ({ id: g.id, t: g.t, color: g.color, card: g.card || g.title, title: full ? g.title : undefined }), g = p.gid && this.L.games.find(x => x.id === p.gid);
      base.pick = { pid: p.pid, step: p.step, rested: !!p.rested, prog: this.left('prog').length, mini: this.left('mini').length, kind: p.kind, list: ['prog', 'mini'].includes(p.step) ? this.left(p.step).map(x => pub(x, p.step === 'mini')) : undefined, game: g ? pub(g, true) : undefined };
    }
    if (S.scene === 'board') base.board = this.boardView();
    let rnd = null;
    if (c && S.scene === 'round') {
      const it = c.it;
      rnd = { rid: c.rid, t: it.t, game: c.game, n: c.n, of: c.of, phase: c.phase, ends: c.ends, dur: c.dur, done: Object.keys(c.phase === 'vote' || c.phase === 'voted' ? c.votes : c.ans) };
      if (c.phase !== 'intro') Object.assign(rnd, { q: it.q, photo: it.photo, opts: it.opts, unit: it.unit, delays: c.delays, target: it.t === 'clock' ? it.a : undefined });
      if (it.t === 'geo' && c.phase !== 'intro') { rnd.q = ''; if (!it.late || c.phase === 'reveal') rnd.note = it.name; }
      if (c.phase === 'one') { rnd.shown = c.shown; rnd.total = c.choices.length; }
      if (c.phase === 'reveal') rnd.res = c.res;
    }
    for (const [w, a] of this.socks()) {
      if (w === skip) continue;
      const o = { ...base };
      if (rnd) {
        o.round = { ...rnd };
        if (c.choices && c.phase !== 'reveal') o.round.choices = (c.phase === 'one' && a.role !== 'admin' ? c.choices.slice(0, c.shown) : c.choices).map(x => ({ id: x.id, v: x.v, mine: a.pid ? x.by.includes(a.pid) : undefined }));
        // Teckningar är tunga: varje anslutning får dem en gång per runda, sedan bara id
        if (c.it.t === 'draw' && (o.round.choices || o.round.res)) {
          const strip = l => l.map(({ v, ...x }) => x);
          if (a.art === c.rid) { if (o.round.choices) o.round.choices = strip(o.round.choices); if (o.round.res) o.round.res = { ...o.round.res, choices: strip(o.round.res.choices) }; }
          else if (a.pid || a.role) { a.art = c.rid; w.serializeAttachment(a); }
        }
        if (a.pid) { o.round.my = c.ans[a.pid]; o.round.vote = c.votes[a.pid]; }
      }
      if (a.role === 'tv') { o.code = S.code; o.tv = 1; }
      if (a.role === 'admin') {
        const nx = S.gid && !(S.done || []).includes(S.gid) && this.nextIn(S.gid);
        Object.assign(o, { code: S.code, stamp: this.stamp(), hist: S.hist.map(h => ({ rid: h.rid, iid: h.iid, title: h.title, q: h.q })), gone: Object.values(S.players).filter(p => p.gone).map(p => ({ id: p.id, name: p.name })), next: nx ? { id: nx.id } : null, cur: c ? c.phase : null, seen: !!S.seen, hasPick: !!S.pick, left: this.left('prog').length + this.left('mini').length, done: S.done || [], turns: S.turns || {}, gid: S.gid, canUndo: !!S.canUndo, canUndoL: !!S.canUndoL, iid: c?.iid, forced: !!c?.forced, canBack: this.bk.b.length > 0, fwd: this.bk.f.length, loses: this.loses(), owed: this.owed().map(g => g.pid), bd: !!S.gid && this.roundsOf(S.gid).length > 1, vote: c ? VOTE.has(c.it.t) : false,
          ans: c && S.scene === 'round' ? Object.fromEntries(Object.entries(c.ans).map(([p, x]) => [p, c.it.t === 'draw' ? { v: 1 } : { v: x.v, lat: x.lat, lng: x.lng }])) : {},
          ch: c?.choices && S.scene === 'round' ? c.choices.map(x => ({ id: x.id, by: x.by, truth: x.truth, votes: Object.keys(c.votes).filter(p => c.votes[p] === x.id) })) : null, tvs: this.socks().filter(([, x]) => x.role === 'tv').length });
      }
      if (a.pid || a.role) this.send(w, o);
    }
  }
}
