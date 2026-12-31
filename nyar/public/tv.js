CODE = location.hash.slice(1).toUpperCase(); const main = $('#main'); let key = '', map = null, live = null, ac = null, was = null, lastS = -1;
const ARC = ['tap', 'clock', 'react', 'stroop', 'snake', 'flap']; const set = (h, c = '') => { main.className = c; main.innerHTML = h; };
const beep = (f, d = .12, at = 0, type = 'triangle', v = .18) => { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); };
$('#snd').onclick = e => { ac = new AudioContext(); beep(660); beep(880, .2, .12); e.target.remove(); awake(); document.documentElement.requestFullscreen?.().catch(() => { }); };
function on(m) { if (m.t === 'deny') { Net.stop = true; key = ''; $('#foot').innerHTML = ''; return set('<h1 class="big">Fel länk</h1><p class="lead">Öppna TV-länken från adminpanelen igen.</p>', 'mitt'); } if (m.t === 's') render(); }
function render() {
  theme(); const r = S.scene === 'round' ? S.round : null; $('.paus')?.remove(); if (S.paused && r) document.body.insertAdjacentHTML('beforeend', '<div class="paus"><div class="dela big">Paus</div><p class="lead">Tiden är stoppad och poängen är sparade.</p></div>');
  const k = S.scene + (r ? r.rid + r.phase + (r.shown || '') : '') + (S.show ? S.show.i : '') + (S.pick ? [S.pick.pid, S.pick.step, S.pick.game?.id] : ''); if (k !== key) { const first = !key; key = k; live = null; map?.remove(); map = null; noFx(); build(r); fit(); setTimeout(fit, 250); if (!first && r) { if (r.phase === 'open') { beep(520); beep(780, .18, .1); } if (r.phase === 'closed' || r.phase === 'voted') beep(200, .5, 0, 'sawtooth', .1); if (r.phase === 'reveal') [523, 659, 784, 1047].forEach((f, i) => beep(f, .3, i * .1)); } }
  live?.(); const f = $('#foot'); if (r && ['open', 'vote'].includes(r.phase)) f.innerHTML = S.players.length > 12 ? `<b style="font-size:1.7rem">${r.done.length} av ${S.players.filter(p => p.on || r.done.includes(p.id)).length} har svarat</b>` : S.players.filter(p => p.on || r.done.includes(p.id)).map(p => pill(p.id, r.done.includes(p.id) ? '' : 'dim')).join('') + '<span class="mute">Ifylld = har svarat</span>'; else f.innerHTML = '';
}
const standCols = b => `<div class="cols"><div>${standHTML(null, b)}</div></div>`;
function fixCols() { const n = S.players.length; $$('.cols .stand').forEach(o => { if (n < 7) o.style.gridAutoFlow = 'row', o.style.gridTemplateColumns = '1fr'; else o.style.gridTemplateRows = `repeat(${Math.ceil(n / 2)},auto)`; }); }
// Krymper det som inte får plats, så att inget svar klipps bort oavsett antal spelare
function fit() {
  const box = e => { let z = 1; e.style.zoom = 1; const lim = innerHeight - parseFloat(getComputedStyle(main).paddingBottom); const low = () => Math.max(0, ...[...e.children].map(c => c.getBoundingClientRect().bottom)); while (low() > lim + 2 && z > .36) { z -= .04; e.style.zoom = z; } };
  const sp = $('.split'); if (sp) [...sp.children].filter(e => e.classList.contains('stack')).forEach(box); else if ($('.ch')) box($('.ch')); else if ($('.cols')) box($('.cols'));
}
const ph = r => `<img class="fit" src="${media(r.photo)}" alt="">`;
function build(r) {
  if (S.scene === 'lobby') {
    const u = location.origin + '/#' + S.code, q = qrcode(0, 'M'); q.addData(u); q.make();
    set(`<div class="join"><div class="qr">${q.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div><div class="stack" style="gap:1.6rem"><h1 class="big">Tolvslaget</h1><p class="lead">Skanna koden med mobilen, eller gå till <b>${esc(location.host)}</b> och skriv:</p><div class="dela kod">${esc(S.code)}</div><div class="pills" id="pl"></div><p class="mute lead">Kvar av 2026: <b class="num" id="cd2"></b></p></div></div>`, 'mitt'); live = () => $('#pl').innerHTML = S.players.filter(p => p.on).map(p => pill(p.id)).join('') || '<span class="mute">Ingen har gått med än.</span>'; return;
  }
  if (S.scene === 'show') { set(slideHTML()); countUp(main); beep(392 + S.show.i * 55, .25); return; }
  if (S.scene === 'break') { set(`<div class="join"><div style="width:24vw"><svg class="pic" viewBox="0 0 100 100">${PIC.paus}</svg></div><div class="stack" style="gap:1.6rem"><h1 class="big">Paus</h1><p class="lead">Poängen är sparade. Vi fortsätter precis där vi var.</p><p class="lead mute">Kvar av 2026: <b class="num" id="cd2"></b></p></div></div>`, 'mitt'); return; }
  if (S.scene === 'pick') {
    const p = S.pick; if (p.step === 'who') return set('<h1 class="big">Vem får välja?</h1><p class="lead">En av er får strax bestämma åt alla. Se oskyldig ut.</p>', 'mitt');
    beep(p.step === 'read' ? 784 : 587, .25); if (p.step === 'read') return set(`${readHTML()}<p class="lead">Lyssna nu. Det här läses högt.</p>`, 'mitt');
    set(`<div class="row"><span class="pill" style="background:${P(p.pid).color};font-size:2.6rem">${esc(P(p.pid).name)}</span><h1 style="font-size:2.8rem">${{ kind: 'bestämmer!', prog: 'väljer kort', mini: 'väljer minigame' }[p.step]}</h1></div>${pickHTML(false)}`); return;
  }
  if (S.scene === 'board') { const b = S.board; set(`<h1 class="q">${esc(b.title)} är klart</h1><div class="${b.rows.length > 7 ? 'tatt' : ''}">${boardHead(b)}</div><div class="split"><div class="stack" style="align-content:start"><p class="mute">Resultat i spelet</p>${boardRows(b)}</div><div class="stack" style="align-content:start"><p class="mute">Ställning totalt</p>${standHTML()}</div></div>`); confetti(5000); [523, 659, 784, 1047].forEach((f, i) => beep(f, .4, i * .12)); return; }
  if (S.scene === 'score') { set('<h1 class="big" style="font-size:4.4rem">Ställning</h1><div id="st"></div>'); live = () => { $('#st').innerHTML = standCols(); fixCols(); fit(); }; return; }
  if (S.scene === 'midnight') return set(`<div id="mw">${midnightHTML()}</div>`, 'mitt nat');
  if (S.scene === 'end') { const w = S.players.filter(p => p.rank === 1); set(`<p class="lead mute">${w.length > 1 ? 'Delad seger' : 'Kvällens vinnare'}</p><h1 class="big">${esc(names(w.map(p => p.id)))}</h1>${standCols()}`); fixCols(); confetti(15000); return; }
  const G = r.game, qh = r.q ? `<h1 class="q">${esc(r.q)}</h1>` : `<h1 class="q">${esc(G.title)}</h1>`, no = `<p class="mute">${esc(G.title)}${r.of > 1 ? `, ${r.n} av ${r.of}` : ''}</p>`;
  if (r.phase === 'intro') return set(`<h1 class="big">${esc(G.title)}</h1><p class="lead">${esc(G.how)}</p>`, 'mitt');
  if (r.phase === 'reveal') return reveal(r, qh, no);
  if (r.t === 'geo') return set(`${no}${r.note ? `<h1 style="font-size:3rem">${esc(r.note)}</h1>` : ''}<div style="flex:1;min-height:0">${ph(r)}</div>`);
  if (r.phase === 'one') {
    const l = r.choices, one = `<div class="one">${r.photo && !gap(r.q) ? `<mark>${esc(Cap(l.at(-1).v))}</mark>` : fillIn(r.q, l.at(-1).v)}</div>`, prev = l.length > 1 ? `<div class="pills">${l.slice(0, -1).map(x => `<span class="pill" style="background:#fff6e4">${esc(Cap(x.v))}</span>`).join('')}</div>` : ''; beep(180, .25, 0, 'sawtooth', .08); beep(620, .2, .5);
    return set(`<p class="mute">${esc(G.title)}, svar ${r.shown} av ${r.total}</p>${r.photo ? `<div class="split"><div>${ph(r)}</div><div class="stack" style="align-content:center">${one}${prev}</div></div>` : one + prev}`, r.photo ? '' : 'mitt');
  }
  const pics = (r.phase === 'vote' || r.phase === 'voted') && r.t === 'draw';
  let body = ''; if (r.t === 'quiz') body = `<div class="opt">${r.opts.map(o => `<div>${esc(o)}</div>`).join('')}</div>`;
  else if (pics) body = gallery(r.choices); else if (r.choices) body = `<div class="ch ${r.choices.length > 5 && !r.photo ? 'm' : ''}">${r.choices.map(c => `<div>${esc(Cap(c.v))}</div>`).join('')}</div>`;
  else body = `<p class="lead">${{ closed: 'Alla svar är inne. Håll i er.' }[r.phase] || (ARC.includes(r.t) ? G.how : 'Svara i mobilen.')}</p>`; if (ARC.includes(r.t)) return set(`<div class="join"><div class="wob" style="width:24vw">${picOf({ t: r.t })}</div><div class="stack" style="gap:1.6rem"><h1 class="big">${esc(G.title)}</h1>${body}</div></div>`, 'mitt');
  set(r.photo ? `${no}<div class="split"><div>${ph(r)}</div><div class="stack" style="align-content:center">${qh}${body}</div></div>` : `${no}${qh}${body}`, pics || r.photo ? '' : 'mitt'); if (pics) mountDrawings(main, r.choices);
}
function gallery(l, res) { const n = l.length, W = innerWidth * .84, H = innerHeight * (res ? .52 : .6), cap = res ? 50 : 0; let best = 1, bs = 0; for (let c = 1; c <= n; c++) { const s = Math.min(W / c, H / Math.ceil(n / c) - cap); if (s > bs) bs = s, best = c; } return `<div class="gal" style="grid-template-columns:repeat(${best},${Math.floor(bs - 20)}px)">${l.map((c, i) => `<div><canvas class="ritad" data-i="${i}"></canvas>${res ? `<div class="row" style="margin-top:.4rem">${pill(c.by[0])}<b>${c.votes.length}</b></div>` : ''}</div>`).join('')}</div>`; }
function reveal(r, qh, no) {
  let kh = null; live = () => { const e = $('#kl'), h = vlHTML(S.round.res); if (e && h !== kh) { if (kh) beep(880, .25); kh = h; e.innerHTML = h; e.classList.toggle('hide', !h); fit(); } tell(S.round, null); };
  const res = r.res, D = '<div class="drick" id="kl"></div>', F = res.fact ? `<p class="lead">${esc(res.fact)}</p>` : '', n = S.players.length, list = '<p class="mute">Rundans poäng</p>' + rowsHTML(res, null, n > 10 ? 8 : 10) + (n > 10 ? '<p class="mute">Resten ser sin placering i mobilen.</p>' : '');
  if (r.t === 'geo') { set(`<div class="split"><div class="map" id="map" style="height:100%"></div><div class="stack" style="align-content:start;overflow:hidden">${r.note ? `<h1 style="font-size:2.6rem">${esc(r.note)}</h1>` : ''}<img src="${media(r.photo)}" alt="" style="height:15rem;max-width:100%;object-fit:contain;justify-self:start;border-radius:1rem">${D}${list}</div></div>`); map = geoReveal($('#map'), res); return; }
  let L = '';
  if (r.t === 'quiz') L = `<div class="opt" style="grid-template-columns:1fr">${r.opts.map((o, i) => `<div class="${i === res.a ? 'ratt' : 'fel'}" style="min-height:0;padding:1rem 1.4rem">${esc(o)}<div class="pills">${res.count[i].map(p => pill(p)).join('')}</div></div>`).join('')}</div>`;
  else if (r.t === 'near') L = `<p class="mute">Rätt svar</p><div class="dela" style="font-size:5.4rem">${nf(res.a)}</div><p class="lead">${esc(res.unit || '')}</p>`;
  else if (r.t === 'who') L = `<div class="ch">${Object.entries(res.votes).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([p, n]) => `<div class="${res.top.includes(p) ? 'true' : ''}">${pill(p)} ${n} ${n === 1 ? 'röst' : 'röster'}</div>`).join('') || '<div>Ingen röstade.</div>'}</div>`;
  else if (r.t === 'bluff' || r.t === 'write') L = `<div class="ch">${res.choices.filter((c, i) => c.truth || i < 6).map(c => `<div class="${c.truth ? 'true' : ''}">${esc(Cap(c.v))}<div class="pills" style="display:inline-flex;margin-left:.8rem;vertical-align:middle">${c.truth ? '<span>Sant.</span>' : c.by.length ? c.by.map(p => pill(p)).join('') : '<span>Spelets egen lögn.</span>'}<span>${c.votes.length} ${c.votes.length === 1 ? 'röst' : 'röster'}</span></div></div>`).join('')}${res.choices.length > 7 ? '<p>Alla svar finns i mobilen.</p>' : ''}</div>`;
  else if (r.t === 'draw') { set(`${qh}${gallery(res.choices, 1)}${D}`); mountDrawings(main, res.choices); return; }
  else return set(`<div class="row"><div style="width:8rem">${picOf({ t: r.t })}</div><h1 class="q">${esc(r.game.title)}</h1></div>${D}<div class="lane ch">${res.rows.filter(x => S.players.some(p => p.id === x.pid)).slice(0, 10).map((x, i) => `<div style="--c:${P(x.pid).color};--w:${Math.max(3, x.pts / 10)}%;--i:${i}"><i></i><span><b>${esc(P(x.pid).name)}</b><b>${esc(what(x, res))}${x.pts ? `, +${nf(x.pts)}` : ''}</b></span></div>`).join('')}</div>`);
  set(`${no}${qh}<div class="split"><div class="stack" style="align-content:start;overflow:hidden">${r.photo ? `<div style="height:16rem">${ph(r)}</div>` : ''}${L}${F}</div><div class="stack" style="align-content:start;overflow:hidden">${D}${list}</div></div>`);
}
setInterval(() => {
  if (!S) return; const l = drawBall(true), s = Math.ceil((l || 0) / 1000); if (l != null && s !== lastS && s > 0 && s <= 5 && !S.paused) beep(s === 1 ? 990 : 740, .08); lastS = s;
  if ($('#cd2')) $('#cd2').textContent = toMid() > 0 ? cd(toMid()) : 'inget alls';
  if (S.scene === 'midnight') { const p = toMid() > 0, h = midnightHTML(); if ($('#mw') && $('#mw').innerHTML !== h) { $('#mw').innerHTML = h; if (p && toMid() < 11000) beep(440, .2); } if (was === true && !p) { confetti(120000);[523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, .6, i * .12)); } was = p; }
}, 200);
Net.open(() => ({ t: 'tv', code: CODE }), on);
