const R = Math.PI / 180;
export const km = (a, b) => { const s = Math.sin((b.lat - a.lat) * R / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin((b.lng - a.lng) * R / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(s))); };

/** Räknar ut poäng (max 1000 per runda) och vem som dricker. part = alla spelare som är med. */
export function score(c, part, set, act = new Set(part)) {
  const it = c.it, A = c.ans, rows = part.map(pid => ({ pid, pts: 0 })), row = p => rows.find(r => r.pid === p), out = { rows, t: it.t, fact: it.fact };
  // Rankad runda: bäst får 1000, sedan jämnt nedåt till 100. Lika resultat får lika poäng.
  const rank = (val, low) => {
    const l = rows.filter(r => A[r.pid] && val(A[r.pid]) != null).sort((x, y) => (val(A[x.pid]) - val(A[y.pid])) * (low ? 1 : -1));
    l.forEach((r, i) => { const v = val(A[r.pid]); r.pos = i && val(A[l[i - 1].pid]) === v ? l[i - 1].pos : i; r.pts = l.length === 1 ? 1000 : Math.round((1000 - 900 * r.pos / (l.length - 1)) / 10) * 10; });
  };
  if (it.t === 'geo') {
    out.a = { lat: it.lat, lng: it.lng, name: it.name };
    for (const r of rows) { const a = A[r.pid]; if (!a) continue; r.lat = a.lat; r.lng = a.lng; r.km = km(a, it); r.pts = r.km < .1 ? 1000 : Math.round(Math.max(1000 * Math.exp(-r.km / set.geo), 300 * Math.exp(-r.km / 1500))); }
  } else if (it.t === 'quiz') {
    out.a = it.a; out.count = it.opts.map((_, i) => rows.filter(r => A[r.pid]?.v === i).map(r => r.pid));
    for (const r of rows) { const a = A[r.pid]; if (!a) continue; r.v = a.v; r.ok = a.v === it.a; if (r.ok) r.pts = Math.round((500 + 500 * a.left) / 10) * 10; }
  } else if (it.t === 'near') {
    out.a = it.a; out.unit = it.unit; for (const r of rows) if (A[r.pid]) { r.v = A[r.pid].v; r.d = Math.abs(r.v - it.a); }
    rank(a => Math.abs(a.v - it.a), true);
  } else if (it.t === 'who') {
    const n = {}; for (const r of rows) if (A[r.pid]) { r.v = A[r.pid].v; n[r.v] = (n[r.v] || 0) + 1; }
    const top = Math.max(0, ...Object.values(n)); out.votes = n; out.top = Object.keys(n).filter(k => n[k] === top);
    for (const r of rows) if (r.v && out.top.includes(r.v)) r.pts = 300;
  } else if (it.t === 'bluff' || it.t === 'write' || it.t === 'draw') {
    const ch = c.choices || Object.entries(A).map(([p, a]) => ({ id: p, v: a.v, by: [p] }));
    out.choices = ch.map(x => ({ id: x.id, v: x.v, by: x.by, truth: x.truth, votes: Object.keys(c.votes).filter(p => c.votes[p] === x.id) })).sort((a, b) => b.votes.length - a.votes.length);
    if (it.t === 'bluff') { out.a = (out.choices.find(x => x.truth) || { v: it.a }).v; for (const x of out.choices) { if (x.truth) x.votes.forEach(p => { const r = row(p); if (r) { r.pts += 500; r.ok = true; } }); else x.by.forEach(p => { const r = row(p); if (r) { r.pts += 250 * x.votes.length; r.fool = (r.fool || 0) + x.votes.length; } }); } for (const r of rows) r.pts = Math.min(1000, r.pts); }
    else for (const x of out.choices) x.by.forEach(p => { const r = row(p); if (r) { r.n = x.votes.length; r.pts = Math.min(1000, 100 + 250 * x.votes.length); } });
  } else {
    for (const r of rows) if (A[r.pid]) r.v = A[r.pid].v;
    if (it.t === 'clock') { out.a = it.a * 1000; rank(a => Math.abs(a.v - out.a), true); }
    else rank(a => a.v, it.t === 'react');
    if (['tap', 'stroop', 'snake', 'flap'].includes(it.t)) for (const r of rows) if (!(r.v > 0)) r.pts = 0; // noll är noll, även om alla fick det
  }
  rows.sort((a, b) => b.pts - a.pts);
  klunkar(c, out, act, set);
  return out;
}

export const ARC = new Set(['tap', 'react', 'clock', 'stroop', 'snake', 'flap']);
/** Vem som vann och kom sist, vem som dricker (lose) och vem som delar ut (give). Den som inte är ansluten räknas inte som sist. */
function klunkar(c, out, act, set) {
  const A = c.ans, l = out.rows.filter(r => act.has(r.pid)), sip = out.sip = { lose: [], give: [] }; out.win = []; out.last = [];
  if (out.t === 'who') { if (set.drink) sip.lose = Object.entries(out.votes).sort((a, b) => b[1] - a[1]).map(([pid, n]) => ({ pid, n })); return; }
  if (l.length < 2) return; const n = ARC.has(out.t) && !(c.of > 1) ? set.sips : set.q ?? 1;
  const deal = () => { if (set.drink) { sip.lose = out.last.map(pid => ({ pid, n })); sip.give = out.win.map(pid => ({ pid, n, to: null })); } };
  if (out.t === 'geo' && l.some(r => r.km != null)) { // närmast vinner även när poängen blir lika
    const k = r => r.km ?? Infinity, a = Math.min(...l.map(k)), b = Math.max(...l.map(k));
    if (a < b) { out.win = l.filter(r => k(r) === a).map(r => r.pid); out.last = l.filter(r => k(r) === b).map(r => r.pid); } return deal();
  }
  const hi = l[0].pts, lo = l.at(-1).pts;
  if (hi > lo) {
    let w = l.filter(r => r.pts === hi); const first = r => A[r.pid]?.at ?? Infinity;
    if (w.length > 1 && (['quiz', 'bluff'].includes(out.t) || w.length > 2)) w = [w.sort((a, b) => first(a) - first(b))[0]]; // lika bra: snabbast vinner
    out.win = w.map(r => r.pid);
  }
  if (hi > lo || !hi) out.last = l.filter(r => r.pts === lo).map(r => r.pid);
  deal();
}
