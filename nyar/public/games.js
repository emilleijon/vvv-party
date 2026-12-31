/* Arkadspelen: liten pixelmotor + sex spel. Allt ritas i 160 px breda "pixlar". */
let ac = null; document.addEventListener('pointerdown', () => { try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch (e) { } }, { capture: true });
const blip = (f, d = .08, type = 'square', v = .05, to = 0, at = 0) => { if (!ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); };
const tune = (l, step = .09) => l.forEach((f, i) => f && blip(f, step * 1.4, 'square', .05, 0, i * step));
const SP = { W: '#ffffff', G: '#a9b4c2', K: '#17130e', O: '#ff9a1f', R: '#ff4b3e', Y: '#ffd23f', P: '#ff8fa3', N: '#3ddc84', B: '#8a5a33', C: '#fff6e4', D: '#c98b4a' };
const GULL = ['.....WWWW.......', '....WWWWWW......', '....WWWKWW......', '....WWWWWWOOO...', '....WWWWWWOO....', '.GGGWWWWW.......', 'GGGGGWWWWW......', 'KGGGGGWWWW......', '.KKGGWWWWW......', '...WWWWWW.......', '.....O..O.......', '.....O..O.......'];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, rnd = (a, b) => a + Math.random() * (b - a), any = l => l[Math.random() * l.length | 0];

function arcade(name, o) {
  set(`<canvas class="arc" id="arc" aria-label="${esc(name)}"></canvas>`); const cv = $('#arc'), w = main.clientWidth, h = innerHeight - cv.getBoundingClientRect().top - 16, W = 160, H = Math.round(Math.max(205, Math.min(275, 160 * h / w))), k = 3; cv.width = W * k; cv.height = H * k; cv.style.aspectRatio = W + '/' + H; if (H * w / 160 > h + 4) cv.style.width = h * 160 / H + 'px';
  const x = cv.getContext('2d'); let sh = 0, ps = [], fl = [], t0 = performance.now(), off = 0, last = t0, run = true, cnt = 4, over = false; const PRE = 2400;
  const g = {
    W, H, x, t: 0, over: false,
    r(c, a, b, w, h) { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); },
    txt(s, a, b, c = '#fff', z = 8, al = 'center') { x.font = z + 'px Pixel,monospace'; x.textAlign = al; x.textBaseline = 'top'; let q = z; while (x.measureText(s).width > W - 6 && q > 4) x.font = --q + 'px Pixel,monospace'; x.fillStyle = '#17130e'; x.fillText(s, Math.round(a) + 1, Math.round(b) + 1); x.fillStyle = c; x.fillText(s, Math.round(a), Math.round(b)); },
    spr(m, a, b, z = 1, flip) { m.forEach((l, j) => { for (let i = 0; i < l.length; i++) { const c = SP[l[flip ? l.length - 1 - i : i]]; if (c) { x.fillStyle = c; x.fillRect(Math.round(a) + i * z, Math.round(b) + j * z, z + (z % 1 ? .4 : 0), z + (z % 1 ? .4 : 0)); } } }); },
    burst(a, b, cs, n = 14, v = 70) { for (let i = 0; i < n; i++) { const d = rnd(0, 6.28), s = rnd(.2, 1) * v; ps.push({ x: a, y: b, vx: Math.cos(d) * s, vy: Math.sin(d) * s - v * .4, c: any(cs), l: rnd(.4, .9), z: any([1, 2, 2, 3]) }); } },
    say(s, a, b, c = '#ffd23f', z = 8, l = .8) { fl.push({ s, x: a, y: b, c, z, l, m: l }); }, shake(n) { if (!still) sh = Math.max(sh, n); },
    bar(f, c = '#ffd23f') { g.r('#17130e', 6, 5, W - 12, 6); g.r(c, 7, 6, (W - 14) * Math.max(0, Math.min(1, f)), 4); },
    end(v, ms) { if (over) return; over = g.over = true; hold = Date.now() + ms; draft = null; submit(v); }
  };
  o.init?.(g);
  const down = e => { e.preventDefault(); if (performance.now() - t0 - off < PRE || S.paused) return; const b = cv.getBoundingClientRect(); o.down?.(g, (e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H, e); };
  cv.addEventListener('pointerdown', down); if (o.move) { cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); o.move(g, (e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H); }); }
  const key = e => { if (o.key && performance.now() - t0 - off >= PRE) o.key(g, e.key, e); }; addEventListener('keydown', key);
  (function f() {
    if (!run) return; requestAnimationFrame(f); const n = performance.now(); let dt = Math.min(50, n - last); if (S?.paused) { off += n - last; last = n; return; } last = n; const e = n - t0 - off; g.t = Math.max(0, e - PRE); g.pre = e < PRE; x.setTransform(k, 0, 0, k, 0, 0); x.imageSmoothingEnabled = false;
    if (sh > .3) { x.translate(rnd(-sh, sh), rnd(-sh, sh)); sh *= .88; }
    o.frame(g, g.pre ? 0 : dt / 1000);
    ps = ps.filter(p => (p.l -= dt / 1000) > 0); for (const p of ps) { p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; p.vy += 190 * dt / 1000; g.r(p.c, p.x, p.y, p.z, p.z); }
    fl = fl.filter(p => (p.l -= dt / 1000) > 0); for (const p of fl) { p.y -= 16 * dt / 1000; g.txt(p.s, p.x, p.y, p.c, p.z); }
    if (g.pre) { x.fillStyle = 'rgba(23,19,14,.72)'; x.fillRect(-9, -9, W + 18, H + 18); g.txt(name, W / 2, H * .24, '#ffd23f', 12); o.hint.split('|').forEach((s, i) => g.txt(s, W / 2, H * .24 + 24 + i * 12, '#fff', 7)); const c = 3 - Math.floor(e / 800); if (c !== cnt) { cnt = c; blip(330, .09); } g.txt(String(c), W / 2, H * .6, '#fff', 32); } else if (cnt) { cnt = 0; if (o.zero) draft ??= 0; blip(880, .2); g.say('KÖR!', W / 2, H * .5, '#fff', 20, .5); }
    x.fillStyle = 'rgba(0,0,0,.10)'; for (let y = 0; y < H; y += 2) x.fillRect(0, y, W, .7);
  })();
  stopGame = () => { run = false; removeEventListener('keydown', key); }; return g;
}
const night = (g, a = 0) => { const C = ['#1b1f4a', '#161a3d', '#101330', '#0a0b20']; g.r(C[Math.min(3, a / 90 | 0)], -9, -9, g.W + 18, g.H + 18); for (let i = 0; i < 34; i++) { const y = ((i * 53 + a * (.3 + i % 3 * .2)) % (g.H + 10)); if ((i * 7 + (g.t / 300 | 0)) % 9) g.r(i % 4 ? '#8f97d8' : '#fff', (i * 37) % g.W, y, 1, 1); } };

/* ---------- skaka flaskan ---------- */
function tap(r) {
  let n = 0, jig = 0, fly = 0, alt = 0, top = 0, hit = 0; const D = 10000, MARK = [[8, 'LYKTSTOLPE'], [25, 'GRANNENS BALKONG'], [60, 'LISEBERGSHJULET'], [95, 'EN FÖRVÅNAD MÅS'], [130, 'NÅGONS DRÖNARE'], [175, 'HÖJDRÄDSLA'], [246, 'KARLATORNET'], [300, 'MOLN MED ÅSIKTER'], [330, 'EIFFELTORNET'], [420, 'FLYGLEDNINGEN RINGER'], [520, 'RYMDEN, TYP']];
  const bottle = (g, x, y, cork) => { g.r('#0f3d24', x - 14, y - 54, 28, 54); g.r('#1f7a44', x - 13, y - 53, 24, 52); g.r('#3aa566', x - 10, y - 50, 4, 44); g.r('#1f7a44', x - 9, y - 61, 18, 8); g.r('#d8a522', x - 6, y - 82, 12, 22); g.r('#ffd23f', x - 4, y - 82, 3, 22); g.r('#fff6e4', x - 13, y - 38, 26, 20); g.r('#ff4b3e', x - 9, y - 33, 18, 3); g.r('#17130e', x - 7, y - 27, 14, 2); if (cork) crk(g, x, y - 90, 0); };
  const crk = (g, x, y, s) => { if (s % 2) { g.r('#8a5a33', x - 5, y, 11, 7); g.r('#c98b4a', x - 4, y + 1, 9, 5); } else { g.r('#8a5a33', x - 4, y - 1, 8, 10); g.r('#c98b4a', x - 3, y, 6, 8); g.r('#8a5a33', x - 5, y - 2, 10, 3); } };
  arcade('KORKEN', {
    zero: 1, hint: 'SKAKA FLASKAN!|TRYCK SÅ FORT DU KAN', down(g, x, y) { if (g.t >= D) return; n++; draft = n; jig = 1; hit = performance.now(); blip(180 + n * 6, .05); if (n % 3 === 0) g.burst(g.W / 2, g.H - 112, ['#fff', '#ffe9a8'], 4, 40); if (n % 20 === 0) { g.say(any(['OJ!', 'MER!', 'HERREGUD', 'DET BUBBLAR', 'AKTA TAKET']), g.W / 2, 60, '#ffd23f', 10); g.shake(3); } },
    frame(g, dt) {
      const pr = 1 - Math.exp(-n / 45);
      if (!fly) {
        night(g); g.r('#2b2140', -9, g.H - 22, g.W + 18, 40); g.r('#3d2f5a', -9, g.H - 22, g.W + 18, 2); jig *= .86; const a = jig * (2 + pr * 7), bx = g.W / 2 + (still ? 0 : Math.sin(g.t / 12) * a), by = g.H - 20 + (still ? 0 : Math.cos(g.t / 9) * a * .5); bottle(g, bx, by, true);
        g.r('#17130e', 9, 40, 12, 112); const c = pr < .5 ? '#3ddc84' : pr < .8 ? '#ffd23f' : '#ff4b3e'; g.r(c, 11, 150 - pr * 108, 8, pr * 108); g.txt('TRYCK', 6, 158, '#fff', 5, 'left');
        g.txt(String(n), g.W / 2, 24, '#fff', 20); g.bar(1 - g.t / D);
        if (g.t >= D) { fly = g.t; top = n * 3; g.end(n, 4300); g.shake(8); blip(120, .5, 'sawtooth', .09, 900); g.burst(g.W / 2, g.H - 108, ['#fff', '#ffe9a8', '#ffd23f'], 50, 130); }
        return;
      }
      const k = Math.min(1, (g.t - fly) / 3000), PM = 1.3; alt = top * (1 - (1 - k) ** 3); const cam = Math.max(0, alt * PM - (g.H - 170)), gy = g.H - 108 + cam; night(g, cam);
      if (gy < g.H + 100) { g.r('#2b2140', -9, gy + 86, g.W + 18, 60); bottle(g, g.W / 2, gy + 88, false); if (k < .5) g.burst(g.W / 2, gy, ['#fff', '#ffe9a8'], 2, 60); }
      for (const [m, s] of MARK) { const y = gy - m * PM; if (y > 58 && y < g.H - 8) { g.r('#ffffff55', 4, y, g.W - 8, 1); g.txt(s, 5, y - 8, alt >= m ? '#ffd23f' : '#8f97d8', 5, 'left'); g.txt(m + ' M', g.W - 5, y - 8, '#8f97d8', 5, 'right'); } }
      crk(g, g.W / 2 + Math.sin(k * 9) * 12, gy - alt * PM - 6, k < 1 ? g.t / 70 | 0 : 0); g.txt(Math.round(alt) + ' METER', g.W / 2, 14, '#fff', 14); if (k === 1) g.txt(top < 60 ? 'PLOPP.' : top < 170 ? 'HYFSAT!' : top < 246 ? 'VILKEN SMÄLL!' : 'ÖVER KARLATORNET!', g.W / 2, 36, '#ffd23f', 9);
    }
  });
}

/* ---------- mikron ---------- */
function clock(r) {
  const T = r.target; let stop = 0, spin = 0, sv = 2, nag = rnd(3600, 4600), msg = '', ding = 0;
  arcade('MIKRON', {
    hint: `PIZZAN SKA HA EXAKT|${T},00 SEKUNDER|TRYCK FÖR ATT STOPPA`,
    down(g) { if (stop || g.t < 600) return; stop = g.t; const d = stop / 1000 - T, a = Math.abs(d); blip(990, .3); blip(990, .3, 'square', .05, 0, .4); g.shake(a < .3 ? 0 : 5); msg = a < .15 ? 'KÖKSMÄSTARE!' : a < .5 ? 'PERFEKT PIZZA!' : d < -3 ? 'EN ISBIT' : d < 0 ? 'KALL I MITTEN' : d < 3 ? 'LITE FÖR KNAPRIG' : 'RING BRANDKÅREN'; if (a < .5) { g.burst(g.W / 2, 110, ['#ffd23f', '#fff', '#3ddc84'], 40, 110); tune([523, 659, 784, 1047]); } else if (d > 0) blip(200, .6, 'sawtooth', .06, 60); g.end(Math.round(stop), 3400); },
    frame(g, dt) {
      const s = stop || g.t, d = stop / 1000 - T, burnt = stop && d >= .5, cold = stop && d <= -.5; g.r('#d9c7a3', -9, -9, g.W + 18, g.H + 18); for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) g.r((i + j) % 2 ? '#cdb98f' : '#e4d5b5', i * 28 - 4, j * 28 - 4, 27, 27); g.r('#7a5330', -9, 178, g.W + 18, g.H); g.r('#93683f', -9, 178, g.W + 18, 4);
      const hum = !stop && !g.pre && !still ? rnd(-.6, .6) : 0; x0 = 8 + hum; g.r('#17130e', x0 - 1, 57, 146, 122); g.r('#e8e8ec', x0, 58, 144, 118); g.r('#b9bac4', x0, 170, 144, 6); g.r('#17130e', x0 + 6, 66, 96, 96); g.r(stop ? '#3a2a18' : (g.t / 90 | 0) % 7 ? '#ffb84d' : '#ffa92e', x0 + 9, 69, 90, 90);
      // Farten varierar, så att det inte går att räkna varv
      if (!stop && dt) { sv += rnd(-1, 1) * dt * 14; sv = Math.max(.6, Math.min(5, sv)); spin += sv * dt; } const cx = x0 + 54, cy = 116, X = g.x; X.fillStyle = '#ffffff44'; X.beginPath(); X.ellipse(cx, cy + 4, 40, 34, 0, 0, 7); X.fill();
      X.fillStyle = burnt ? '#231a12' : '#c98b4a'; X.beginPath(); X.arc(cx, cy, 33, 0, 7); X.fill(); X.fillStyle = burnt ? '#3a2b1c' : cold ? '#dff1ff' : '#ffd15c'; X.beginPath(); X.arc(cx, cy, 28, 0, 7); X.fill(); for (let i = 0; i < 7; i++) { const a = spin + i * .9 * 1.02, q = i ? 18 : 0; g.r(burnt ? '#120c07' : cold ? '#8fc4ee' : '#d8402b', cx + Math.cos(a) * q - 4, cy + Math.sin(a) * q - 4, 8, 8); }
      if (cold) for (let i = 0; i < 9; i++) g.r('#fff', cx - 30 + (i * 23) % 60, cy - 28 + (i * 17) % 56, 2, 2); if (burnt && Math.random() < .5) g.burst(cx, cy - 20, ['#555', '#777', '#333'], 1, 30);
      g.r('#17130e', x0 + 106, 70, 34, 16); g.txt(stop ? (stop / 1000).toFixed(2).replace('.', ',') : g.pre ? '0,0' : g.t < 3000 ? (g.t / 1000).toFixed(1).replace('.', ',') : (g.t / 400 | 0) % 2 ? '-,-' : '', x0 + 123, 74, stop ? '#ffd23f' : '#ff4b3e', 7);
      for (let i = 0; i < 9; i++) g.r('#c4c5cf', x0 + 107 + i % 3 * 11, 92 + (i / 3 | 0) * 11, 9, 9); g.r('#ff4b3e', x0 + 107, 132, 31, 22); g.txt('STOPP', x0 + 123, 140, '#fff', 5);
      g.txt(`MÅL ${T},00 S`, g.W / 2, 14, '#fff', 11);
      if (!stop && !g.pre && g.t > nag) { nag = g.t + rnd(1300, 3400); g.say(any(['ÄR DEN KLAR?', 'JAG ÄR HUNGRIG', 'NÄSTAN...', 'VÄNTA', 'NU? NEJ.', 'LUKTAR DET?', 'TITTA INTE HIT', 'MOR ÄR LILLA...']), rnd(50, 110), rnd(186, 200), any(['#fff', '#ffd23f', '#ff8fa3']), 7, 1.1); blip(rnd(200, 600), .06, 'triangle'); }
      if (stop) { g.txt(msg, g.W / 2, 34, a_col(d), 10); g.txt((d > 0 ? '+' : '−') + Math.abs(d).toFixed(2).replace('.', ',') + ' S', g.W / 2, 190, '#fff', 12); } if (g.t > 32000 && !stop) this.down(g);
    }
  });
}
let x0 = 0; const a_col = d => Math.abs(d) < .5 ? '#1f9d55' : d < 0 ? '#5b9bff' : '#ff4b3e';

/* ---------- måsen och räkmackan ---------- */
function react(r) {
  let i = 0, st = 'w', at = 0, sig = 0, res = [], fe = 0, ft = '', gx = 0, wet = 0, lab = ''; const dl = r.delays, FE = ['BARA EN DUVA', 'EN PÅSE BLÅSER FÖRBI', 'NÅGON HOSTAR', 'MÅSEN GÄSPAR', 'DIN MOBIL VIBRERAR', 'FEL FÅGEL'];
  const next = g => { st = 'w'; at = g.t; fe = dl[i] > 2000 ? rnd(700, dl[i] - 700) : 1e9; ft = any(FE); lab = ''; };
  const done = (g, v) => { res.push(v); i++; at = g.t; st = 'p'; if (i === 3) { const m = res.reduce((a, b) => a + b) / 3; g.end(Math.max(60, Math.min(5000, Math.round(m))), 2600); } };
  arcade('MÅSEN', {
    hint: 'SKYDDA RÄKMACKAN!|TRYCK NÄR DET|BLIR GRÖNT', init(g) { next(g); },
    down(g) {
      if (st === 'w') { lab = 'DU SPRUTADE PÅ MACKAN'; wet = 2; g.burst(80, g.H - 62, ['#5cc8ff', '#fff', '#ffa58a'], 26, 80); g.shake(4); blip(140, .4, 'sawtooth', .07, 60); done(g, 1000); }
      else if (st === 'g') { const v = Math.min(2000, performance.now() - sig); lab = v < 260 ? any(['BLÖT MÅS!', 'RAKT I NÄBBEN!', 'MÅSEN ÄR KRÄNKT']) : v < 420 ? any(['TRÄFF!', 'DEN KOMMER TILLBAKA']) : any(['DEN HANN TA EN RÄKA', 'LITE SEGT']); wet = 1; g.burst(gx + 20, 96, ['#5cc8ff', '#fff', '#a9b4c2', '#fff'], 34, 110); g.shake(4); blip(900, .2, 'square', .06, 200); done(g, v); }
    },
    frame(g, dt) {
      const e = g.t - at; if (g.pre) at = 0; if (st === 'w' && !g.pre && e >= dl[i]) { st = 'g'; sig = 0; } if (st === 'g' && !sig) { sig = performance.now(); blip(1200, .12); }
      if (st === 'g' && performance.now() - sig > 2000) { lab = 'MACKAN ÄR BORTA'; wet = 0; blip(300, .6, 'sawtooth', .06, 80); done(g, 2000); } if (st === 'p' && i < 3 && e > 1500) next(g);
      const go = st === 'g'; g.r(go ? '#3ddc84' : '#8fd3f4', -9, -9, g.W + 18, g.H + 18); if (!go) { g.r('#fff3b0', 122, 26, 18, 18); for (let q = 0; q < 3; q++) g.r('#ffffff', ((q * 70 + g.t / 60) % 210) - 30, 36 + q * 19, 26, 5); }
      g.r(go ? '#28a862' : '#3b86b8', -9, g.H - 104, g.W + 18, 40); for (let q = 0; q < 9; q++) g.r('#ffffff66', (q * 21 + g.t / 90) % 180 - 10, g.H - 98 + q % 3 * 9, 8, 1);
      g.r('#8a5a33', -9, g.H - 66, g.W + 18, 80); for (let q = 0; q < 8; q++) g.r('#6d4425', q * 22 - 6, g.H - 66, 1, 80);
      const my = g.H - 62, gone = st === 'p' && lab === 'MACKAN ÄR BORTA'; g.r('#fff', 50, my + 8, 60, 5); g.r('#c4c5cf', 56, my + 13, 48, 2); if (!gone) { g.r('#c98b4a', 56, my + 2, 48, 6); g.r('#3ddc84', 55, my, 50, 3); g.r('#fff8d6', 60, my - 3, 40, 4); for (let q = 0; q < 6; q++) { g.r('#ff9d86', 60 + q * 7, my - 7 - q % 2 * 2, 6, 4); g.r('#ffc9ba', 61 + q * 7, my - 7 - q % 2 * 2, 2, 2); } g.r('#ffe04a', 78, my - 13, 7, 4); }
      let gy = 58; gx = 8 + Math.sin(g.t / 700) * 4; if (go) { const p = Math.min(1, (performance.now() - sig) / 420); gx = 12 + p * 34; gy = 58 + p * (my - 100); } else if (st === 'p' && (wet === 1 || gone)) { const p = Math.min(1, e / 1100); gx = 46 - p * 90; gy = 90 - p * 90; } else g.r('#6d4425', gx + 14, 82, 6, my - 60);
      g.spr(GULL, gx, gy, 2); if (go || (st === 'p' && wet === 1)) { const up = (g.t / 70 | 0) % 2; g.r('#a9b4c2', gx + 2, gy + (up ? -4 : 16), 14, 5); } if (go) g.r('#ff4b3e', gx + 14, gy + 4, 2, 2);
      if (st === 'w' && e > fe && e < fe + 650) { g.r('#fff', 10, 118, g.W - 20, 15); g.txt(ft, g.W / 2, 122, '#ff4b3e', 6); if (e - fe < 20) blip(420, .08, 'triangle'); }
      if (go) { g.txt('SPRUTA!', g.W / 2, 24, '#fff', 20); } else if (st === 'w') g.txt(`FÖRSÖK ${i + 1} AV 3`, g.W / 2, 14, '#fff', 8);
      if (st === 'p') { g.txt(lab, g.W / 2, 20, '#fff', 9); g.txt(Math.round(res.at(-1)) + ' MS', g.W / 2, 38, '#ffd23f', 14); if (i === 3) g.txt('SNITT ' + Math.round(res.reduce((a, b) => a + b) / 3) + ' MS', g.W / 2, 62, '#17130e', 9); }
      res.forEach((v, q) => g.r(v < 300 ? '#3ddc84' : v < 1000 ? '#ffd23f' : '#ff4b3e', 6 + q * 9, g.H - 10, 7, 5));
    }
  });
}

/* ---------- färgkaos ---------- */
function stroop() {
  const N = ['RÖD', 'BLÅ', 'GUL', 'GRÖN'], C = ['#ff5a48', '#5b9bff', '#ffd23f', '#3ddc84'], D = 20000; let a = 0, w = 0, sc = 0, cb = 0, ord = [0, 1, 2, 3], pop = 0, right = 0, bad = 0; const nx = () => { let b; do b = Math.random() * 4 | 0; while (b === a); a = b; w = Math.random() < .2 ? a : Math.random() * 4 | 0; pop = 1; }; nx();
  const box = (g, i) => [6 + i % 2 * 76, g.H - 86 + (i / 2 | 0) * 42, 72, 38];
  arcade('FÄRGKAOS', {
    zero: 1, hint: 'VILKEN FÄRG|HAR ORDET?|STRUNTA I TEXTEN', down(g, x, y) {
      if (g.t >= D) return; for (let i = 0; i < 4; i++) { const [bx, by, bw, bh] = box(g, i); if (x < bx - 2 || x > bx + bw + 2 || y < by - 2 || y > by + bh + 2) continue;
        if (ord[i] === a) { sc++; cb++; right++; blip(400 + Math.min(cb, 14) * 60, .08); g.burst(g.W / 2, 84, [C[a], '#fff'], 10, 80); if (cb % 5 === 0) { g.say('KOMBO X' + cb, g.W / 2, 60, '#ffd23f', 12); g.shake(3); } if (right % 7 === 0) { const o = ord.join(); do ord.sort(() => Math.random() - .5); while (ord.join() === o); g.say('KNAPPARNA FLYTTAR!', g.W / 2, g.H - 102, '#fff', 7, 1); blip(300, .2, 'triangle', .08, 900); } }
        else { sc--; cb = 0; bad = 1; g.shake(6); blip(110, .25, 'sawtooth', .07); navigator.vibrate?.(60); g.say(any(['NEJ', 'FEL', 'LÄS INTE!', 'HJÄRNAN...']), g.W / 2, 60, '#ff5a48', 11); } draft = sc; nx(); return; }
    },
    frame(g, dt) {
      const b = g.t / 260 | 0; g.r('#17130e', -9, -9, g.W + 18, g.H + 18); for (let j = 0; j * 20 < g.H; j++) for (let i = 0; i < 8; i++) { const q = (i * 5 + j * 3 + b * 7) % 11; g.r(q < 4 && !still ? ['#3a1f5c', '#1f3a5c', '#5c1f45', '#1f5c44'][q] : '#1c1530', i * 20, j * 20, 19, 19); } bad *= .9; pop *= .86;
      const y0 = 26; g.r('#17130e', g.W / 2 - 1, 12, 2, y0 - 12); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i - 2) ** 2 + (j - 2) ** 2 < 7) g.r((i + j + b) % 3 ? '#c4c5cf' : '#fff', g.W / 2 - 10 + i * 4, y0 + j * 4, 3, 3);
      const k = g.t / D, wob = still ? 0 : k * 9, fx = g.W / 2 + Math.sin(g.t / 170) * wob; g.r('#17130e', 6, 66, g.W - 12, 48); if (g.t < D) { const X = g.x; X.save(); X.translate(fx, 90); if (!still) X.rotate(Math.sin(g.t / 230) * k * .22); g.txt(N[w], 0, -11 - pop * 5, C[a], 24 + pop * 6 | 0); X.restore(); }
      g.txt(String(sc), 10, 16, '#fff', 14, 'left'); if (cb > 2) g.txt('X' + cb, g.W - 10, 18, '#ffd23f', 10, 'right'); for (let i = 0; i < 4; i++) { const [bx, by, bw, bh] = box(g, i); g.r('#17130e', bx, by + 2, bw, bh); g.r('#fff6e4', bx, by, bw, bh - 3); g.x.font = '10px Pixel,monospace'; g.x.textAlign = 'center'; g.x.textBaseline = 'top'; g.x.fillStyle = '#17130e'; g.x.fillText(N[ord[i]], bx + bw / 2, by + 13); } g.bar(1 - k);
      if (g.t >= D && !g.over) { g.end(sc, 2400); tune(sc > 14 ? [523, 659, 784, 1047] : [392, 330, 262]); } if (g.over) { g.txt(sc + ' RÄTT', g.W / 2, 74, '#fff', 14); g.txt(sc > 22 ? 'ÄR DU EN ROBOT?' : sc > 14 ? 'STARK HJÄRNA' : sc > 6 ? 'HJÄRNAN ÄR SVETTIG' : 'HJÄRNAN HAR GÅTT HEM', g.W / 2, 96, '#ffd23f', 7); }
    }
  });
}

/* ---------- masken ---------- */
function snake() {
  const D = 45000, L = '#a3b84a', K_ = '#26330d', Q = 15, Z = 9, ox = 12, oy = 24; let s, d, q, f, sc, best = 0, step, acc, dead = 0, sx = null; const food = () => { do f = [Math.random() * Q | 0, Math.random() * Q | 0]; while (s.some(p => p[0] === f[0] && p[1] === f[1])); }, reset = () => { s = [[5, 7], [4, 7], [3, 7]]; d = [1, 0]; q = []; sc = 0; step = 165; acc = 0; food(); }; reset(); if (location.hostname === '127.0.0.1') window.ARC = () => ({ s, d, f, q, Q, dead, best });
  const turn = n => { const l = q.at(-1) || d; if (q.length < 3 && l[0] !== -n[0] && l[1] !== -n[1] && (l[0] !== n[0] || l[1] !== n[1])) { q.push(n); blip(240, .03, 'square', .03); } }, pad = g => { const cy = oy + Q * Z + 10, m = (g.H - cy) / 2 + cy, u = Math.min(22, (g.H - cy) / 3 - 1); return [[[0, -1], 80, m - u, u, '2'], [[-1, 0], 80 - 40, m, u, '4'], [[1, 0], 80 + 40, m, u, '6'], [[0, 1], 80, m + u, u, '8']]; };
  arcade('MASKEN', {
    zero: 1, hint: 'ÄT KORV. KROCKA INTE.|SVEP ELLER TRYCK|PÅ KNAPPARNA', down(g, x, y) { if (y > oy + Q * Z + 6) { const p = pad(g).sort((a, b) => Math.hypot((x - a[1]) * .7, y - a[2]) - Math.hypot((x - b[1]) * .7, y - b[2]))[0]; turn(p[0]); sx = null; } else sx = [x, y]; },
    move(g, x, y) { if (!sx) return; const a = x - sx[0], b = y - sx[1]; if (Math.max(Math.abs(a), Math.abs(b)) < 9) return; turn(Math.abs(a) > Math.abs(b) ? [Math.sign(a), 0] : [0, Math.sign(b)]); sx = [x, y]; },
    key(g, k, e) { const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k]; if (m) { e.preventDefault(); turn(m); } },
    frame(g, dt) {
      if (!g.over && dt) { if (dead) { if (g.t > dead) { dead = 0; reset(); } } else { acc += dt * 1000; while (acc > step && !dead) { acc -= step; if (q.length) d = q.shift(); const h = [s[0][0] + d[0], s[0][1] + d[1]]; if (h[0] < 0 || h[1] < 0 || h[0] >= Q || h[1] >= Q || s.slice(0, -1).some(p => p[0] === h[0] && p[1] === h[1])) { dead = g.t + 1000; g.shake(5); blip(200, .4, 'square', .06, 50); g.say(any(['AJ, VÄGGEN', 'DÄR VAR SVANSEN', 'GAME OVER', 'BATTERIET HÅLLER ÄNDÅ']), g.W / 2, 80, K_, 7, 1); break; } s.unshift(h); if (h[0] === f[0] && h[1] === f[1]) { sc++; best = Math.max(best, sc); draft = best; step = Math.max(78, step - 6); blip(660, .06); blip(880, .08, 'square', .05, 0, .06); food(); } else s.pop(); } } if (g.t >= D) { g.end(best, 2200); tune([784, 784, 659, 523]); } }
      g.r('#2f3b52', -9, -9, g.W + 18, g.H + 18); g.r('#17130e', ox - 6, 3, Q * Z + 12, oy + Q * Z + 4); g.r(L, ox - 4, 5, Q * Z + 8, oy + Q * Z); const T = (t, x, y, a) => { g.x.font = '7px Pixel,monospace'; g.x.textAlign = a; g.x.textBaseline = 'top'; g.x.fillStyle = K_; g.x.fillText(t, x, y); }; T('KORV ' + sc, ox - 1, 9, 'left'); T('BÄST ' + best, ox + Q * Z + 1, 9, 'right'); g.r(K_, ox - 2, 19, (Q * Z + 4) * Math.max(0, 1 - g.t / D), 2);
      g.r(K_, ox - 2, oy - 2, Q * Z + 4, Q * Z + 4); g.r(L, ox - 1, oy - 1, Q * Z + 2, Q * Z + 2); if (!dead || (g.t / 120 | 0) % 2) s.forEach((p, i) => { g.r(K_, ox + p[0] * Z, oy + p[1] * Z, Z - 1, Z - 1); if (!i) g.r(L, ox + p[0] * Z + 3, oy + p[1] * Z + 2, 2, 2); }); const fx = ox + f[0] * Z, fy = oy + f[1] * Z; g.r(K_, fx, fy + 2, 8, 4); g.r(L, fx + 2, fy + 3, 4, 1);
      for (const [v, x, y, u, n] of pad(g)) { g.r('#17130e', x - 18, y - u / 2 + 1, 36, u - 3); g.r('#d5d9e2', x - 18, y - u / 2, 36, u - 4); const X = g.x; X.fillStyle = '#17130e'; X.beginPath(); const c = [x, y - 2], e = 4; X.moveTo(c[0] + v[0] * e, c[1] + v[1] * e); X.lineTo(c[0] - v[0] * e / 2 + v[1] * e, c[1] - v[1] * e / 2 + v[0] * e); X.lineTo(c[0] - v[0] * e / 2 - v[1] * e, c[1] - v[1] * e / 2 - v[0] * e); X.fill(); }
      if (g.over) { g.r(L, ox + 8, 70, Q * Z - 16, 34); T('TIDEN ÄR UTE', 80, 76, 'center'); T('BÄST: ' + best, 80, 90, 'center'); }
    }
  });
}

/* ---------- flaxa hem ---------- */
function flap() {
  const D = 45000; let y, vy, pipes, dist, sc, best = 0, dead = 0, wing = 0; const reset = () => { y = 90; vy = -110; pipes = []; dist = 0; sc = 0; }; reset(); if (location.hostname === '127.0.0.1') window.ARC = () => ({ y, vy, pipes, dead, sc, best }); const jump = () => { vy = -128; wing = 1; blip(520, .07, 'triangle', .09, 760); };
  const bot = (g, x, y, h, up) => { const c = up ? -1 : 1, R = (q, dx, a, w, b) => { const yy = up ? y - a - b : y + a; g.r(q, x + dx, yy, w, b); }; R('#0f3d24', -1, 26, 28, h); R('#1f7a44', 0, 26, 26, h); R('#3aa566', 3, 28, 4, h); R('#1f7a44', 5, 20, 16, 7); R('#d8a522', 7, 3, 12, 18); R('#ffd23f', 9, 3, 3, 18); R('#c98b4a', 8, 0, 10, 4); R('#fff6e4', 0, 42, 26, 16); R('#ff4b3e', 4, 47, 18, 3); };
  arcade('FLAXA HEM', {
    zero: 1, hint: 'EN MÅS SKA HEM|FRÅN KROGEN.|TRYCK FÖR ATT FLAXA', down(g) { if (g.over) return; if (dead) { if (g.t > dead) { dead = 0; reset(); jump(); } } else jump(); }, key(g, k, e) { if (k === ' ') { e.preventDefault(); this.down(g); } },
    frame(g, dt) {
      const fl = g.H - 16; if (!g.over && dt) {
        if (!dead) { vy += 390 * dt; y += vy * dt; const v = Math.min(92, 58 + sc * 2); dist += v * dt; for (const p of pipes) p.x -= v * dt; if (!pipes.length || pipes.at(-1).x < g.W - 88) pipes.push({ x: g.W + 8, c: rnd(68, fl - 58), gap: Math.max(58, 84 - sc * 1.5) }); pipes = pipes.filter(p => p.x > -34); for (const p of pipes) { if (!p.ok && p.x + 26 < 34) { p.ok = 1; sc++; if (sc > best) { best = sc; draft = best; } blip(880, .07); if (sc % 5 === 0) g.say(any(['SNART HEMMA', 'KEBAB?', 'SNYGGT!', 'RINGER EXET']), g.W / 2, 50, '#ffd23f', 9); } if (p.x < 52 && p.x + 26 > 32 && (y < p.c - p.gap / 2 || y + 13 > p.c + p.gap / 2)) hit(g); } if (y > fl - 14 || y < -20) hit(g); } else { vy += 390 * dt; y = Math.min(fl - 12, y + vy * dt); }
        if (g.t >= D) { g.end(best, 2200); tune([523, 659, 784, 659, 1047]); }
      }
      night(g, 0); { const M = g.x; M.fillStyle = '#ffe9a8'; M.beginPath(); M.arc(28, 40, 11, 0, 7); M.fill(); M.fillStyle = '#1b1f4a'; M.beginPath(); M.arc(33, 37, 10, 0, 7); M.fill(); } for (let i = 0; i < 9; i++) { const h = 22 + (i * 37) % 44, xx = ((i * 27 - dist * .3) % 243 + 243) % 243 - 40; g.r('#262b5e', xx, fl - h, 22, h); for (let q = 0; q < 6; q++) if ((i * 3 + q) % 3) g.r('#ffd98a', xx + 4 + q % 2 * 9, fl - h + 6 + (q / 2 | 0) * 11, 4, 4); }
      for (const p of pipes) { bot(g, p.x, p.c - p.gap / 2, 260, true); bot(g, p.x, p.c + p.gap / 2, 260, false); } g.r('#3d2f5a', -9, fl, g.W + 18, 30); for (let i = 0; i < 12; i++) g.r('#5a4780', ((i * 16 - dist) % 192 + 192) % 192 - 16, fl + 4, 8, 2);
      wing *= .88; const X = g.x; X.save(); X.translate(42, y + 6); X.rotate(dead ? 2.6 : Math.max(-.35, Math.min(.6, vy / 330))); g.spr(GULL.slice(0, 10), -11, -6, 1.35); g.r('#a9b4c2', -8, wing > .4 ? 5 : -5, 11, 4); g.r('#ff4b3e', -3, -10, 7, 3); g.r('#ffd23f', -2, -13, 5, 3); g.r('#ff4b3e', -1, -15, 3, 2); X.restore();
      g.txt(String(sc), g.W / 2, 18, '#fff', 20); g.txt('BÄST ' + best, g.W - 6, 16, '#ffd23f', 6, 'right'); g.bar(1 - g.t / D); if (dead && !g.over) g.txt(g.t > dead ? 'TRYCK FÖR NY MÅS' : '', g.W / 2, 124, '#fff', 8); if (g.over) { g.txt('TIDEN ÄR UTE', g.W / 2, 90, '#fff', 11); g.txt(best + (best === 1 ? ' FLASKA' : ' FLASKOR'), g.W / 2, 110, '#ffd23f', 10); }
    }
  });
  function hit(g) { if (dead) return; dead = g.t + 500; vy = -90; g.shake(7); g.burst(42, y, ['#fff', '#a9b4c2', '#fff'], 22, 80); blip(260, .4, 'sawtooth', .07, 60); g.say(any(['KRASCH', 'DÄR STOD EN FLASKA', 'MÅSEN SER DUBBELT', 'VEM STÄLLDE DEN DÄR?']), g.W / 2, 84, '#ff4b3e', 7, 1.2); }
}
