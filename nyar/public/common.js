/* Delat av spelarsida, TV och admin */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = n => Number(n).toLocaleString('sv-SE', { maximumFractionDigits: 3 });
const kmf = d => d < 1 ? Math.round(d * 1000) + ' m' : d < 10 ? d.toFixed(1).replace('.', ',') + ' km' : nf(Math.round(d)) + ' km';
const LS = { get(k, d) { try { const v = localStorage.getItem('tolv:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('tolv:' + k, JSON.stringify(v)); } catch (e) { } } };
const PAL = ['#17130e', '#ffffff', '#e8412f', '#ffc21a', '#2f6fed', '#1f9d55', '#ff7ab8', '#8a5a33'];
let S = null, CODE = '', skew = 0;
const now = () => S?.paused ? S.paused : Date.now() + skew;
const P = id => id === 'admin' ? { name: S.set.host, color: '#ffc93c', pts: 0 } : S.players.find(p => p.id === id) || { name: 'Borta', color: '#bbb', pts: 0 };
const pill = (id, x = '') => { const p = P(id); return `<span class="pill ${x}" style="background:${p.color}">${esc(p.name)}</span>`; };
const names = l => { const n = l.map(i => P(i).name); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' och ' + n.at(-1); };
const media = id => `/media/${id}?c=${encodeURIComponent(CODE)}`;
const sips = n => n + (n === 1 ? ' klunk' : ' klunkar');

const ART = { rid: '', m: {} };
function art(r) { if (r?.t !== 'draw') return; if (ART.rid !== r.rid) { ART.rid = r.rid; ART.m = {}; } for (const c of r.choices || r.res?.choices || []) { if (c.v) ART.m[c.id] = c.v; else c.v = ART.m[c.id] || []; } }

/* ---------- anslutning ---------- */
const Net = {
  ws: null, tries: 0, last: 0, stop: false,
  open(hello, on) {
    this.hello = hello; this.on = on; this.stop = false; clearTimeout(this.rt);
    const old = this.ws; this.ws = null; try { old?.close(); } catch (e) { }
    const ws = this.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    const slow = setTimeout(() => { if (ws === this.ws && ws.readyState === 0) this.open(this.hello, this.on); }, 7000);
    ws.onopen = () => { clearTimeout(slow); this.tries = 0; this.last = Date.now(); ws.send(JSON.stringify(this.hello())); };
    ws.onmessage = e => {
      if (ws !== this.ws) return; this.last = Date.now(); if (e.data === 'pong') return;
      const m = JSON.parse(e.data); $('.offline')?.remove();
      if (m.t === 's') { skew = m.now - Date.now(); art(m.round); S = m; }
      if (m.t === 'err') toast(m.m);
      on(m);
    };
    ws.onclose = () => { if (ws !== this.ws || this.stop) return; if (this.tries > 0 && !$('.offline')) document.body.insertAdjacentHTML('beforeend', '<div class="offline" role="status">Tappade kontakten. Ansluter igen…</div>'); this.rt = setTimeout(() => this.open(this.hello, this.on), Math.min(3000, 400 * 1.7 ** this.tries++)); };
  },
  send(o) { if (this.ws?.readyState === 1) { this.ws.send(JSON.stringify(o)); return true; } return false; },
  beat() { if (!this.ws || this.stop || this.ws.readyState > 1) return; if (Date.now() - this.last > 26000 && this.ws.readyState === 1) return this.open(this.hello, this.on); if (this.ws.readyState === 1) this.ws.send('ping'); }
};
setInterval(() => Net.beat(), 10000);
document.addEventListener('visibilitychange', () => { if (document.hidden || !Net.hello || Net.stop) return; awake(); const t = Date.now(); if (Net.ws?.readyState === 1) { Net.ws.send('ping'); setTimeout(() => { if (Net.last < t) Net.open(Net.hello, Net.on); }, 1500); } else Net.open(Net.hello, Net.on); });
async function awake() { try { await navigator.wakeLock?.request('screen'); } catch (e) { } }

let tt; function toast(m, btn, fn) { $('.toast')?.remove(); clearTimeout(tt); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.innerHTML = `<span>${esc(m)}</span>`; if (btn) { const b = document.createElement('button'); b.textContent = btn; b.onclick = () => { d.remove(); fn(); }; d.append(b); } document.body.append(d); tt = setTimeout(() => d.remove(), btn ? 9000 : 3500); }
function zoom(src) { const d = document.createElement('div'); d.className = 'lbx'; d.innerHTML = `<img src="${src}" alt="Bilden i helskärm">`; d.onclick = () => d.remove(); document.body.append(d); }
document.addEventListener('click', e => { const p = e.target.closest('img.photo'); if (p && !document.body.classList.contains('tv')) zoom(p.src); });

/* ---------- tidskula ---------- */
const ballHTML = '<div class="ball hide" id="ball" role="timer"><i></i><b></b></div>';
function drawBall(vert) {
  const el = $('#ball'), r = S?.scene === 'round' && S.round; if (!el) return; const on = r && r.ends && ['open', 'vote'].includes(r.phase);
  el.classList.toggle('hide', !on); if (!on) return;
  const left = Math.max(0, r.ends - now()), f = 1 - Math.min(1, left / r.dur), b = el.lastElementChild;
  const t = vert ? `translateY(${f * (el.clientHeight - b.offsetHeight)}px)` : `translateX(${f * (el.clientWidth - b.offsetWidth)}px)`;
  b.style.transform = t; b.style.setProperty('--t', t); const s = Math.ceil(left / 1000); if (b.textContent !== String(s)) b.textContent = s; el.classList.toggle('low', left < 6000 && left > 0 && !S.paused); return left;
}

/* ---------- karta ---------- */
// Kartor utan nyckel. CARTO togs bort 2026-12-30: den svarar 200 med en bild där det står "API key required".
const BASES = [['https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin', attribution: '&copy; OpenStreetMap' }], ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: '&copy; Esri' }]];
function mkMap(el, view = [[52, 10], 3], sw = true) {
  const m = L.map(el, { worldCopyJump: true, minZoom: 1, zoomSnap: .5 }).setView(...view);
  let lay; const use = k => { if (lay) m.removeLayer(lay); let ok = 0, bad = 0; lay = L.tileLayer(...BASES[k]); lay.on('tileload', () => { if (!ok++) LS.set('karta', k); }); lay.on('tileerror', () => { if (!ok && ++bad >= 4 && k + 1 < BASES.length) use(k + 1); }); lay.addTo(m).bringToBack(); };
  use(Math.min(+LS.get('karta', 0) || 0, BASES.length - 1));
  if (sw) { const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: '&copy; Esri' }); const C = L.Control.extend({ onAdd() { const b = L.DomUtil.create('button', 'mapsw'); b.type = 'button'; b.textContent = 'Satellit'; L.DomEvent.disableClickPropagation(b); b.onclick = () => { const on = m.hasLayer(sat); on ? m.removeLayer(sat) : sat.addTo(m); b.textContent = on ? 'Satellit' : 'Karta'; }; return b; } }); new C({ position: 'topright' }).addTo(m); }
  setTimeout(() => m._mapPane && m.invalidateSize(), 60); return m;
}
const pin = (lat, lng, c, label, act) => L.marker([lat, lng], { interactive: false, zIndexOffset: act ? 1000 : 0, icon: L.divIcon({ className: '', iconSize: [0, 0], iconAnchor: act ? [13, 13] : [9, 9], html: `<div class="mk${act ? ' act' : ''}"><i style="${act ? '' : 'background:' + c}"></i>${label ? `<span>${esc(label)}</span>` : ''}</div>` }) });
const wrapLng = l => ((l + 540) % 360 + 360) % 360 - 180;
function geoReveal(el, res) {
  const m = mkMap(el, undefined, false), a = res.a, pts = [[a.lat, a.lng]];
  for (const r of res.rows) { if (r.lat == null) continue; let g = r.lng; while (g - a.lng > 180) g -= 360; while (a.lng - g > 180) g += 360; const p = P(r.pid); L.polyline([[r.lat, g], [a.lat, a.lng]], { color: '#17130e', weight: 3, dashArray: '4 7', interactive: false }).addTo(m); pin(r.lat, g, p.color, p.name).addTo(m); pts.push([r.lat, g]); }
  pin(a.lat, a.lng, '', a.name || 'Här', true).addTo(m); setTimeout(() => { if (!m._mapPane) return; m.invalidateSize(); m.fitBounds(pts, { animate: false, padding: [46, 46], maxZoom: 14 }); }, 90); return m;
}

/* ---------- ritningar ---------- */
function paint(cv, st) {
  const W = cv.width, x = cv.getContext('2d'), k = W / 1000; x.fillStyle = '#fff6e4'; x.fillRect(0, 0, W, W); x.lineCap = x.lineJoin = 'round';
  for (const s of st) { x.strokeStyle = PAL[s.c] || PAL[0]; x.lineWidth = s.w * k; x.beginPath(); const p = s.p; x.moveTo(p[0] * k, p[1] * k); if (p.length === 2) x.lineTo(p[0] * k + .1, p[1] * k); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i] * k, p[i + 1] * k); x.stroke(); }
}
function mountDrawings(root, list) { $$('canvas.ritad[data-i]', root).forEach(c => { c.width = c.height = 600; paint(c, list[+c.dataset.i].v); }); }

/* ---------- skrivrundor: svaret instoppat i meningen ---------- */
const Cap = s => { s = String(s ?? ''); return s && s[0].toLocaleUpperCase('sv') + s.slice(1); };
const gap = q => /_{3,}/.test(q || '');
const fillIn = (q, v) => gap(q) ? esc(q).replace(/_{3,}/, () => `<mark>${esc(v)}</mark>`) : `<small>${esc(q)}</small><mark>${esc(v)}</mark>`;

/* ---------- ställning & resultat ---------- */
function standHTML(me, before) {
  return '<ol class="stand">' + S.players.map(p => { const d = before && before[p.id] ? before[p.id] - p.rank : 0; return `<li class="${p.id === me ? 'me' : ''}"><span class="r">${p.rank}</span><span><span class="pill" style="background:${p.color}">${esc(p.name)}</span>${d ? ` <span class="up">${d > 0 ? '▲ ' + d : '▼ ' + -d}</span>` : ''}${p.on ? '' : ' <span class="up">offline</span>'}</span><span class="p">${nf(p.pts)}</span></li>`; }).join('') + '</ol>';
}
function what(r, res) {
  if (r.v == null && r.km == null && r.n == null && r.fool == null && !r.ok) return ['bluff', 'write', 'draw'].includes(res.t) ? '' : 'inget svar';
  switch (res.t) {
    case 'geo': return kmf(r.km) + ' bort'; case 'near': return nf(r.v) + (r.d ? ` (${nf(r.d)} fel)` : ' – prick!'); case 'tap': return `${r.v} tryck, ${r.v * 3} meter`; case 'snake': return r.v + (r.v === 1 ? ' korv' : ' korvar'); case 'flap': return r.v + (r.v === 1 ? ' flaska' : ' flaskor'); case 'react': return r.v + ' ms';
    case 'clock': return (r.v / 1000).toFixed(2).replace('.', ',') + ' s'; case 'stroop': return r.v + ' rätt'; case 'quiz': return r.ok ? 'rätt' : 'fel'; case 'who': return 'röstade på ' + P(r.v).name;
    case 'bluff': return [r.ok && 'hittade sanningen', r.fool && 'lurade ' + r.fool].filter(Boolean).join(', '); case 'write': case 'draw': return r.n + (r.n === 1 ? ' röst' : ' röster');
  } return '';
}
const rowsHTML = (res, me, max = 99) => '<ol class="stand">' + res.rows.filter(r => S.players.some(p => p.id === r.pid)).slice(0, max).map(r => `<li class="${r.pid === me ? 'me' : ''}"><span class="r">${res.rows.filter(x => x.pts > r.pts).length + 1}</span><span>${pill(r.pid)}<small>${esc(what(r, res))}</small></span><span class="p">+${nf(r.pts)}</span></li>`).join('') + '</ol>';
const isP = i => i === 'admin' || S.players.some(p => p.id === i);
const pills = l => l.map(i => pill(i)).join(' ');
// Vem som vann, vem som kom sist och vart klunkarna tar vägen
function vlHTML(res) {
  const L = [], sip = res.sip || { lose: [], give: [] }, row = (k, who, txt, c = '') => L.push(`<div class="vl ${c}"><small>${k}</small><div>${who}</div>${txt ? `<b>${txt}</b>` : ''}</div>`);
  if (res.t === 'who') { for (const x of sip.lose.filter(x => isP(x.pid))) row(x.n + (x.n === 1 ? ' röst' : ' röster'), pill(x.pid), 'Dricker ' + sips(x.n)); return L.join(''); }
  for (const w of (res.win || []).filter(isP)) { const g = sip.give.find(x => x.pid === w); row('Vann', pill(w), !g || g.to === '-' ? '' : g.to ? `Gav ${pill(g.to)} ${sips(g.n)}` : `Ska dela ut ${sips(g.n)}`, g?.to && g.to !== '-' ? 'gav' : ''); }
  const l = (res.last || []).filter(isP); if (l.length) row((res.win || []).length ? 'Sist' : 'Ingen fick poäng', pills(l), sip.lose.length ? `Dricker ${sips(sip.lose[0].n)}${l.length > 1 ? ' var' : ''}` : '');
  return L.join('');
}
// Vilka vinnaren kan ge till: alla andra, och den som håller i spelet
const targets = me => [...S.players.filter(p => p.id !== me), ...(S.players.some(p => p.name.toLowerCase() === S.set.host.toLowerCase()) ? [] : [{ id: 'admin', name: S.set.host + ' (admin)', color: '#ffc93c' }])];
const giveHTML = me => `<div class="two">${targets(me).map(p => `<button data-give="${me}" data-to="${p.id}" style="background:${p.color};color:#17130e;box-shadow:0 0 0 2px #17130e">${esc(p.name)}</button>`).join('')}</div>`;
// Helskärm för den som ska dricka
function skal(n, why) { $('.skal')?.remove(); const d = document.createElement('div'); d.className = 'skal'; d.innerHTML = `<div><p>${esc(why)}</p><div class="dela num huge">${n}</div><h2>${n === 1 ? 'klunk till dig' : 'klunkar till dig'}</h2><button>Skål!</button></div>`; $('button', d).onclick = () => d.remove(); document.body.append(d); navigator.vibrate?.([120, 60, 120, 60, 300]); }
// Säger till en gång per klunk: egen klunk i helskärm, andras i en rad längst ner
const told = new Set(LS.get('skal', [])); function tell(r, me) {
  const sip = r.res.sip; if (!sip) return; const once = k => { k = r.rid + k; if (told.has(k)) return false; told.add(k); LS.set('skal', [...told].slice(-40)); return true; };
  const l = sip.lose.find(x => x.pid === me); if (l && once('l')) skal(l.n, r.res.t === 'who' ? (l.n === 1 ? 'Du fick en röst' : `Du fick ${l.n} röster`) : 'Du kom sist');
  for (const g of sip.give) if (g.to && g.to !== '-' && once('g' + g.pid)) { if (g.to === me) skal(g.n, P(g.pid).name + ' gav dig'); else if (g.pid !== me) toast(`${P(g.pid).name} gav ${P(g.to).name} ${sips(g.n)}.`); }
}
const boardRows = (b, me) => '<ol class="stand">' + b.rows.map(r => `<li class="${r.pid === me ? 'me' : ''}"><span class="r">${b.rows.filter(x => x.pts > r.pts).length + 1}</span><span>${pill(r.pid)}${S.set.drink ? `<small>${r.sips ? sips(r.sips) : 'inga klunkar'}</small>` : ''}</span><span class="p">${nf(r.pts)} p</span></li>`).join('') + '</ol>';
const boardHead = b => b.win.length ? `<div class="podd"><div class="vinn"><small>${b.win.length > 1 ? 'Delad seger' : 'Vann'}</small><b class="dela">${esc(names(b.win))}</b></div><div class="sist"><small>Sist</small><b class="dela">${esc(names(b.last))}</b></div></div>` : '<p>Alla slutade lika.</p>';

/* ---------- nedräkning & konfetti ---------- */
function cd(ms) { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), z = n => String(n).padStart(2, '0'); return (h ? h + ':' : '') + z(Math.floor(s / 60) % 60) + ':' + z(s % 60); }
const toMid = () => S.set.midnight - (Date.now() + skew);
let fxOn = 0; const noFx = () => { fxOn++; const c = $('#fx'); c?.getContext('2d').clearRect(0, 0, c.width, c.height); }; function confetti(ms = 4000) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; let c = $('#fx'); if (!c) { c = document.createElement('canvas'); c.id = 'fx'; document.body.append(c); }
  const W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d'), end = performance.now() + ms, C = ['#ffc93c', '#ff6a5c', '#7da2ff', '#35d07f', '#ff7ab8', '#fff6e4'], me = ++fxOn; let q = [];
  let last = performance.now(); (function f(t) { if (me !== fxOn) return; const dt = Math.min(40, t - last) / 16; last = t; if (t < end) for (let i = 0; i < (W < 700 ? 1 : 3); i++) q.push({ x: Math.random() * W, y: -20, r: 5 + Math.random() * 8, v: 2 + Math.random() * 4, a: Math.random() * 6, s: (Math.random() - .5) * .2, c: C[Math.random() * 6 | 0] }); x.clearRect(0, 0, W, H); q = q.filter(p => p.y < H + 20); for (const p of q) { p.y += p.v * dt; p.a += p.s * dt; p.x += Math.sin(p.a) * 1.2 * dt; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r, -p.r / 3, p.r * 2, p.r * .7); x.restore(); } if (q.length || t < end) requestAnimationFrame(f); else x.clearRect(0, 0, W, H); })(last);
}
function midnightHTML() { const l = toMid(); return l > 0 ? `<p class="mute">Kvar av 2026</p><div class="dela mid num" id="mid">${l < 60000 ? Math.ceil(l / 1000) : cd(l)}</div>`.replace('mid num', l >= 3600000 ? 'mid num lang' : l >= 60000 ? 'mid num kort' : 'mid num') : `<div class="dela mid2" id="mid">Gott nytt 2027!</div>`; }
function theme() { const r = S?.scene === 'round' && S.round; const c = r ? r.game.color : flowColor(); document.body.classList.toggle('col', !!c); document.body.style.setProperty('--g', c || '#17130e'); $('meta[name=theme-color]')?.setAttribute('content', c || '#17130e'); }
