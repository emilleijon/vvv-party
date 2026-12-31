let KEY = location.hash.slice(1) || LS.get('akey', ''), LIB = { games: [], items: [], trash: 0, secs: {} }, tab = 'styr', openG = null, facit = LS.get('facit', false), sureT = {};
const TN = { geo: 'Bild på karta', quiz: 'Flerval', near: 'Närmast vinner', bluff: 'Bluff', who: 'Rösta på en person', write: 'Skriv och rösta', draw: 'Rita och rösta', tap: 'Trycktävling', react: 'Reflextest', clock: 'Känn klockan', stroop: 'Färgkaos', snake: 'Arkadspel', flap: 'Arkadspel' };
const MINI = ['tap', 'react', 'stroop', 'snake', 'flap'], v = $('#v'), a = (op, x = {}) => { if (!Net.send({ t: 'a', op, ...x })) toast('Inte ansluten just nu.'); };
const G = id => LIB.games.find(g => g.id === id), I = id => LIB.items.find(i => i.id === id), plink = () => location.origin + '/#' + S.code, tvl = () => location.origin + '/tv#' + S.code;
const label = i => i.t === 'geo' ? (facit ? i.name || 'Utan namn' : 'Bild') : i.q || (i.t === 'clock' ? `Stoppa på ${i.a} sekunder` : TN[i.t]);
const played = () => new Set(S.hist.map(h => h.iid));
// Allt som slänger något kräver två tryck på samma knapp
function sure(b, txt, fn) { const k = b.dataset.k || b.id; if (sureT[k] && Date.now() - sureT[k] < 4000) { delete sureT[k]; return fn(); } sureT[k] = Date.now(); const o = b.textContent; b.textContent = txt; setTimeout(() => { if (b.isConnected && b.textContent === txt) b.textContent = o; }, 4000); }
function login(m) { Net.stop = true; $('#nav').classList.add('hide'); $('#dock').classList.add('hide'); v.innerHTML = `<h1 style="font-size:34px">Admin</h1><p class="mute">${esc(m || 'Klistra in adminnyckeln, alltså det som står efter # i din adminlänk.')}</p><form class="stack" id="lf"><input id="ak" type="password" autocomplete="off" aria-label="Adminnyckel"><button class="pri">Öppna</button></form>`; $('#lf').onsubmit = e => { e.preventDefault(); KEY = $('#ak').value.trim().split('#').pop(); go(); }; }
const go = () => Net.open(() => ({ t: 'admin', key: KEY }), m => {
  if (m.t === 'deny') { LS.set('akey', ''); return login(m.m); }
  if (m.t === 'lib') { LIB = m; LS.set('akey', KEY); if (location.hash) history.replaceState(null, '', '/admin'); if (S) draw(); }
  if (m.t === 's') { CODE = S.code; draw(); }
  if (m.t === 'imported') toast(`Klart, ${m.n} rundor inlästa.`);
  if (m.t === 'saved') { saved?.(m.id); saved = null; }
  if (m.t === 'err') { const b = $('#dlg [type=submit]'); if (b) b.disabled = false; }
}); let saved = null;

function draw() {
  $('#nav').classList.remove('hide'); $('#dock').classList.remove('hide');
  $('#nav').innerHTML = [['styr', 'Styr'], ['prog', 'Program'], ['folk', 'Spelare'], ['ovr', 'Mer']].map(([k, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('');
  if (!v.contains(document.activeElement) || !['INPUT', 'SELECT'].includes(document.activeElement.tagName)) ({ styr, prog, folk, ovr })[tab]();
  dock();
}
function step() {
  const r = S.round, nx = S.next && I(S.next.id), pk = S.pick;
  if (S.scene === 'show') return [S.show.i < S.show.n - 1 ? 'Nästa sida' : 'Välj vem som börjar', 1];
  if (S.scene === 'break') return ['Fortsätt kvällen', 1];
  if (pk) return pk.step === 'who' ? ['Slumpa en spelare', S.players.some(p => p.on) ? 1 : 0] : pk.step === 'read' ? [`Starta ${pk.game.title}`, 1] : [`Väntar på ${P(pk.pid).name}`, 0];
  if (S.paused) return ['Fortsätt spela', () => S.scene === 'round' ? a('resume') : a('back')];
  if (S.scene !== 'round' && S.cur && S.cur !== 'reveal') return ['Tillbaka till rundan', () => a('back')];
  if (r) {
    if (r.phase === 'intro') return ['Kör!', 1]; if (r.phase === 'open') return S.forced ? ['Stänger…', 0] : ['Stäng svaren', 1]; if (r.phase === 'vote') return S.forced ? ['Stänger…', 0] : ['Stäng röstningen', 1];
    if (r.phase === 'closed') return [r.t === 'write' ? 'Visa första svaret' : S.vote ? 'Till röstningen' : 'Avslöja', 1]; if (r.phase === 'one') return r.shown < r.total ? [`Visa nästa svar (${r.shown} av ${r.total})`, 1] : ['Till röstningen', 1]; if (r.phase === 'voted') return ['Avslöja', 1]; if (r.phase === 'reveal') return nx ? ['Nästa', 1] : ['Blocket är slut. Visa ställningen', 1];
  }
  if (S.hasPick) return ['Tillbaka till valet', 1];
  if (nx) return [`Fortsätt med ${G(nx.g).title}`, 1]; if (!S.seen) return ['Starta kvällen', 1];
  return S.left ? ['Välj vem som bestämmer', 1] : S.scene === 'end' ? ['Allt är spelat', 0] : ['Kora vinnare', 1];
}
function dock() {
  const [t, f] = step(), b = $('#mainB'); b.textContent = t; b.disabled = f === 0; b.onclick = () => f === 1 ? a('next', { at: S.stamp }) : f && f();
  const r = S.round, s = [], live = r && r.phase !== 'reveal';
  if (r?.ends && !S.paused) s.push(['time', '+15 s']); if (live && !S.paused) s.push(['pause', 'Pausa']); if (S.cur && S.cur !== 'reveal') s.push(['skip', 'Hoppa över']);
  if (r?.phase === 'reveal' && S.next || S.scene === 'midnight' || S.scene === 'end') s.push(['score', 'Ställning']); if (S.scene === 'show') { if (S.show.i) s.push(['prevSlide', 'Förra sidan']); s.push(['pick', 'Hoppa över introt']); } if (S.scene === 'lobby' && S.seen) s.push(['show', 'Visa introt']);
  if (S.next && !live && !S.pick && ['round', 'score'].includes(S.scene)) s.push(['endb', 'Avsluta blocket']); if (S.pick && S.pick.step !== 'who') s.push(['pick', 'Byt spelare']); if (S.seen && !live && !['break', 'show', 'lobby', 'end'].includes(S.scene)) s.push(['break', 'Ta paus']);
  if (['score', 'end', 'midnight', 'break'].includes(S.scene)) s.push(['lobby', 'Väntrum']); if (!['midnight', 'show'].includes(S.scene)) s.push(['midnight', 'Nedräkning']); if (['score', 'midnight', 'break'].includes(S.scene) && S.hist.length && (S.left || S.scene !== 'score')) s.push(['end', 'Kora vinnare']);
  const h = s.map(([k, n]) => `<button class="sm" data-d="${k}" data-k="d${k}">${n}</button>`).join(''), el = $('#sub'); if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; }
}
$('#sub').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; const k = b.dataset.d; if (k === 'time') a('time', { s: 15 }); else if (['pause', 'show', 'pick', 'prevSlide'].includes(k)) a(k); else if (k === 'endb') a('pick', { end: 1 }); else if (k === 'skip') sure(b, 'Säker? Inga poäng', () => a('skip')); else if (k === 'end') sure(b, 'Visa vinnaren nu?', () => a('scene', { v: k })); else a('scene', { v: k }); };

function fac(i) { switch (i.t) { case 'geo': return i.name || 'Se kartan'; case 'quiz': return i.opts[i.a]; case 'near': return nf(i.a) + ' ' + (i.unit || ''); case 'bluff': return i.a; } return ''; }
const FN = { lobby: 'Väntrummet visas', score: 'Ställningen visas', midnight: 'Nedräkningen visas', end: 'Vinnaren visas', break: 'Paus' }, PN = { intro: 'Reglerna visas', open: 'Alla svarar', closed: 'Svaren är inne', one: 'Svaren visas ett i taget', vote: 'Alla röstar', voted: 'Rösterna är inne', reveal: 'Facit visas' };
// Intro och val: vad som visas, texten att läsa, och möjlighet att välja åt spelaren
function flow() {
  if (S.scene === 'show') { const [, f] = SL[S.show.k], [n, h, p] = f(S.show); return `<div class="now" style="--gc:${SL[S.show.k][0]};--gt:#17130e"><b>Intro, sida ${S.show.i + 1} av ${S.show.n}</b><h2>${n !== '' ? n + ' ' : ''}${esc(h)}</h2><p style="font-size:20px;font-weight:600">${esc(p)}</p></div>`; }
  const p = S.pick, l = S.players.filter(x => x.on);
  if (p.step === 'who') return `<div class="now"><h2>Vem får välja?</h2>${l.length ? `<p>Tryck på en spelare, eller slumpa. Slumpen tar den som har valt minst.</p><div class="opts2">${l.map(x => `<button data-x="choose" data-id="${x.id}" style="background:${x.color};color:#17130e">${esc(x.name)}${S.turns[x.id] ? `<small>har valt ${S.turns[x.id]} ggr</small>` : ''}</button>`).join('')}</div>` : '<p>Ingen spelare är ansluten.</p>'}</div>`;
  if (p.step === 'read') { const g = G(p.game.id); return `<div class="now" style="--gc:${g.color};--gt:#17130e"><b>Läs högt</b><h2>${esc(g.title)}</h2><p class="las">${esc(g.read || g.how)}</p><button class="sm" data-x="pv" data-id="back" style="justify-self:start">Välj något annat</button></div>`; }
  const o = p.step === 'kind' ? [p.prog && ['prog', `Program (${p.prog} kvar)`], p.mini && ['mini', `Minigame (${p.mini} kvar)`], !p.rested && ['paus', 'Paus']].filter(Boolean) : [...p.list.map(g => [g.id, G(g.id)?.title || g.card, p.step === 'prog' ? g.card : '']), ['back', 'Tillbaka']];
  return `<div class="now"><div class="row">${pill(p.pid)}<b>${{ kind: 'bestämmer nu', prog: 'väljer kort', mini: 'väljer minigame' }[p.step]}</b></div><p>Om mobilen krånglar kan du välja åt ${esc(P(p.pid).name)} här.</p><div class="svl">${o.map(([v, t, c]) => `<button data-x="pv" data-id="${v}" style="justify-content:flex-start;text-align:left;display:block"><b>${esc(t)}</b>${c ? `<small style="display:block;font-weight:500">”${esc(c)}”</small>` : ''}</button>`).join('')}</div></div>`;
}
function styr() {
  if (S.scene === 'show' || S.scene === 'pick') return put(flow());
  const r = S.round, it = r && I(S.iid), on = S.players.filter(p => p.on), F = it && fac(it), dbl = r && (r.t === 'quiz' || r.t === 'bluff' && ['vote', 'voted', 'reveal'].includes(r.phase)); let h = `<div class="now" style="${r ? `--gc:${r.game.color};--gt:#17130e` : ''}"><div class="row"><b class="grow">${S.paused ? 'Pausat' : r ? PN[r.phase] : FN[S.scene]}</b><b class="num" id="left"></b></div>`;
  if (r) { h += `<h2 class="q">${esc(r.game.title)}${r.of > 1 ? ` ${r.n}/${r.of}` : ''}</h2>${it?.q ? `<p style="font-size:19px;font-weight:700">${esc(it.q)}</p>` : ''}${it?.photo ? `<img class="photo" src="${media(it.photo)}" alt="Rundans bild">` : ''}`; h += svar(r, it); if (F && r.phase !== 'reveal') h += `<div class="row"><button class="sm" data-x="facit">${facit ? 'Dölj facit' : 'Visa facit'}</button>${facit && !dbl ? `<b>${esc(F)}</b>` : ''}</div>`;
    if (['open', 'vote'].includes(r.phase)) { const w = on.filter(p => !r.done.includes(p.id)); h += `<p><b>${on.length - w.length} av ${on.length}</b> klara.${w.length && w.length < 7 ? ' Väntar på ' + esc(names(w.map(p => p.id))) + '.' : ''}</p>`; }
    if (r.phase === 'reveal') h += `<p>${F && !dbl ? 'Rätt svar: <b>' + esc(F) + '</b>. ' : ''}${drinkText(r.res)}</p>`; }
  else h += `<p>${on.length} spelare anslutna${S.tvs ? ', TV:n är på' : ''}.</p>`;
  h += '</div>'; const L = S.hist.slice(-4).reverse(); if (L.length) h += `<div><h3 style="margin-bottom:6px">Spelade rundor</h3>${L.map(x => `<div class="it"><span>${esc(x.title)}${x.q && x.q !== x.title ? `<br><small class="mute">${esc(x.q)}</small>` : ''}</span><button class="sm" data-x="undoR" data-id="${x.rid}" data-k="u${x.rid}">Ångra</button></div>`).join('')}</div>`;
  put(h);
}
// Alternativen och vad var och en har svarat, uppdateras direkt när någon trycker
function svar(r, it) {
  if (!it) return ''; const A = Object.entries(S.ans || {}).filter(([p]) => S.players.some(x => x.id === p)), show = facit || r.phase === 'reveal', ps = l => l.filter(p => S.players.some(x => x.id === p)).map(p => pill(p)).join('');
  const box = (t, l, ok, extra = '') => `<div class="sv ${ok ? 'ok' : ''}"><div class="row"><b class="grow">${t}</b><b class="num">${l.length || ''}</b></div>${extra}${l.length ? `<div class="pills">${ps(l)}</div>` : ''}</div>`;
  if (r.t === 'quiz') return `<div class="svl">${it.opts.map((o, i) => box(esc(o) + (show && i === it.a ? ' (rätt)' : ''), A.filter(([, a]) => a.v === i).map(([p]) => p), show && i === it.a)).join('')}</div>`;
  if (r.phase === 'intro') return '';
  const ch = S.ch || (r.phase === 'reveal' && r.res.choices); if (ch) { const src = r.phase === 'reveal' ? r.res.choices : r.choices; return `<div class="svl">${ch.map((c, i) => { const x = src.find(y => y.id === c.id) || {}; return box(r.t === 'draw' ? `Teckning ${i + 1}` : (r.phase === 'one' && i === r.shown - 1 ? 'Visas nu: ' : '') + esc(Cap(x.v)), c.votes, show && c.truth, (r.t === 'draw' ? `<canvas class="ritad" data-i="${src.indexOf(x)}" style="max-width:150px"></canvas>` : '') + (show ? `<small>${c.truth ? 'Sant' : c.by.length ? (r.t === 'draw' ? 'Ritat av ' : 'Skrivet av ') + esc(names(c.by)) : 'Spelets egen lögn'}</small>` : '')); }).join('')}</div>`; }
  if (r.t === 'geo') return A.length ? '<div class="map" id="am" style="height:240px"></div>' : '';
  if (r.t === 'who') { const m = {}; for (const [p, a] of A) (m[a.v] ||= []).push(p); return `<div class="svl">${Object.entries(m).sort((x, y) => y[1].length - x[1].length).map(([w, l]) => box(esc(P(w).name), l)).join('')}</div>`; }
  const t = a => r.t === 'near' ? nf(a.v) + ' ' + esc(it.unit || '') : r.t === 'draw' ? 'har ritat klart' : ['bluff', 'write'].includes(r.t) ? esc(a.v) : esc(what({ v: a.v }, { t: r.t }));
  return A.length ? `<div class="svl">${A.map(([p, a]) => `<div class="sv row">${pill(p)}<b>${t(a)}</b></div>`).join('')}</div>` : '';
}
let am = null, lastH = ''; const put = h => {
  if (h === lastH && v.childElementCount) return; lastH = h; const y = scrollY; am?.remove(); am = null; v.innerHTML = h; scrollTo(0, y); const r = S.round, it = r && I(S.iid);
  if ($('#am')) { am = mkMap($('#am'), undefined, false); const pts = Object.entries(S.ans).filter(([, a]) => a.lat != null).map(([p, a]) => { pin(a.lat, a.lng, P(p).color, P(p).name).addTo(am); return [a.lat, a.lng]; }); if (it && (facit || r.phase === 'reveal')) { pin(it.lat, it.lng, '', it.name || 'Rätt plats', true).addTo(am); pts.push([it.lat, it.lng]); } const m = am; setTimeout(() => { if (m !== am) return; m.invalidateSize(); m.fitBounds(pts, { animate: false, padding: [40, 40], maxZoom: 13 }); }, 90); }
  if (r?.t === 'draw' && $('canvas.ritad', v)) mountDrawings(v, r.phase === 'reveal' ? r.res.choices : r.choices);
};
function prog() {
  const d = played(); put((LIB.trash ? `<button class="sm" data-x="undoDel" style="justify-self:start">Ångra senaste borttagningen</button>` : '') + ['prog', 'mini'].map(kd => { const gs = LIB.games.filter(g => (g.kind || 'prog') === kd); return `<h2>${kd === 'mini' ? 'Minigames' : 'Program'}</h2>` + gs.map((g, gi) => {
    const l = LIB.items.filter(i => i.g === g.id), act = l.filter(i => !i.off), left = act.filter(i => !d.has(i.id)), o = openG === g.id, one = MINI.includes(g.t);
    return `<div class="game"><div class="gh"><i style="background:${g.color}"></i><button class="t" data-x="fold" data-id="${g.id}" aria-expanded="${o}"><span class="dela" style="font-size:18px">${esc(g.title)}</span><small>${TN[g.t]}, ${!act.length ? (['geo', 'write'].includes(g.t) ? 'lägg till bilder' : 'tomt') : left.length === act.length ? act.length + (act.length === 1 ? ' runda' : ' rundor') : left.length ? left.length + ' av ' + act.length + ' kvar' : 'färdigspelat'}${S.done.includes(g.id) && left.length ? ', avslutat' : ''}</small></button><button class="sm pri" data-x="play" data-k="p${g.id}" data-id="${(left[0] || act[0] || {}).id || ''}" ${act.length ? '' : 'disabled'}>${left.length ? 'Starta' : 'Igen'}</button></div>${o ? `<div class="its">${l.map((i, n) => `<div class="it ${i.off ? 'off' : ''} ${d.has(i.id) ? 'don' : ''}"><button class="l" data-x="edit" data-id="${i.id}">${i.photo ? `<img loading="lazy" src="${media(i.photo)}" alt="">` : ''}<span>${esc(label(i))}${i.off ? ' (avstängd)' : d.has(i.id) ? ' (spelad)' : ''}</span></button><button class="sm" data-x="play" data-k="p${i.id}" data-id="${i.id}">Kör</button></div>`).join('')}<div class="row" style="padding-top:12px">${g.t === 'geo' ? `<label class="btn sm">Lägg till bilder<input type="file" accept="image/*" multiple data-up="${g.id}" class="hide"></label>` : one ? '' : `${g.t === 'write' ? `<label class="btn sm">Lägg till bilder<input type="file" accept="image/*" multiple data-up="${g.id}" class="hide"></label>` : ''}<button class="sm" data-x="add" data-id="${g.id}">Lägg till fråga</button>`}<button class="sm" data-x="gup" data-id="${g.id}" ${gi ? '' : 'disabled'}>Flytta upp</button><button class="sm" data-x="gdn" data-id="${g.id}" ${gi < gs.length - 1 ? '' : 'disabled'}>Flytta ner</button><button class="sm" data-x="gname" data-id="${g.id}">Ändra block</button><button class="sm" data-x="gdel" data-k="g${g.id}" data-id="${g.id}">Ta bort block</button></div></div>` : ''}</div>`;
  }).join(''); }).join('') + '<button data-x="gnew">Nytt block</button>');
}
function folk() {
  const q = qrcode(0, 'M'); q.addData(plink()); q.make();
  put(`<div class="row" style="align-items:flex-start;gap:16px"><div class="qr">${q.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div><div class="stack grow" style="min-width:200px"><h2>Bjud in</h2><p>Kod <b class="dela">${esc(S.code)}</b></p><button class="sm" data-x="cp">Dela spelarlänk</button><button class="sm" data-x="ctv">Kopiera TV-länk (valfritt)</button><a class="btn sm" href="/#${esc(S.code)}" target="_blank" rel="noopener">Spela själv i en ny flik</a></div></div><div><h2>Spelare</h2>${S.players.map(p => `<div class="pl"><div class="row"><b class="dela">${p.rank}</b>${pill(p.id, p.on ? '' : 'dim')}<span class="mute">${p.on ? '' : 'offline'}</span><span class="grow"></span><b class="num">${nf(p.pts)} p</b></div><div class="row"><button class="sm" data-x="adj" data-id="${p.id}" data-n="-100">−100</button><button class="sm" data-x="adj" data-id="${p.id}" data-n="100">+100</button><span class="grow"></span><button class="sm" data-x="kick" data-k="k${p.id}" data-id="${p.id}">Ta bort</button></div></div>`).join('') || '<p class="mute">Ingen har gått med än.</p>'}</div>${S.gone.length ? `<div><h3>Borttagna</h3>${S.gone.map(p => `<div class="it"><span>${esc(p.name)}</span><button class="sm" data-x="unkick" data-id="${p.id}">Ta tillbaka</button></div>`).join('')}</div>` : ''}`);
}
function ovr() {
  put(`<h2>Klunkar</h2><label class="row"><input type="checkbox" data-set="drink" ${S.set.drink ? 'checked' : ''}> Sämst i rundan dricker, bäst delar ut</label><label class="f">Antal klunkar<select data-set="sips">${[1, 2, 3, 4, 5].map(n => `<option ${n === S.set.sips ? 'selected' : ''}>${n}</option>`).join('')}</select></label><h2>Var var vi?</h2><label class="f">Hur hårt avstånd straffas<select data-set="geo">${[[5, 'Stenhårt, 5 km fel ger 370 poäng'], [25, 'Lagom, 25 km fel ger 370 poäng'], [150, 'Snällt, 150 km fel ger 370 poäng'], [800, 'Världskarta, 800 km fel ger 370 poäng']].map(([n, t]) => `<option value="${n}" ${n === S.set.geo ? 'selected' : ''}>${t}</option>`).join('')}</select></label><h2>Säkerhetskopia</h2><p class="mute">En fil med alla block, frågor och bilder. Läs in den på en annan adress för att flytta allt dit. Inläsning ersätter det som finns.</p><div class="row"><button data-x="exp">Spara kopia</button><label class="btn">Läs in kopia<input type="file" accept=".json,application/json" id="imp" class="hide"></label>${S.canUndoL ? '<button data-x="undoImport" data-k="r4">Ångra inläsningen</button>' : ''}</div><h2>Börja om</h2><p class="mute">Bra efter provspelningen. Frågor och bilder påverkas inte.</p><div class="row"><button data-x="reset" data-k="r1">Nollställ poängen</button><button data-x="resetAll" data-k="r2">Nollställ allt och alla spelare</button></div>${S.canUndo ? '<button data-x="undoReset" data-k="r3">Ångra nollställningen</button>' : ''}`);
}
document.addEventListener('click', async e => {
  const n = e.target.closest('[data-tab]'); if (n) { tab = n.dataset.tab; lastH = ''; document.activeElement.blur(); draw(); scrollTo(0, 0); return; } const b = e.target.closest('[data-x]'); if (!b) return; const id = b.dataset.id;
  switch (b.dataset.x) {
    case 'facit': facit = !facit; LS.set('facit', facit); draw(); break; case 'undoR': sure(b, 'Ta bort poängen?', () => a('undoRound', { rid: id })); break; case 'undoDel': a('undoDel'); break;
    case 'fold': openG = openG === id ? null : id; draw(); break;
    case 'play': { const st = () => { a('start', { iid: id }); tab = 'styr'; lastH = ''; draw(); scrollTo(0, 0); }; S.cur && S.cur !== 'reveal' ? sure(b, 'Avbryt pågående?', st) : st(); break; }
    case 'edit': edit(I(id)); break; case 'add': edit({ g: id, t: G(id).t }); break; case 'gup': a('moveGame', { id, d: -1 }); break; case 'gdn': a('moveGame', { id, d: 1 }); break; case 'gname': gameDlg(G(id)); break; case 'gnew': gameDlg({}); break; case 'gdel': sure(b, 'Ta bort allt i blocket?', () => a('delGame', { id })); break;
    case 'choose': a('choose', { pid: id }); break; case 'pv': a('pickv', { v: id }); break;
    case 'cp': try { await navigator.share({ title: 'Tolvslaget', text: 'Häng med i nyårsspelet', url: plink() }); } catch (x) { if (x.name !== 'AbortError') copy(plink()); } break; case 'ctv': copy(tvl()); break;
    case 'adj': a('adj', { pid: id, d: +b.dataset.n }); break; case 'kick': sure(b, 'Säker?', () => a('kick', { pid: id })); break; case 'unkick': a('unkick', { pid: id }); break;
    case 'exp': exportAll(b); break; case 'undoImport': sure(b, 'Ta tillbaka det gamla?', () => a('undoImport')); break;
    case 'reset': sure(b, 'Säker? Alla poäng nollas', () => a('reset')); break; case 'resetAll': sure(b, 'Säker? Alla får gå med igen', () => a('reset', { players: 1 })); break; case 'undoReset': sure(b, 'Återställ som det var?', () => a('undoReset')); break;
  }
});
const copy = async t => { try { await navigator.clipboard.writeText(t); toast('Länken är kopierad.'); } catch (e) { prompt('Kopiera länken:', t); } };
document.addEventListener('change', async e => { const s = e.target.dataset?.set; if (s) { a('set', { v: { [s]: s === 'drink' ? e.target.checked : +e.target.value } }); e.target.blur(); } if (e.target.id === 'imp') { const f = e.target.files[0]; e.target.value = ''; if (f) importAll(f); } if (e.target.dataset?.up) { const f = [...e.target.files], g = e.target.dataset.up; e.target.value = ''; upMany(g, f); } });

/* ---------- säkerhetskopia ---------- */
async function exportAll(b) {
  b.disabled = true; try {
    const ph = {}, ids = [...new Set(LIB.items.map(i => i.photo).filter(Boolean))];
    for (const [n, id] of ids.entries()) { toast(`Hämtar bild ${n + 1} av ${ids.length}…`); const r = await fetch(media(id)); if (!r.ok) throw 0; const bl = await r.blob(); ph[id] = await new Promise(s => { const f = new FileReader(); f.onload = () => s(f.result.split(',')[1]); f.readAsDataURL(bl); }); }
    const u = URL.createObjectURL(new Blob([JSON.stringify({ tolvslaget: 1, games: LIB.games, items: LIB.items, photos: ph })], { type: 'application/json' })), l = document.createElement('a'); l.href = u; l.download = 'tolvslaget-kopia.json'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); toast('Kopian är sparad. Den innehåller facit, så dela den inte med spelarna.');
  } catch (e) { toast('Kopian gick inte att spara. Försök igen.'); } b.disabled = false;
}
async function importAll(f) {
  try {
    const d = JSON.parse(await f.text()); if (!d.tolvslaget || !Array.isArray(d.items)) throw 0; const map = {}, ids = Object.keys(d.photos || {});
    for (const [n, id] of ids.entries()) { toast(`Laddar upp bild ${n + 1} av ${ids.length}…`); const r = await fetch('/api/photo', { method: 'POST', headers: { 'x-admin': KEY }, body: Uint8Array.from(atob(d.photos[id]), c => c.charCodeAt(0)) }); if (!r.ok) throw 0; map[id] = (await r.json()).id; }
    a('import', { games: d.games, items: d.items.map(i => i.photo ? { ...i, photo: map[i.photo] } : i) });
  } catch (e) { toast('Filen gick inte att läsa in. Inget har ändrats.'); }
}

/* ---------- bilder ---------- */
// Chrome kan inte läsa iPhones HEIC. Avkodaren (3 MB) laddas bara när den behövs.
let heicJs; const heic = f => (heicJs ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/lib/heic-to.js'; s.onload = ok; s.onerror = () => { heicJs = null; no(new Error('avkodare')); }; document.head.append(s); })).then(() => HeicTo({ blob: f, type: 'image/jpeg', quality: .92 }));
async function load(f) { const u = URL.createObjectURL(f), im = new Image(); im.src = u; try { await im.decode(); return [im, u]; } catch (e) { URL.revokeObjectURL(u); throw e; } }
async function up(file) {
  const gps = await gpsOf(file), [im, u] = await load(file).catch(async () => load(await heic(file))); let k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), blob; const c = document.createElement('canvas');
  for (let q = .84; ; q -= .12) { c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (blob.size < 1.8e6 || q < .4) break; } URL.revokeObjectURL(u);
  const r = await fetch('/api/photo', { method: 'POST', headers: { 'x-admin': KEY }, body: blob }); if (!r.ok) throw new Error('uppladdning'); return { photo: (await r.json()).id, gps };
}
async function upMany(g, files) {
  const need = []; let ok = 0; const bad = []; for (const [i, f] of files.entries()) { toast(`Laddar upp ${i + 1} av ${files.length}…`); try { const { photo, gps } = await up(f); if (G(g).t === 'write') { a('item', { v: { g, t: 'write', photo, q: 'Skriv en bildtext' } }); ok++; continue; } const it = { g, t: 'geo', photo, ...gps }; if (gps) { a('item', { v: it }); ok++; } else need.push(it); } catch (e) { bad.push(f.name); } }
  toast([ok && (G(g).t === 'write' ? `${ok} bilder tillagda.` : `${ok} fick plats automatiskt.`), need.length && `${need.length} saknar plats, sätt nålen.`, bad.length && `Gick inte att läsa: ${bad.join(', ')}.`].filter(Boolean).join(' ')); for (const it of need) await edit(it);
}

/* ---------- redigering ---------- */
function gameDlg(g) {
  const d = $('#dlg'); d.innerHTML = `<form><h2>${g.id ? 'Ändra block' : 'Nytt block'}</h2><label class="f">Namn<input id="gt" maxlength="40" value="${esc(g.title || '')}"></label>${g.id ? '' : `<label class="f">Typ<select id="gy">${['quiz', 'near', 'bluff', 'who', 'write', 'draw', 'geo', 'clock'].map(t => `<option value="${t}">${TN[t]}</option>`).join('')}</select></label><label class="f">Färg<select id="gc">${[['#ffc21a', 'Gul'], ['#7da2ff', 'Blå'], ['#35d07f', 'Grön'], ['#ff7ab8', 'Rosa'], ['#ff6a5c', 'Röd'], ['#c9a6ff', 'Lila'], ['#4fd8ea', 'Turkos'], ['#ff9248', 'Orange']].map(([c, n]) => `<option value="${c}">${n}</option>`).join('')}</select></label>`}<label class="f">Regler som visas innan ni kör<textarea id="gh" rows="3" maxlength="200">${esc(g.how || '')}</textarea></label><label class="f">Räknas som<select id="gk"><option value="prog">Program</option><option value="mini" ${g.kind === 'mini' ? 'selected' : ''}>Minigame</option></select></label><label class="f">Text på kortet <small>Visas när spelaren väljer program. Avslöja inte för mycket.</small><input id="gq" maxlength="90" value="${esc(g.card || '')}"></label><label class="f">Text du läser högt<textarea id="gr" rows="6" maxlength="600">${esc(g.read || '')}</textarea></label><div class="row"><button class="pri grow" type="submit">Spara</button><button type="button" id="cx">Avbryt</button></div></form>`;
  $('#cx').onclick = () => d.close(); $('form', d).onsubmit = e => { e.preventDefault(); if (!$('#gt').value.trim()) return toast('Ge blocket ett namn.'); a('game', { v: { id: g.id, t: g.t || $('#gy').value, title: $('#gt').value, how: $('#gh').value, kind: $('#gk').value, card: $('#gq').value, read: $('#gr').value, color: $('#gc')?.value } }); d.close(); }; d.showModal();
}
function edit(it) {
  return new Promise(done => {
    const d = $('#dlg'), t = it.t, st = structuredClone(it); let m = null; const pic = ['geo', 'quiz', 'near', 'who', 'write', 'bluff'].includes(t);
    d.innerHTML = `<form><h2>${it.id ? 'Ändra' : 'Lägg till'}</h2>${pic ? `<img id="ep" class="photo ${st.photo ? '' : 'hide'}" style="max-height:30dvh" alt="Vald bild">${t === 'geo' && st.photo ? '' : `<div class="row"><label class="btn sm"><span id="pt">${st.photo ? 'Byt bild' : t === 'geo' ? 'Välj bild' : 'Lägg till bild (valfritt)'}</span><input type="file" accept="image/*" id="pf" class="hide"></label><button type="button" class="sm ${st.photo && t !== 'geo' ? '' : 'hide'}" id="px">Ta bort bilden</button></div>`}` : ''}
${t === 'geo' ? `<div class="row"><input id="es" class="grow" style="flex:1" placeholder="Sök plats, t.ex. Slottsskogen" enterkeyhint="search" aria-label="Sök plats"><button type="button" id="eg">Sök</button></div><div class="hits" id="eh"></div><div class="map" id="em"></div><label class="f">Platsens namn <small>Visas när facit kommer.</small><input id="en" maxlength="80" value="${esc(st.name || '')}"></label>` : MINI.includes(t) ? `<p>${esc(G(it.g).how)}</p>` : t === 'clock' ? `<label class="f">Måltid i sekunder<input id="ea" inputmode="numeric" value="${st.a || 10}"></label>` : `<label class="f">${t === 'bluff' ? 'Påstående <small>Skriv ____ där svaret ska in.</small>' : t === 'draw' ? 'Vad ska ritas?' : 'Fråga'}<textarea id="eq" rows="2" maxlength="240">${esc(st.q || '')}</textarea></label>`}
${t === 'quiz' ? `<fieldset style="border:0;padding:0;margin:0" class="stack"><legend style="font-weight:600;padding:0 0 8px">Svar. Markera det rätta.</legend>${[0, 1, 2, 3].map(i => `<div class="or"><input type="radio" name="ra" value="${i}" ${st.a === i ? 'checked' : ''} aria-label="Svar ${i + 1} är rätt"><input class="eo" maxlength="80" value="${esc(st.opts?.[i] || '')}" aria-label="Svar ${i + 1}"></div>`).join('')}</fieldset>` : ''}
${t === 'near' ? `<label class="f">Rätt svar, en siffra<input id="ea" inputmode="decimal" value="${st.a ?? ''}"></label><label class="f">Enhet <small>Valfritt, till exempel km.</small><input id="eu" maxlength="20" value="${esc(st.unit || '')}"></label>` : ''}${t === 'bluff' ? `<label class="f">Det sanna svaret<input id="ea" maxlength="90" value="${esc(st.a || '')}"></label><label class="f">Spelets egna lögner <small>Används om ni är få. Ett per rad.</small><textarea id="ed" rows="3">${esc((st.decoys || []).join('\n'))}</textarea></label>` : ''}
${['quiz', 'near', 'bluff'].includes(t) ? `<label class="f">Kul fakta efteråt <small>Valfritt.</small><input id="ef" maxlength="300" value="${esc(st.fact || '')}"></label>` : ''}<label class="f">Tid i sekunder <small>0 betyder ingen gräns.</small><input id="ez" inputmode="numeric" placeholder="${LIB.secs[t]}" value="${st.secs ?? ''}"></label>${it.id ? `<label class="row"><input type="checkbox" id="eon" ${st.off ? '' : 'checked'}> Med i spelet</label>` : ''}<div class="row"><button class="pri grow" type="submit">Spara</button><button type="button" id="cx">Avbryt</button></div>${it.id ? '<div class="row"><button type="button" class="sm" id="mu">Flytta upp</button><button type="button" class="sm" id="md">Flytta ner</button><span class="grow"></span><button type="button" class="sm" id="dl">Ta bort</button></div>' : ''}</form>`;
    const shp = () => { const e = $('#ep'); if (e && st.photo) e.src = media(st.photo); e?.classList.toggle('hide', !st.photo); $('#px')?.classList.toggle('hide', !st.photo || t === 'geo'); }; shp(); d.showModal(); d.onclose = () => { d.onclose = null; m?.remove(); d.innerHTML = ''; done(); };
    let mk; const setP = (la, ln, fly) => { st.lat = la; st.lng = wrapLng(ln); mk?.remove(); mk = pin(la, ln, '#ff6a5c', 'Här').addTo(m); if (fly) m.setView([la, ln], 14); };
    if (t === 'geo') { m = mkMap($('#em'), st.lat != null ? [[st.lat, st.lng], 13] : [[57.7, 11.97], 6]); if (st.lat != null) setP(st.lat, st.lng); m.on('click', e => setP(e.latlng.lat, e.latlng.lng)); const find = async () => { const s = $('#es').value.trim(); if (!s) return; $('#eh').textContent = 'Söker…'; try { const r = await (await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=sv&q=' + encodeURIComponent(s))).json(); if (!$('#eh')) return; $('#eh').innerHTML = r.length ? '' : 'Hittade inget.'; r.forEach(x => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sm'; b.textContent = x.display_name; b.onclick = () => { setP(+x.lat, +x.lon, true); if (!$('#en').value) $('#en').value = x.name || s; $('#eh').innerHTML = ''; }; $('#eh').append(b); }); } catch (e) { if ($('#eh')) $('#eh').textContent = 'Sökningen fungerar inte just nu. Tryck på kartan i stället.'; } }; $('#eg').onclick = find; $('#es').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); find(); } }; }
    if ($('#pf')) $('#pf').onchange = async e => { const f = e.target.files[0]; if (!f) return; $('#pt').textContent = 'Laddar upp…'; try { const r = await up(f); st.photo = r.photo; if (t === 'geo' && r.gps) setP(r.gps.lat, r.gps.lng, true); shp(); if ($('#pt')) $('#pt').textContent = 'Byt bild'; } catch (x) { toast('Bilden gick inte att läsa.'); if ($('#pt')) $('#pt').textContent = 'Välj bild'; } }; if ($('#px')) $('#px').onclick = () => { delete st.photo; shp(); };
    $('#cx').onclick = () => d.close(); if (it.id) { $('#mu').onclick = () => a('moveItem', { id: it.id, d: -1 }); $('#md').onclick = () => a('moveItem', { id: it.id, d: 1 }); $('#dl').onclick = e => sure(e.target, 'Säker?', () => { a('delItem', { id: it.id }); d.close(); toast('Borttagen.', 'Ångra', () => a('undoDel')); }); }
    $('form', d).onsubmit = e => { e.preventDefault(); const g = s => $(s)?.value, num = s => (s || '').replace(/[\s\u00a0]/g, '').replace(',', '.'); if ($('#eq')) st.q = g('#eq'); if ($('#en')) st.name = g('#en'); if ($('#ef')) st.fact = g('#ef'); st.secs = g('#ez'); if ($('#eon')) st.off = !$('#eon').checked; if (t === 'quiz') { st.opts = $$('.eo').map(x => x.value); const r = $('[name=ra]:checked'); st.a = r ? +r.value : -1; } if (t === 'near' || t === 'clock') st.a = num(g('#ea')); if (t === 'near') st.unit = g('#eu'); if (t === 'bluff') { st.a = g('#ea'); st.decoys = g('#ed').split('\n'); } saved = () => d.close(); a('item', { v: st }); };
  });
}
setInterval(() => { if (!S) return; const e = $('#left'), r = S.round; if (e) e.textContent = r?.ends ? Math.max(0, Math.ceil((r.ends - now()) / 1000)) + ' s' : S.scene === 'midnight' ? cd(toMid()) : ''; }, 250);
KEY ? go() : login();
