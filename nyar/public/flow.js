/* Kvällens gång: intro i sidor, val av spelare och block. Delas av mobil, TV och admin. */
const K = '#17130e', W_ = '#fff6e4';
const PIC = {
  geo: `<path d="M50 12c-15 0-26 11-26 26 0 19 26 48 26 48s26-29 26-48c0-15-11-26-26-26z" fill="${K}"/><circle cx="50" cy="38" r="11" fill="${W_}"/><path d="M14 84q18-10 36 2t36-2" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`,
  geo2: `<rect x="26" y="8" width="48" height="84" rx="9" fill="${K}"/><rect x="32" y="17" width="36" height="60" rx="3" fill="${W_}"/><path d="M36 68l10-18 8 9 10-30" fill="none" stroke="${K}" stroke-width="4" stroke-dasharray="6 5"/><path d="M58 22l12 12M70 22L58 34" stroke="#e8412f" stroke-width="6" stroke-linecap="round"/>`,
  aret: `<rect x="14" y="20" width="72" height="66" rx="9" fill="${W_}" stroke="${K}" stroke-width="5"/><path d="M14 38h72" stroke="${K}" stroke-width="5"/><path d="M32 12v14M68 12v14" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M38 52q12-12 20-2c5 8-8 9-8 17" fill="none" stroke="${K}" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="77" r="4" fill="${K}"/>`,
  nyar: `<circle cx="50" cy="54" r="33" fill="${W_}" stroke="${K}" stroke-width="5"/><circle cx="24" cy="28" r="11" fill="${K}"/><circle cx="76" cy="28" r="11" fill="${K}"/><path d="M50 22v14M38 25l4 11M62 25l-4 11M18 52h14M68 52h14M20 64l13-3M80 64l-13-3" stroke="${K}" stroke-width="5" stroke-linecap="round"/><circle cx="39" cy="50" r="4.5" fill="${K}"/><circle cx="61" cy="50" r="4.5" fill="${K}"/><path d="M43 62h14l-7 8z" fill="${K}"/><path d="M50 70v5q-8 6-14 0M50 75q8 6 14 0" fill="none" stroke="${K}" stroke-width="4" stroke-linecap="round"/>`,
  mix: `<path d="M50 10c-17 0-28 12-28 27 0 11 7 17 12 24h32c5-7 12-13 12-24 0-15-11-27-28-27z" fill="${W_}" stroke="${K}" stroke-width="5"/><path d="M37 70h26M40 80h20" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M42 40q0-10 9-10t9 8c0 7-9 6-9 13" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`,
  near: `<circle cx="50" cy="52" r="38" fill="${W_}" stroke="${K}" stroke-width="5"/><circle cx="50" cy="52" r="24" fill="${K}"/><circle cx="50" cy="52" r="10" fill="${W_}"/><path d="M92 10L71 31" stroke="${K}" stroke-width="6" stroke-linecap="round"/><path d="M71 31l2-12 7-7 1 8 8 1-7 7z" fill="#e8412f"/>`,
  bluff: `<circle cx="38" cy="50" r="30" fill="${W_}" stroke="${K}" stroke-width="5"/><circle cx="32" cy="42" r="4.5" fill="${K}"/><path d="M44 44l46-7q6 6 0 13l-46 6z" fill="${K}"/><path d="M26 64q10 8 22 2" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`,
  stroop: `<circle cx="36" cy="38" r="23" fill="#ff5a48"/><circle cx="64" cy="38" r="23" fill="#5b9bff"/><circle cx="50" cy="62" r="23" fill="#ffd23f"/><path d="M50 50.500l-6-9 6-5 6 5z" fill="${K}"/><circle cx="50" cy="47" r="7" fill="${K}"/>`,
  react: `<path d="M18 40c0-15 12-24 27-24s25 10 25 22-10 27-28 27S18 54 18 40z" fill="${W_}" stroke="${K}" stroke-width="5"/><path d="M66 32l26 7-25 9z" fill="#ff9a1f" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M44 28l12 5" stroke="${K}" stroke-width="5" stroke-linecap="round"/><circle cx="52" cy="38" r="4.500" fill="${K}"/><path d="M6 44q18-8 28 10-16 10-28-2z" fill="${K}"/><path d="M12 82h76" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M26 73h48" stroke="#ff8f78" stroke-width="7" stroke-linecap="round" stroke-dasharray="7 9"/>`,
  clock: `<rect x="6" y="20" width="88" height="60" rx="8" fill="${K}"/><rect x="14" y="28" width="52" height="44" rx="4" fill="#ffb84d"/><circle cx="40" cy="50" r="16" fill="${W_}"/><circle cx="35" cy="46" r="3.500" fill="#e8412f"/><circle cx="45" cy="45" r="3.500" fill="#e8412f"/><circle cx="41" cy="56" r="3.500" fill="#e8412f"/><rect x="71" y="30" width="17" height="10" fill="#e8412f"/><path d="M73 50h13M73 60h13" stroke="${W_}" stroke-width="5" stroke-linecap="round"/><path d="M18 88h10M72 88h10" stroke="${K}" stroke-width="8"/>`,
  tap: `<path d="M40 40h20v8c8 3 11 8 11 16v30H29V64c0-8 3-13 11-16z" fill="${K}"/><rect x="29" y="66" width="42" height="18" fill="${W_}"/><rect x="43" y="28" width="14" height="14" fill="${W_}" stroke="${K}" stroke-width="4"/><g transform="rotate(24 60 12)"><rect x="54" y="3" width="13" height="16" rx="3" fill="${W_}" stroke="${K}" stroke-width="4"/></g><path d="M34 24l-9-9M30 36H17M68 32l12-4" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`,
  snake: `<rect x="12" y="6" width="76" height="88" rx="12" fill="${K}"/><rect x="20" y="14" width="60" height="50" rx="4" fill="#a3b84a"/><path d="M28 54V34h20v14h16" fill="none" stroke="#26330d" stroke-width="8"/><rect x="66" y="22" width="8" height="8" fill="#26330d"/><path d="M24 74h14M43 74h14M62 74h14M24 84h14M43 84h14M62 84h14" stroke="${W_}" stroke-width="6" stroke-linecap="round"/>`,
  flap: `<path d="M60 0h22v34H60zM60 100h22V74H60z" fill="${K}"/><path d="M12 54c0-12 9-20 21-20s20 8 20 18-8 20-21 20-20-8-20-18z" fill="${W_}" stroke="${K}" stroke-width="5"/><path d="M50 46l16 5-15 6z" fill="#ff9a1f" stroke="${K}" stroke-width="3"/><circle cx="41" cy="46" r="3.500" fill="${K}"/><path d="M8 50q12-4 18 8-12 6-20 0z" fill="${K}"/><path d="M26 34l7-19 7 18z" fill="#e8412f" stroke="${K}" stroke-width="3"/>`,
  draw: `<path d="M12 84c14-22 20 8 34-6s14 2 22-4" fill="none" stroke="${K}" stroke-width="6" stroke-linecap="round"/><path d="M34 66l6-20L74 12l15 15-34 34z" fill="${W_}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/><path d="M34 66l3-10 8 8z" fill="${K}"/>`,
  write: `<path d="M12 16h76a6 6 0 016 6v40a6 6 0 01-6 6H46L28 86V68H12a6 6 0 01-6-6V22a6 6 0 016-6z" fill="${W_}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/><path d="M22 36h30M22 51h16" stroke="${K}" stroke-width="6" stroke-linecap="round"/><path d="M48 52h30" stroke="#e8412f" stroke-width="6" stroke-dasharray="7 6"/>`,
  cap: `<rect x="12" y="10" width="76" height="80" rx="6" fill="${W_}" stroke="${K}" stroke-width="5"/><rect x="21" y="19" width="58" height="46" fill="${K}"/><circle cx="50" cy="42" r="15" fill="#ffc93c"/><circle cx="45" cy="39" r="2.500" fill="${K}"/><circle cx="56" cy="37" r="4" fill="${K}"/><path d="M43 49q8 5 14-2" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/><path d="M28 78h44" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`,
  who: `<circle cx="70" cy="28" r="15" fill="${W_}" stroke="${K}" stroke-width="5"/><path d="M46 90c0-24 8-36 24-36s24 12 24 36z" fill="${W_}" stroke="${K}" stroke-width="5"/><path d="M4 42h26l12 6q5 4-1 7H29v14H4z" fill="${K}"/>`,
  quiz: `<circle cx="50" cy="50" r="38" fill="${W_}" stroke="${K}" stroke-width="5"/><path d="M38 40q0-13 12-13t12 11c0 9-12 9-12 18" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="70" r="5" fill="${K}"/>`,
  prog: `<rect x="8" y="24" width="84" height="56" rx="9" fill="${K}"/><rect x="16" y="32" width="68" height="40" rx="4" fill="${W_}"/><path d="M34 8l16 16L66 8" fill="none" stroke="${K}" stroke-width="6" stroke-linecap="round"/><path d="M42 41l20 11-20 11z" fill="${K}"/>`,
  mini: `<rect x="10" y="10" width="36" height="36" rx="8" fill="${K}"/><rect x="54" y="10" width="36" height="36" rx="8" fill="${W_}" stroke="${K}" stroke-width="5"/><rect x="10" y="54" width="36" height="36" rx="8" fill="${W_}" stroke="${K}" stroke-width="5"/><rect x="54" y="54" width="36" height="36" rx="8" fill="${K}"/>`,
  paus: `<path d="M26 10h48l-6 36c-2 10-8 15-18 15s-16-5-18-15z" fill="${W_}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/><path d="M30 32h40l-3 15c-2 8-7 11-17 11s-15-3-17-11z" fill="#ffc93c"/><path d="M50 61v24M32 88h36" stroke="${K}" stroke-width="6" stroke-linecap="round"/><circle cx="44" cy="42" r="2.500" fill="${K}"/><circle cx="55" cy="48" r="2.500" fill="${K}"/>`
};
PIC.nyar = PIC.paus;
const picOf = g => `<svg class="pic" viewBox="0 0 100 100" aria-hidden="true">${PIC[g.id] || PIC[g.t] || PIC.quiz}</svg>`;

const SL = {
  hej: ['#ff6a5c', s => ['', 'Välkomna till Tolvslaget', `${S.players.filter(p => p.on).length || 'Alla'} spelare är med. En av er vinner. Resten får skylla på uppkopplingen.`]],
  prog: ['#7da2ff', s => [s.prog, 'program', 'Quiz, lögner och bilder som någon borde ha raderat.']],
  mini: ['#ffc21a', s => [s.mini, 'minigames', 'Korta, orättvisa och fullständigt avgörande.']],
  rundor: ['#c9a6ff', s => [s.rounds, 'rundor i lådan', 'Vi hinner inte alla. Den som klagar får köra alla.']],
  paus: ['#4fd8ea', s => ['', 'Vi tar pauser', 'Poängen sparas. Fyll på glaset, gå på toa, ring mamma. Sedan fortsätter vi precis där vi var.']],
  valj: ['#35d07f', s => ['', 'Ni bestämmer', 'När något är klart får en av er välja åt alla: program, minigame eller paus. Använd makten dåligt.']],
  drick: ['#ff9248', s => ['', 'Sämst dricker, bäst delar ut', `Sist på en fråga: ${sips(S.set.q)}. Bäst: ger bort lika många, till vem som helst. I minigames är det ${sips(S.set.sips)}. Valfri dryck räknas.`]],
  kor: ['#ff7ab8', s => ['', 'Då kör vi', 'Så här lång tid är kvar av 2026:']]
};
function slideHTML() {
  const s = S.show, [, f] = SL[s.k], [n, h, p] = f(s);
  return `<div class="wr wr-${s.k}"><div class="bars">${Array.from({ length: s.n }, (_, i) => `<i class="${i <= s.i ? 'on' : ''}"></i>`).join('')}</div><div class="shp" aria-hidden="true"><b></b><b></b><b></b><b></b></div><div class="wt">${n !== '' ? `<div class="dela huge num" data-count="${n}">${n}</div>` : ''}<h1 class="${n !== '' ? 'wh2' : 'wh'}">${esc(h)}</h1><p>${esc(p)}</p>${s.k === 'kor' ? '<div class="dela num wcd" id="cd2"></div>' : ''}</div></div>`;
}
// Siffran räknar upp när sidan visas
function countUp(root) { const e = $('[data-count]', root); if (!e || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const to = +e.dataset.count, t0 = performance.now(), D = Math.min(1400, 350 + to * 60); (function f(t) { if (!e.isConnected) return; const k = Math.min(1, (t - t0) / D); e.textContent = Math.round(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(f); })(t0); }

const tag = (can, v) => can ? `button type="button" data-p="${v}"` : 'div', end = can => can ? 'button' : 'div';
// can = den här skärmen får välja
function pickHTML(can) {
  const p = S.pick;
  if (p.step === 'kind') {
    const o = [p.prog && ['prog', 'Program', p.prog + ' kvar', '#7da2ff'], p.mini && ['mini', 'Minigame', p.mini + ' kvar', '#ffc21a'], !p.rested && ['paus', 'Paus', 'Alla får andas', '#4fd8ea']].filter(Boolean);
    return `<div class="kinds">${o.map(([v, t, s, c], i) => `<${tag(can, v)} class="kind" style="--c:${c};--i:${i}"><svg class="pic" viewBox="0 0 100 100" aria-hidden="true">${PIC[v]}</svg><span><b class="dela">${t}</b><small>${s}</small></span></${end(can)}>`).join('')}</div>`;
  }
  if (p.step === 'mini') return `<div class="tiles">${p.list.map((g, i) => `<${tag(can, g.id)} class="tile" style="--c:${g.color};--i:${i}">${picOf(g)}<b>${esc(g.title)}</b></${end(can)}>`).join('')}</div>`;
  if (p.step === 'prog') return `<div class="cards">${p.list.map((g, i) => `<${tag(can, g.id)} class="card" style="--c:${g.color};--i:${i};--r:${[-1.6, 1.2, 1.5, -1.1][i % 4]}deg">${picOf(g)}<b class="dela ${g.card.length > 42 ? 'lng' : ''}">${esc(g.card)}</b></${end(can)}>`).join('')}</div>`;
  return '';
}
const readHTML = () => { const g = S.pick.game; return `<div class="readc">${picOf(g)}${g.card !== g.title ? `<p>${esc(g.card)}</p>` : ''}<h1 class="big">${esc(g.title)}</h1></div>`; };
function flowColor() { if (!S) return null; if (S.scene === 'show') return SL[S.show.k][0]; if (S.scene === 'break') return '#4fd8ea'; if (S.scene === 'board') return S.board.color; if (S.scene === 'pick' && S.pick.step === 'read') return S.pick.game.color; return null; }
