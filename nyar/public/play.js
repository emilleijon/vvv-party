let ME = LS.get('me', null), key = '', draft = null, sent = '', map = null, live = null, stopGame = null, pend = null;
CODE = (location.hash.slice(1) || LS.get('code', '')).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
const main = $('#main'), top_ = $('#top');
const set = (h, c = '') => { main.className = c; main.innerHTML = h; };

function joinView(msg) {
  Net.stop = true; S = null; key = ''; theme(); top_.classList.add('hide'); $('.paus')?.remove(); $('.sheet')?.remove();
  set(`<h1 class="big">Tolv&shy;slaget</h1><p class="mute">Kvällens spel. Skriv ditt namn så är du med.</p><form class="stack" id="jf"><label class="stack" style="gap:6px"><span>Namn</span><input id="nm" maxlength="16" autocomplete="nickname" enterkeyhint="go" value="${esc(LS.get('name', ''))}"></label>${CODE.length === 6 ? '' : `<label class="stack" style="gap:6px"><span>Kod (sex tecken, fråga den som håller i spelet)</span><input id="cd" maxlength="6" autocapitalize="characters" autocomplete="off" style="text-transform:uppercase"></label>`}<button class="pri">Gå med</button></form>`, 'mitt');
  if (msg) toast(msg);
  $('#jf').onsubmit = e => {
    e.preventDefault(); const n = $('#nm').value.trim(); if (!n) return toast('Skriv ditt namn.'); if ($('#cd')) CODE = $('#cd').value.toUpperCase().trim();
    LS.set('name', n); awake(); Net.open(() => ME ? { t: 'back', code: CODE, ...ME } : { t: 'join', code: CODE, name: n }, on);
  };
}
function on(m) {
  if (m.t === 'deny') { CODE = ''; LS.set('code', ''); history.replaceState(null, '', '/'); return joinView(m.m); }
  if (m.t === 'who') { ME = null; LS.set('me', null); return joinView(LS.get('name') ? 'Gå med igen med ditt namn.' : ''); }
  if (m.t === 'kicked') { ME = null; LS.set('me', null); return joinView('Du är inte med i spelet längre. Gå med igen om du vill.'); }
  if (m.t === 'me') { ME = { pid: m.pid, tok: m.tok }; LS.set('me', ME); LS.set('code', CODE); history.replaceState(null, '', '#' + CODE); return; }
  if (m.t === 'truth') { sent = ''; pend = null; toast(m.m); const b = $('#go'); if (b) b.disabled = false; return; }
  if (m.t === 'err') { sent = ''; pend = null; const b = $('#go'); if (b) b.disabled = false; return; }
  if (m.t === 's') render();
}
function submit(v) { const r = S.round, k = r.rid + r.phase; if (sent === k || v == null) return false; if (S.paused) { toast('Spelet är pausat.'); return false; } sent = k; pend = { rid: r.rid, phase: r.phase, v }; if (!Net.send({ t: 'ans', rid: r.rid, v })) toast('Skickar så fort du är ansluten igen.'); return true; }

function render() {
  if (!ME || !S) return; theme(); const me = S.players.find(p => p.id === ME.pid), r = S.scene === 'round' ? S.round : null;
  // Skicka om ett svar som försvann när nätet hackade
  if (pend && r && r.rid === pend.rid && r.phase === pend.phase) { if ((r.phase === 'open' ? r.my : r.vote) != null) pend = null; else if (Net.last - (pend.at || 0) > 1500) { pend.at = Net.last; if (pend.once) Net.send({ t: 'ans', rid: r.rid, v: pend.v }); pend.once = 1; } } else if (pend) pend = null;
  top_.classList.remove('hide');
  top_.innerHTML = `${me ? pill(me.id) : ''}<span class="grow"></span><button id="stB" aria-label="Visa ställningen"><span class="num">${me ? nf(me.pts) + ' p · plats ' + me.rank : ''}</span></button>`; $('#stB').onclick = sheet;
  $('.paus')?.remove(); if (S.paused && S.scene === 'round') document.body.insertAdjacentHTML('beforeend', '<div class="paus"><div class="dela big">Paus</div><p>Tiden är stoppad och poängen är sparade.</p></div>');
  const done = r && (r.phase === 'open' ? r.my != null : r.phase === 'vote' ? r.vote != null : false);
  const k = S.scene + (r ? r.rid + r.phase + done : '') + (S.show ? S.show.i : '') + (S.pick ? [S.pick.pid, S.pick.step, S.pick.game?.id] : ''); if (k !== key) { key = k; draft = null; live = null; noFx(); stopGame?.(); stopGame = null; map?.remove(); map = null; $('.lbx')?.remove(); $('.toast')?.remove(); build(r, done); if (!$('.sheet')) scrollTo(0, 0); }
  live?.();
}
function sheet() { $('.sheet')?.remove(); const d = document.createElement('div'); d.className = 'sheet'; d.innerHTML = `<div class="stack"><div class="row"><h2 class="grow" style="font-size:30px">Ställning</h2><button id="cl">Stäng</button></div>${standHTML(ME.pid)}<button id="lv" style="justify-self:start">Lämna spelet</button></div>`; document.body.append(d); $('#cl').onclick = () => d.remove(); $('#lv').onclick = e => { if (!e.target.dataset.s) { e.target.dataset.s = 1; e.target.textContent = 'Tryck igen för att lämna'; return; } Net.send({ t: 'leave' }); ME = null; LS.set('me', null); d.remove(); joinView('Poängen finns kvar om du går med igen med samma namn.'); }; }

function pick() {
  const p = S.pick, mine = p.pid === ME.pid;
  if (p.step === 'who') return set(`<h1 class="big">Vem får välja?</h1><p class="mute" style="font-size:19px">En av er får strax bestämma åt alla. Se oskyldig ut.</p>`, 'mitt');
  if (p.step === 'read') return set(`${readHTML()}<p style="font-size:19px">Lyssna nu. Det här läses högt.</p>`, 'mitt');
  const ask = { kind: 'Vad gör vi nu?', prog: 'Välj ett kort', mini: 'Välj ett minigame' }[p.step];
  set(`${mine ? `<h1 style="font-size:34px">${p.step === 'kind' ? 'Du bestämmer!' : ask}</h1>${p.step === 'kind' ? `<p style="font-size:19px">${ask}</p>` : ''}` : `<div class="row">${pill(p.pid)}<b style="font-size:19px">${{ kind: 'bestämmer nu', prog: 'väljer kort', mini: 'väljer minigame' }[p.step]}</b></div>`}${pickHTML(mine)}${mine && p.step !== 'kind' ? '<button data-p="back">Tillbaka</button>' : ''}`);
  if (mine) { if (p.step === 'kind') navigator.vibrate?.([80, 60, 160]); $$('[data-p]', main).forEach(b => b.onclick = () => { if (Net.send({ t: 'pick', v: b.dataset.p })) $$('[data-p]', main).forEach(x => x.disabled = x !== b); else toast('Ansluter igen. Prova om en sekund.'); }); }
}

const waitLive = () => { const el = $('#wait'); if (el) { const r = S.round, w = S.players.filter(p => p.on && !r.done.includes(p.id)); el.textContent = w.length ? 'Väntar på ' + (w.length > 4 ? w.length + ' till' : names(w.map(p => p.id))) + '.' : 'Alla är klara.'; } };
const lastCd = () => { const el = $('#cd2'); if (el) el.textContent = toMid() > 0 ? cd(toMid()) : 'Gott nytt!'; };

const seg = (t, h) => h ? `<section class="seg"><h3>${esc(t)}</h3>${h}</section>` : '';
function build(r, done) {
  if (S.scene === 'lobby') { set(`<h1 class="big">Du är med!</h1><p class="mute">Lägg inte ifrån dig mobilen för långt bort. Spelet startar snart.</p><div class="stack"><p>Kvar av 2026</p><div class="dela num" id="cd2" style="font-size:44px"></div></div><div class="pills" id="pl"></div>`, 'mitt'); live = () => { $('#pl').innerHTML = S.players.map(p => pill(p.id, p.on ? '' : 'dim')).join(''); lastCd(); }; return; }
  if (S.scene === 'show') { set(slideHTML()); countUp(main); lastCd(); return; }
  if (S.scene === 'pick') return pick();
  if (S.scene === 'break') { set(`<div style="width:120px"><svg class="pic" viewBox="0 0 100 100" aria-hidden="true">${PIC.paus}</svg></div><h1 class="big">Paus</h1><p style="font-size:19px">Poängen är sparade. Lämna sidan öppen eller kom tillbaka via samma länk.</p><p class="mute">Kvar av 2026: <b class="num" id="cd2"></b></p><div id="st"></div>`); live = () => { $('#st').innerHTML = standHTML(ME.pid); lastCd(); }; return; }
  if (S.scene === 'score') { set(`<h1 style="font-size:36px">Ställning</h1><div id="st"></div>`); live = () => $('#st').innerHTML = standHTML(ME.pid); return; }
  if (S.scene === 'midnight') { set(`<div id="mw">${midnightHTML()}</div>`, 'mitt'); return; }
  if (S.scene === 'end') { const m = S.players.find(p => p.id === ME.pid), w = S.players.filter(p => p.rank === 1); set(`<p class="mute">${w.length > 1 ? 'Delad seger' : 'Kvällens vinnare'}</p><h1 class="big">${esc(names(w.map(p => p.id)))}</h1>${m ? `<p>Du slutade på plats ${m.rank} med ${nf(m.pts)} poäng.</p>` : ''}${standHTML(ME.pid)}`); confetti(6000); return; }
  const G = r.game;
  if (r.phase === 'intro') return set(`<h1 class="big">${esc(G.title)}</h1><p style="font-size:20px">${esc(G.how)}</p><p class="mute">Strax kör vi.</p>`, 'mitt');
  const ball = ballHTML, qh = r.q ? seg(G.title + (r.of > 1 ? `, ${r.n} av ${r.of}` : ''), `<h2 class="q">${esc(r.q)}</h2>`) : '';
  if (done || r.phase === 'closed' || r.phase === 'voted') {
    const cl = r.phase === 'closed' || r.phase === 'voted';
    set(`${cl ? '' : ball}<h1 class="big">${cl ? 'Tiden är ute' : 'Skickat!'}</h1>${done && r.my?.v != null && ['write', 'bluff'].includes(r.t) && r.phase === 'open' ? `<p style="font-size:20px">”${esc(r.my.v)}”</p>` : ''}<p class="mute" id="wait">${cl ? 'Håll i er.' : ''}</p>`, 'mitt'); if (!cl) live = waitLive; return;
  }
  if (r.phase === 'open') return ({ geo, quiz, near, who, bluff: text, write: text, draw, tap, react, clock, stroop })[r.t](r, ball, qh);
  if (r.phase === 'vote') return vote(r, ball, qh);
  if (r.phase === 'reveal') return reveal(r);
}
const ph = r => r.photo ? `<img class="photo" style="max-height:38dvh" src="${media(r.photo)}" alt="Bilden till frågan">` : '';

function geo(r, ball) {
  set(`${ball}<img class="photo" src="${media(r.photo)}" alt="Bilden du ska placera">${'<div class="map" id="map"></div>'}<button class="pri" id="go" disabled>Tryck på kartan</button>`, 'geo');
  map = mkMap($('#map')); let mk = null; const me = P(ME.pid);
  map.on('click', e => { draft = { lat: e.latlng.lat, lng: wrapLng(e.latlng.lng) }; mk?.remove(); mk = pin(e.latlng.lat, e.latlng.lng, me.color, 'Här').addTo(map); $('#go').disabled = false; $('#go').textContent = 'Lås nålen'; });
  $('#go').onclick = e => { if (submit(draft)) e.target.disabled = true; };
}
function quiz(r, ball, qh) { set(`${ball}${ph(r)}${qh}<div class="opts">${r.opts.map((o, i) => `<button data-i="${i}">${esc(o)}</button>`).join('')}</div>`); $$('.opts button').forEach(b => b.onclick = () => { if (submit(+b.dataset.i)) b.classList.add('val'); }); }
function near(r, ball, qh) {
  set(`${ball}${ph(r)}${qh}<form class="stack" id="f"><label class="stack" style="gap:6px"><span>${r.unit ? 'Ditt svar i ' + esc(r.unit) : 'Ditt svar'}</span><input id="v" inputmode="decimal" autocomplete="off" enterkeyhint="send"></label><button class="pri" id="go">Skicka</button></form>`);
  const val = () => { const s = $('#v').value.replace(/[\s\u00a0.](?=\d{3}(\D|$))/g, '').replace(/\s/g, '').replace(',', '.'); return s && Number.isFinite(+s) ? +s : null; };
  const ex = document.createElement('p'); ex.className = 'mute'; $('#f').append(ex); $('#v').oninput = () => { draft = val(); ex.textContent = draft != null ? 'Tolkas som ' + nf(draft) : ''; };
  $('#f').onsubmit = e => { e.preventDefault(); if (val() == null) return toast('Skriv en siffra.'); if (submit(val())) $('#go').disabled = true; };
}
function who(r, ball, qh) { set(`${ball}${ph(r)}${qh}<div class="opts" style="grid-template-columns:1fr 1fr">${S.players.map(p => `<button data-i="${p.id}" style="background:${p.color};color:#17130e;box-shadow:0 0 0 2px #17130e">${esc(p.name)}</button>`).join('')}</div>`); $$('.opts button').forEach(b => b.onclick = () => submit(b.dataset.i)); }
function text(r, ball, qh) {
  const bl = r.t === 'bluff'; set(`${ball}${ph(r)}${qh}<form class="stack" id="f"><label class="stack" style="gap:6px"><span>${bl ? 'Hitta på ett falskt svar som låter sant' : 'Ditt svar'}</span><textarea id="v" rows="2" maxlength="90" enterkeyhint="send"></textarea></label><button class="pri" id="go">Skicka</button></form>`);
  const v = $('#v'); v.oninput = () => draft = v.value.trim() || null; v.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#f').requestSubmit(); } };
  $('#f').onsubmit = e => { e.preventDefault(); if (!v.value.trim()) return toast('Skriv något först.'); if (submit(v.value.trim())) $('#go').disabled = true; };
}
function draw(r, ball, qh) {
  set(`${ball}${qh}<canvas class="ritad" id="rit" width="800" height="800" aria-label="Rityta"></canvas><div class="pal" id="pal">${PAL.map((c, i) => `<button data-c="${i}" style="background:${c}" aria-label="Färg ${i + 1}" class="${i ? '' : 'on'}"></button>`).join('')}</div><div class="row"><button data-w="10" class="w pri">Smal</button><button data-w="34" class="w">Bred</button><span class="grow"></span><button id="un">Ångra</button></div><button class="pri" id="go">Klar</button>`);
  let tot = 0; const cv = $('#rit'), st = []; let c = 0, w = 10, cur = null; const pt = e => { const b = cv.getBoundingClientRect(); return [Math.round((e.clientX - b.left) / b.width * 1000), Math.round((e.clientY - b.top) / b.height * 1000)]; }; paint(cv, []);
  const cl = n => Math.max(-40, Math.min(1040, n)), upd = () => { paint(cv, st); draft = st.length ? st : null; };
  cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); if (st.length >= 390) return toast('Nu är pappret fullt.'); cur = { c, w, p: pt(e).map(cl) }; st.push(cur); upd(); };
  cv.onpointermove = e => { if (!cur) return; for (const q of e.getCoalescedEvents?.() || [e]) { const [x, y] = pt(q).map(cl), p = cur.p; if (Math.hypot(x - p.at(-2), y - p.at(-1)) > 7 && p.length < 1990 && ++tot < 4200) p.push(x, y); } upd(); }; cv.onpointerup = cv.onpointercancel = () => cur = null;
  $('#pal').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; c = +b.dataset.c; $$('#pal button').forEach(x => x.classList.toggle('on', x === b)); }; $$('.w').forEach(b => b.onclick = () => { w = +b.dataset.w; $$('.w').forEach(x => x.classList.toggle('pri', x === b)); });
  $('#un').onclick = () => { st.pop(); upd(); }; $('#go').onclick = e => { if (!st.length) return toast('Rita något först.'); if (submit(st)) e.target.disabled = true; };
}
function count(cb) { let n = 3, dead = false; const p = $('#pad'); p.textContent = n; const t = setInterval(() => { if (S.paused) return; if (--n > 0) p.textContent = n; else { clearInterval(t); if (!dead) cb(); } }, 800); stopGame = () => { dead = true; clearInterval(t); }; return () => dead; }
function tap(r, ball) {
  set(`<h2 class="q">Tryck så fort du kan!</h2><button class="pad pri" id="pad"></button>`); const p = $('#pad'); let n = 0, go = false, end = 0;
  p.onpointerdown = e => { e.preventDefault(); if (!go) return; n++; p.firstChild.textContent = n; if (performance.now() > end) fin(); }; let to; const fin = () => { if (!go) return; go = false; clearTimeout(to); submit(n); };
  count(() => { go = true; draft = null; p.innerHTML = '<span>0</span><small id="tl" style="font:700 18px Fig"></small>'; end = performance.now() + 10000; to = setTimeout(fin, 10000); const iv = setInterval(() => { const l = end - performance.now(); if (!go || !$('#tl')) return clearInterval(iv); $('#tl').textContent = Math.ceil(l / 1000) + ' s kvar'; }, 100); });
}
function react(r, ball) {
  set(`<h2 class="q" id="ti">Vänta på grönt</h2><button class="pad" id="pad" style="background:#17130e;color:#fff6e4"></button>`); const p = $('#pad'), res = []; let st = 'x', t0 = 0, to; const dl = r.delays; let dead;
  const arm = () => { if (dead()) return; st = 'w'; $('#ti').textContent = `Försök ${res.length + 1} av 3. Vänta på grönt.`; p.style.background = '#17130e'; p.style.color = '#fff6e4'; p.textContent = 'Vänta…'; to = setTimeout(() => { p.style.background = '#c6f135'; p.style.color = '#17130e'; p.textContent = 'TRYCK!'; requestAnimationFrame(() => { t0 = performance.now(); st = 'g'; }); }, dl[res.length]); };
  const done = v => { res.push(v); st = 'x'; if (res.length === 3) { submit(Math.max(60, Math.min(5000, res.reduce((a, b) => a + b) / 3))); return; } to = setTimeout(arm, 1300); };
  p.onpointerdown = e => { e.preventDefault(); if (st === 'w') { clearTimeout(to); p.textContent = 'Tjuvstart! 1 000 ms'; p.style.background = '#ff6a5c'; p.style.color = '#17130e'; done(1000); } else if (st === 'g') { const v = Math.min(5000, performance.now() - t0); p.textContent = Math.round(v) + ' ms'; done(v); } };
  dead = count(arm); const s0 = stopGame; stopGame = () => { s0(); clearTimeout(to); };
}
function clock(r) {
  const T = r.target; set(`<h2 class="q">Stoppa på exakt ${T},00 sekunder</h2><button class="pad pri" id="pad"></button><p class="mute">Klockan slutar synas efter tre sekunder.</p>`); const p = $('#pad'); let t0 = 0; const dead = count(() => { t0 = performance.now(); (function f() { if (!t0 || dead()) return; const e = performance.now() - t0; p.textContent = e < 3000 ? (e / 1000).toFixed(2).replace('.', ',') : 'STOPP'; if (e > 32000) { t0 = 0; return submit(e); } requestAnimationFrame(f); })(); });
  p.onpointerdown = e => { e.preventDefault(); if (!t0) return; const v = performance.now() - t0; if (v < 600) return; t0 = 0; p.textContent = 'Låst'; submit(v); };
}
function stroop(r) {
  const N = ['RÖD', 'BLÅ', 'GUL', 'GRÖN'], C = ['#ff5a48', '#5b9bff', '#ffd23f', '#3ddc84']; set(`<h2 class="q">Vilken färg har ordet?</h2><div class="stroop" id="pad"></div><div class="opts" style="grid-template-columns:1fr 1fr">${N.map((n, i) => `<button data-i="${i}" class="pri" disabled style="justify-content:center">${n[0] + n.slice(1).toLowerCase()}</button>`).join('')}</div><p class="num" id="sc"></p>`);
  let a = 0, sc = 0, go = false, to, iv; const p = $('#pad'); p.style.color = '#fff6e4';
  const nx = () => { let b; do b = Math.random() * 4 | 0; while (b === a); a = b; let w = Math.random() < .2 ? a : Math.random() * 4 | 0; p.textContent = N[w]; p.style.color = C[a]; }; const dead = count(() => { go = true; const end = performance.now() + 20000; $$('.opts button').forEach(b => b.disabled = false); nx(); to = setTimeout(() => { go = false; submit(sc); }, 20000); iv = setInterval(() => { if ($('#sc')) $('#sc').textContent = `${sc} rätt, ${Math.max(0, Math.ceil((end - performance.now()) / 1000))} s kvar`; }, 150); }); const s0 = stopGame; stopGame = () => { s0(); clearTimeout(to); clearInterval(iv); };
  $$('.opts button').forEach(b => b.onpointerdown = e => { e.preventDefault(); if (!go) return; if (+b.dataset.i === a) sc++; else { sc--; navigator.vibrate?.(60); } nx(); });
}
function vote(r, ball, qh) {
  const dr = r.t === 'draw'; set(`${ball}${ph(r)}${qh}<p class="mute">${r.t === 'bluff' ? 'Vad är sant?' : 'Rösta på den bästa'}</p><div class="${dr ? 'two' : 'opts'}">${r.choices.map((c, i) => `<button data-i="${c.id}" ${c.mine ? 'disabled' : ''} ${dr ? `aria-label="Teckning ${i + 1}"` : ''}>${dr ? `<canvas class="ritad" data-i="${i}"></canvas>` : `<span>${esc(c.v)}${c.mine ? ' (ditt)' : ''}</span>`}</button>`).join('')}</div>`);
  if (dr) mountDrawings(main, r.choices); $$('[data-i]', main).filter(b => b.tagName === 'BUTTON').forEach(b => b.onclick = () => { if (submit(b.dataset.i)) b.classList.add('val'); });
}
const rost = n => n + (n === 1 ? ' röst' : ' röster');
// En lista: total ställning, med rundans poäng och resultat på samma rad
function totals(res) {
  return '<ol class="stand">' + S.players.map(p => { const x = res.rows.find(q => q.pid === p.id), d = res.before?.[p.id] ? res.before[p.id] - p.rank : 0, w = x ? what(x, res) : ''; return `<li class="${p.id === ME.pid ? 'me' : ''}"><span class="r">${p.rank}</span><span>${pill(p.id)}${d ? ` <span class="up">${d > 0 ? '▲ ' + d : '▼ ' + -d}</span>` : ''}${w ? `<small>${esc(w)}</small>` : ''}</span><span class="p">${nf(p.pts)} p<small>+${nf(x?.pts || 0)}</small></span></li>`; }).join('') + '</ol>';
}
function reveal(r) {
  const res = r.res, me = res.rows.find(x => x.pid === ME.pid), d = res.drink?.includes(ME.pid), g = res.give?.includes(ME.pid), here = l => l.filter(i => S.players.some(p => p.id === i)); let ans = '', extra = '', mid = '';
  const truth = r.t === 'bluff' && res.choices.find(c => c.truth);
  if (r.t === 'quiz') ans = esc(r.opts[res.a]); if (r.t === 'near') ans = nf(res.a) + ' ' + esc(res.unit || ''); if (r.t === 'geo') ans = esc(res.a.name || ''); if (r.t === 'who') ans = esc(names(here(res.top))) || 'Ingen röstade';
  if (r.t === 'bluff') { ans = esc(res.a); const f = here(truth?.votes || []); extra = `<p style="font-size:15px">${f.length ? 'Hittades av ' + esc(names(f)) : 'Ingen gissade rätt'}.</p>`; }
  const q = `${ph(r)}${r.q ? `<h2 class="q" style="font-size:22px">${esc(r.q)}</h2>` : ''}${ans ? `<div class="ans"><small>${r.t === 'who' ? 'Flest röster' : 'Rätt svar'}</small><p class="dela">${ans}</p>${extra}</div>` : ''}${res.fact ? `<p>${esc(res.fact)}</p>` : ''}${r.t === 'geo' ? '<div class="map" id="map" style="height:42dvh;flex:none"></div>' : ''}`;
  if (['bluff', 'write'].includes(r.t)) mid = res.choices.filter(c => !c.truth).map(c => `<div class="lie"><b style="font-size:18px">${esc(c.v)}</b><div class="row">${c.by.length ? c.by.map(i => pill(i)).join('') : '<span>Spelets egen lögn</span>'}<span class="grow"></span><b>${rost(c.votes.length)}</b></div></div>`).join('');
  if (r.t === 'draw') mid = `<div class="two">${res.choices.map((c, i) => `<div class="stack" style="gap:6px"><canvas class="ritad" data-i="${i}" style="border:2px solid var(--soft)"></canvas><div class="row">${pill(c.by[0])}<b>${rost(c.votes.length)}</b></div></div>`).join('')}</div>`;
  set(`<section class="verd"><h3>Din runda</h3><div class="dela num">+${nf(me?.pts || 0)}</div>${d && res.sips ? `<b>Du dricker ${sips(res.sips)}.</b>` : g && res.sips ? `<b>Du delar ut ${sips(res.sips)}.</b>` : ''}</section>${seg(r.game.title + (r.of > 1 ? `, ${r.n} av ${r.of}` : ''), q)}${seg({ bluff: 'Lögnerna', write: 'Alla svar', draw: 'Teckningarna' }[r.t] || '', mid)}<section class="seg"><h3>Ställning</h3><div id="tot"></div></section>`);
  live = () => { $('#tot').innerHTML = totals(res); };
  if (r.t === 'geo') map = geoReveal($('#map'), res); if (r.t === 'draw') mountDrawings(main, res.choices); if (me && me.pts >= 900) confetti(1800); navigator.vibrate?.(d ? [80, 60, 80] : 40);
}
let shot = '', was = null;
setInterval(() => {
  if (!S || !ME) return; const l = drawBall(false), r = S.scene === 'round' && S.round;
  if (r && !S.paused && r.ends && l <= 0 && draft != null && shot !== r.rid + r.phase) { shot = r.rid + r.phase; submit(draft); }
  if (['lobby', 'show', 'break'].includes(S.scene)) lastCd();
  if (S.scene === 'midnight') { const p = toMid() > 0; $('#mw') && ($('#mw').innerHTML = midnightHTML()); if (was === true && !p) { confetti(60000); navigator.vibrate?.([200, 100, 200, 100, 600]); } was = p; }
}, 200);
if (ME && CODE) Net.open(() => ({ t: 'back', code: CODE, ...ME }), on); else joinView();
