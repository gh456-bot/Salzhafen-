// Autos: Karosserie aus Seitenprofil gezogen, dazu Glas, Lampen, Felgen. Vorne ist +z.
const SPECS = {
  wolf: { name: 'Falk Wolf GTI', L: 4.2, W: 1.8, H: 1.48, wb: 2.6, r: .33, top: 42, acc: 11, grip: 1, val: 6000, belt: .92, nose: [[2.08, .5], [2.02, .72], [1.75, .84], [1.05, .94]], tail: [[-1.7, .98], [-2.03, .92], [-2.08, .55]], gh: [[1.2, .9], [.42, 1.44], [-.5, 1.48], [-1.5, 1.4], [-1.95, .94]], pil: [-.35, -1.35], cols: [0xc1121f, 0xf4f4f0, 0x1d3557, 0x3a3f45, 0x6c9a8b] },
  bayro: { name: 'Bayro B5', L: 4.9, W: 1.88, H: 1.46, wb: 2.95, r: .35, top: 48, acc: 13, grip: 1.05, val: 14000, belt: .93, nose: [[2.43, .5], [2.4, .74], [2.1, .87], [1.2, .95]], tail: [[-1.7, 1.02], [-2.36, .99], [-2.43, .55]], gh: [[1.22, .93], [.4, 1.42], [-.4, 1.46], [-1.1, 1.38], [-1.95, 1]], pil: [-.3, -1.25], cols: [0x101418, 0x27466b, 0xb9c0c6, 0x5a1a22, 0xeeeeea] },
  zuffen: { name: 'Zuffen 9X', L: 4.5, W: 1.9, H: 1.29, wb: 2.45, r: .36, top: 57, acc: 18, grip: 1.25, val: 38000, belt: .84, nose: [[2.2, .42], [2.12, .66], [1.75, .83], [1, .84]], tail: [[-1.3, .95], [-2.05, .86], [-2.2, .52]], gh: [[1.02, .82], [.22, 1.25], [-.35, 1.29], [-1, 1.15], [-1.85, .86]], pil: [-.55], cols: [0xf6c500, 0xd8dcdf, 0x0a7a5a, 0xe4572e, 0x15181b], spoiler: 1 },
  toro: { name: 'Toro Furia', L: 4.6, W: 2.02, H: 1.15, wb: 2.7, r: .37, top: 64, acc: 23, grip: 1.4, val: 85000, belt: .74, nose: [[2.28, .34], [2.22, .56], [1.7, .7], [.95, .8]], tail: [[-1.4, .9], [-2.15, .86], [-2.26, .5]], gh: [[1.12, .72], [.15, 1.12], [-.35, 1.15], [-.95, 1.04], [-1.9, .84]], pil: [-.6], cols: [0x8ac926, 0xff7b00, 0xe3170a, 0x5f0f9f, 0x00a6c7], spoiler: 2 },
  kasten: { name: 'Stern Kasten G', L: 4.7, W: 1.95, H: 1.95, wb: 2.85, r: .42, top: 41, acc: 11, grip: .9, val: 26000, belt: 1.2, nose: [[2.3, .6], [2.28, 1.06], [2.1, 1.17], [1.15, 1.22]], tail: [[-2.1, 1.24], [-2.3, 1.2], [-2.32, .6]], gh: [[1.12, 1.18], [.8, 1.9], [0, 1.95], [-1.9, 1.93], [-2.24, 1.22]], pil: [-.2, -1.15], cols: [0x15181b, 0x5b6236, 0xe8e8e4, 0x6d7a86], heavy: 1.5 },
  pritsche: { name: 'Pritsche V8', L: 5.3, W: 1.98, H: 1.82, wb: 3.3, r: .42, top: 40, acc: 11, grip: .85, val: 11000, belt: 1.12, nose: [[2.6, .6], [2.57, .98], [2.35, 1.1], [1.5, 1.15]], tail: [[-2.45, 1.14], [-2.6, 1.12], [-2.62, .6]], gh: [[1.5, 1.12], [.82, 1.76], [.2, 1.82], [-.55, 1.79], [-.75, 1.14]], pil: [.12], cols: [0xa4161a, 0x33415c, 0xd9d9d4, 0x7f5539], bed: 1, heavy: 1.5 },
  bulli: { name: 'Falk Bulli', L: 4.95, W: 1.94, H: 2, wb: 3, r: .34, top: 36, acc: 8, grip: .8, val: 8000, belt: 1.12, nose: [[2.42, .55], [2.36, .85], [2.2, 1.02], [1.95, 1.1]], tail: [[-2.2, 1.15], [-2.42, 1.1], [-2.44, .55]], gh: [[2.05, 1.06], [1.3, 1.92], [.4, 2], [-1.95, 1.96], [-2.34, 1.12]], pil: [.7, -.85], cols: [0x2a9d8f, 0xe9c46a, 0xf1f1ec, 0x3d5a80, 0xbc6c25], heavy: 1.6 },
};
Object.assign(SPECS, {
  polizei: { ...SPECS.bayro, name: 'Streifenwagen', top: 49, acc: 15, grip: 1.15, val: 9000, cols: [0xf1f3f4], police: 1 },
  sek: { ...SPECS.kasten, name: 'SEK-Wagen', top: 52, acc: 17, grip: 1.15, val: 15000, cols: [0x1d2f4f], police: 1 },
  taxi: { ...SPECS.bayro, name: 'Taxi', val: 9000, cols: [0xe9dfb5], taxi: 1 },
});
const TRAFFIC = ['wolf', 'wolf', 'bayro', 'bayro', 'bulli', 'pritsche', 'kasten', 'taxi', 'zuffen', 'wolf', 'bulli', 'toro'];

// Normalen weich machen, aber echte Kanten scharf lassen
function crease(g, cos = .78) {
  if (g.index) g = g.toNonIndexed(); g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, m = new Map, key = i => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`, src = n.array.slice();
  for (let i = 0; i < p.count; i++) { const k = key(i); m.has(k) ? m.get(k).push(i) : m.set(k, [i]); }
  for (const l of m.values()) for (const i of l) {
    let x = 0, y = 0, z = 0; const a = src[i * 3], b = src[i * 3 + 1], c = src[i * 3 + 2];
    for (const j of l) { const d = src[j * 3], e = src[j * 3 + 1], f = src[j * 3 + 2]; if (a * d + b * e + c * f > cos) { x += d; y += e; z += f; } }
    const q = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / q, y / q, z / q);
  }
  return g;
}
/* Karosserie als glatte Fläche: für jede Stelle entlang des Autos und jede Höhe gibt S() den Punkt auf dem Blech.
   Die Normalen kommen direkt aus der Fläche, deshalb spiegelt der Lack ohne Knicke. Lampen, Grill und Fugen liegen als Aufkleber auf derselben Fläche. */
const LOOK = {
  wolf: { n: 2.7, cr: .085, hump: .02, lamp: [.5, .9, .062, .05], grill: [0, .47, .045, 0], low: [0, .72, .1, .3], tail: [.5, .93, .075, .05], tailY: .2, spokes: 5, red: 1 },
  bayro: { n: 2.8, cr: .085, hump: .02, lamp: [.45, .9, .058, .045], kidney: 1, low: [0, .74, .09, .3], tail: [.42, .94, .06, .045], tailY: .15, spokes: 10, chrome: 1 },
  zuffen: { n: 2.4, cr: .08, hump: .05, lamp: [.56, .88, .1, .1], oval: 1, low: [0, .78, .075, .26], tail: [0, .95, .028, .05], tailY: .13, spokes: 5, dark: 1 },
  toro: { n: 2.9, cr: .05, hump: .05, lamp: [.5, .92, .02, .045], slash: 1, low: [.3, .86, .085, .3], tail: [.4, .94, .035, .05], tailY: .16, spokes: 5, dark: 1 },
  kasten: { n: 5.5, cr: .05, hump: 0, round: [.72, .125], grill: [0, .5, .13, 1], low: [0, .8, .07, .42], tail: [.8, .94, .11, .11], tailY: .3, spokes: 6, clad: 1, dark: 1 },
  pritsche: { n: 4.2, cr: .06, hump: .01, lamp: [.6, .92, .1, .1], grill: [0, .56, .13, 1], low: [0, .7, .07, .42], tail: [.8, .95, .15, .15], tailY: .3, spokes: 6, clad: 1, chrome: 1 },
  bulli: { n: 3.3, cr: .08, hump: 0, round: [.7, .125], low: [0, .7, .06, .34], tail: [.83, .95, .15, .15], tailY: .3, spokes: 8, chrome: 1, roof: 0xf4f1e8 },
};
const shells = {}, DET = TOUCH ? .5 : .8, WSEG = TOUCH ? 18 : 30;   // Feinheit der Flächen: auf dem Handy sparsamer
function shell(id) {
  if (shells[id]) return shells[id];
  const s = SPECS[id], Q = LOOK[s.police || s.taxi ? (id === 'sek' ? 'kasten' : 'bayro') : id], hl = s.L / 2, hw = s.W / 2, yb = .2, R = s.r * 1.15, zw = s.wb / 2, zc = zw + R + .035, HP = Math.PI / 2, dk = 0x121417, chrome = 0xc9d0d5, sm = t => t * t * (3 - 2 * t), ramp = (v, a, b) => sm(clamp((v - a) / (b - a), 0, 1));
  const DP = [[hl, s.nose[1][1]], ...s.nose.slice(1).map((p, i) => i ? p : [p[0] - .02, p[1] + .005]), ...s.tail.slice(0, -1), [-hl, s.tail.at(-2)[1] - .02]];
  const deckRaw = z => { for (let i = 1; i < DP.length; i++) if (z >= DP[i][0]) return lerp(DP[i][1], DP[i - 1][1], clamp((z - DP[i][0]) / (DP[i - 1][0] - DP[i][0] || 1), 0, 1)); return DP.at(-1)[1]; };
  const deck = z => { let m = 0; for (let i = -3; i <= 3; i++) m += deckRaw(clamp(z + i * .06, -hl, hl)); return m / 7; };
  const arch = z => Math.max(...[zw, -zw].map(q => Math.exp(-(((z - q) / (R * .95)) ** 4))));
  const sh = z => { const b = deck(z) - Q.cr + Q.hump * arch(z); return b + Math.max(0, s.r + R + .06 - b) * Math.max(...[zw, -zw].map(q => 1 - ramp(Math.abs(z - q), R * .35, R * 1.75))); };          // Oberkante der Seitenwand
  const end = (y, f) => { const P = f > 0 ? s.nose : [...s.tail].reverse(), a = Math.abs(P[0][0]), b = Math.abs(P[1][0]), t = (y - P[0][1]) / (P[1][1] - P[0][1]); return (t < 0 ? a - .07 * clamp((P[0][1] - y) / (P[0][1] - yb), 0, 1) ** 2 : lerp(a, b, sm(clamp(t, 0, 1.15) / 1.15) * 1.1)) - .012; };
  const mid = sh(0), yc = mid * .8, W = (y, z) => { let k = 1 - .05 * Math.abs(z / hl) ** 2.6; k *= 1 - .075 * clamp((y - mid * .58) / (mid * .5), 0, 1.3) ** 2 - .055 * clamp((mid * .5 - y) / (mid * .5 - yb), 0, 1) ** 2; const between = 1 - ramp(Math.abs(z), zw - R * .9, zw - R * .2);
    let f = 0; for (const q of [zw, -zw]) f += .024 * Math.exp(-(((Math.hypot(z - q, y - s.r) - R) / .12) ** 2)); return hw * k - .028 + f - between * .011 * Math.exp(-(((y - yc + .13) / .075) ** 2)) + .005 * ramp(y, yc - .05, yc + .01); };
  // t: 2 = Mitte vorne, 1 bis -1 = Seite, -2 = Mitte hinten
  const at = t => { const f = t < 0 ? -1 : 1, a = Math.abs(t); if (a <= 1) return { z: t * zc, f, C: 1, S: 0 }; const p = Math.min(a - 1, 1) * HP; return { f, C: Math.max(0, Math.cos(p)) ** (2 / Q.n), S: Math.sin(p) ** (2 / Q.n), z: f * (zc + (end(.5, f) - zc) * Math.sin(p) ** (2 / Q.n)) }; };
  const S = (t, y) => { const o = at(t), z = o.S ? o.f * (zc + (end(y, o.f) - zc) * o.S) : o.z; return [W(y, z) * o.C, y, z]; };
  const E = 2 / 3, Ld = (t, q) => { const o = at(t), h = sh(o.z), p = S(t, h), k = Math.min(1, p[0] / (hw * .8)) ** .7, c = Math.max(0, Math.cos(q * HP)) ** E, v = Math.sin(q * HP) ** E; return [p[0] * c, h + Q.cr * k * v + (deck(o.z) - Q.cr - h) * sm(q) * k, p[2]]; };
  const cross = (a, b) => { const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n); return l > 1e-12 ? n.map(v => v / l) : null; }, sub = (a, b) => a.map((v, i) => v - b[i]);
  const nS = (t, y) => { const a = clamp(t, -1.985, 1.985), n = cross(sub(S(a + .004, y), S(a - .004, y)), sub(S(a, y + .004), S(a, y - .004))) || [0, 0, Math.sign(t)]; const o = at(t), out = n[0] * o.C + n[2] * o.f * o.S; return out < 0 ? n.map(v => -v) : n; };
  const nL = (t, q) => { const a = clamp(t, -1.97, 1.97), b = clamp(q, .04, .97), n = cross(sub(Ld(a + .004, b), Ld(a - .004, b)), sub(Ld(a, b + .02), Ld(a, b - .02))) || [0, 1, 0]; const m = n[1] < 0 ? n.map(v => -v) : n; if (q > .97) { m[0] = 0; const l = Math.hypot(...m) || 1; return m.map(v => v / l); } return m; };
  // Gitter mit eigenen Normalen, auf beiden Seiten gespiegelt; off hebt es vom Blech ab
  const grid = (bt, P, N, us, vs, col, off = 0) => { const V = us.map(u => vs.map(v => { const [a, b] = [].concat(u), y = typeof v === 'function' ? v(a, b) : v, n = N(a, y), p = P(a, y); return [p.map((c, i) => c + n[i] * off), n]; })), k = Batch.col(col);
    for (const d of [1, -1]) for (let i = 0; i + 1 < V.length; i++) for (let j = 0; j + 1 < vs.length; j++) { let q = [V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i][j], V[i + 1][j + 1], V[i + 1][j]]; const A = q[0][0], m = cross(sub(q[1][0], A), sub(q[2][0], A)) || cross(sub(q[4][0], A), sub(q[5][0], A)); if (!m) continue; const g = q[0][1]; if ((m[0] * g[0] + m[1] * g[1] + m[2] * g[2] < 0) !== (d < 0)) q = q.reverse(); for (const [p, n] of q) { bt.p.push(p[0] * d, p[1], p[2]); bt.n.push(n[0] * d, n[1], n[2]); bt.u.push(0, 0); bt.c.push(k.r, k.g, k.b); } } };
  const seq = (a, b, n) => (n = n > 12 ? Math.round(n * DET) : n, Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)));
  const body = new Batch, det = new Batch, head = new Batch, tail = new Batch, glass = new Batch, paint = new Batch;
  // Stationen: Bug, Radlauf vorne, Tür, Radlauf hinten, Heck; [t, Unterkante]
  const st = seq(2, 1, 14).map(t => [t, yb]); for (const q of [zw, -zw]) { st.push([(q + R) / zc, yb], [(q + R) / zc, s.r]); for (let i = 1, n = TOUCH ? 11 : 16; i < n; i++) { const a = i / n * Math.PI; st.push([(q + R * Math.cos(a)) / zc, s.r + R * Math.sin(a)]); } st.push([(q - R) / zc, s.r], [(q - R) / zc, yb]); if (q > 0) for (const z of seq(zw - R, -zw + R, 9).slice(1, -1)) st.push([z / zc, yb]); } st.push(...seq(-1, -2, 14).map(t => [t, yb]));
  grid(body, S, nS, st, seq(0, 1, 15).map(v => (t, b) => lerp(b, sh(at(t).z), v)), 0xffffff);
  const lid = [...seq(2, 1, 14), ...seq(1, -1, 30).slice(1, -1), ...seq(-1, -2, 14)]; grid(body, Ld, nL, lid, seq(0, 1, 9), 0xffffff);
  // Aufkleber auf Bug und Heck: x von der Mitte (0) bis zur Ecke (1), Höhe je nach x
  const tOf = (x, f) => f * (1 + Math.acos(clamp(x, 0, 1) ** (Q.n / 2)) / HP), sticker = (bt, f, x0, x1, lo, hi, col, off, n = 14, m = TOUCH ? 1 : 2) => grid(bt, S, nS, seq(0, 1, n).map(q => [x1 === 1 ? lerp(tOf(x0, f), tOf(x1, f), q) : tOf(lerp(x0, x1, q), f), q]), seq(0, 1, m).map(v => (t, q) => lerp(lo(q), hi(q), v)), col, off);
  const oval = (bt, f, x, y, rx, ry, col, off) => sticker(bt, f, x - rx, x + rx, q => y - ry * Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 2)), q => y + ry * Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 2)), col, off, 24, 2);
  const pill = (h, e = .12) => q => h * Math.min(1, Math.sqrt(Math.min(q, 1 - q) / e + .02)), noseTop = sh(end(.5, 1) - .02), yl = noseTop - (Q.round ? .2 : Q.oval ? .1 : .105 - (Q.slash ? .03 : 0));
  // Scheinwerfer: dunkles Gehäuse, Linsen, Tagfahrlicht
  if (Q.lamp) {
    const [x0, x1, h0, h1] = Q.lamp, c = q => yl + (Q.oval ? 0 : .035 * q), H = q => lerp(h0, h1, q) * (Q.oval ? Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 2)) : Math.min(1, Math.sqrt(Math.min(q, 1 - q) / .1 + .02)));
    sticker(det, 1, x0, x1, q => c(q) - H(q) - .008, q => c(q) + H(q) + .008, 0x050607, .003, 20); sticker(det, 1, x0 + .008, x1 - .008, q => c(q) - H(q), q => c(q) + H(q), 0x2b3238, .006, 20);
    if (Q.slash) { sticker(head, 1, x0 + .02, x1 - .03, q => c(q) + .006, q => c(q) + .018, 0xffffff, .012); sticker(head, 1, x1 - .15, x1 - .04, q => c(q) - .03 + q * .03, q => c(q) - .016 + q * .03, 0xffffff, .012); }
    else { const w = x1 - x0; for (const u of Q.oval ? [.5] : [.3, .66]) { const X = x0 + w * u, r = Math.min(h0, h1) * (Q.oval ? .62 : .72); oval(det, 1, X, c(u), r / hw * 1.25, r * 1.12, 0xaeb8bf, .010); oval(head, 1, X, c(u), r / hw, r * .85, 0xffffff, .016); }
      if (!Q.oval) sticker(head, 1, x0 + .03, x1 - .035, q => c(q) - H(q) * .92, q => c(q) - H(q) * .92 + .012, 0xffffff, .013); }
  } else { const [x, r] = Q.round; oval(det, 1, x, yl, r / hw * 1.32, r * 1.25, Q.chrome ? chrome : dk, .012); oval(det, 1, x, yl, r / hw * 1.08, r * 1.02, 0x3a4248, .02); oval(head, 1, x, yl, r / hw * .8, r * .76, 0xffffff, .028); sticker(det, 1, x + .02, x + .15, () => yl - r * 1.75, () => yl - r * 1.5, 0xf08a1d, .012, 5, 1); }
  // Kühlergrill
  if (Q.grill) { const [x0, x1, h, bars] = Q.grill, y = yl + (Q.round ? -.01 : .0); if (bars) sticker(det, 1, x0, x1 + .02, () => y - h - .02, () => y + h + .02, Q.chrome ? chrome : 0x2c3135, .006); sticker(det, 1, x0, x1, () => y - h, () => y + h, dk, .012); for (let i = 0; i < (bars ? 5 : 3); i++) { const b = y - h + (i + .7) * 2 * h / (bars ? 5.4 : 3.4); sticker(det, 1, x0, x1 - .01, () => b, () => b + (bars ? .016 : .006), bars && Q.chrome ? chrome : 0x4a5157, .02, 8, 1); }
    if (Q.red) sticker(det, 1, x0, x1 + .02, () => y - h - .014, () => y - h - .003, 0xd01822, .016, 8, 1); oval(det, 1, 0, y, .001 + .055 / hw, .052, chrome, .026); oval(det, 1, 0, y, .04 / hw, .037, dk, .03); }
  if (Q.kidney) { const y = yl - .025; for (const [a, h, c, o] of [[0, .105, chrome, .012], [.018, .088, dk, .02]]) sticker(det, 1, .025 + a, .335 - a, q => y - pill(h, .16)(q), q => y + pill(h, .16)(q), c, o, 16); for (let i = 0; i < 6; i++) { const x = .07 + i * .042; sticker(det, 1, x, x + .012, () => y - .08, () => y + .08, 0x6d767d, .027, 1, 2); } }
  if (id === 'bulli') { oval(det, 1, 0, yl + .02, .17 / hw, .165, chrome, .014); oval(det, 1, 0, yl + .02, .145 / hw, .14, dk, .02); oval(det, 1, 0, yl + .02, .05 / hw, .048, chrome, .026); }
  // Schürze mit Lufteinlass, Heckleuchten, Diffusor
  { const [x0, x1, h, y] = Q.low, H = pill(h, .1); sticker(det, 1, x0, x1, q => y - (x0 ? H(q) : h * Math.min(1, Math.sqrt((1 - q) / .1 + .02))), q => y + (x0 ? H(q) : h * Math.min(1, Math.sqrt((1 - q) / .1 + .02))), dk, .013, 24, 4); for (let i = 0; i < 3; i++) sticker(det, 1, x0 + .02, x1 - .05, () => y - h * .5 + i * h * .5, () => y - h * .5 + i * h * .5 + .007, 0x3b4248, .02, 8, 1); }
  for (const f of [1, -1]) sticker(det, f, 0, 1, () => yb + .003, () => yb + (f > 0 ? .055 : .16), dk, .012, 26, 2);
  const ty = sh(-end(.5, -1) + .02) - Q.tailY + .04;
  { const [x0, x1, h0, h1] = Q.tail, H = q => lerp(h0, h1, q) * Math.min(1, Math.sqrt(Math.min(x0 ? q : 1, 1 - q) / .07 + .03)); sticker(det, -1, x0, x1, q => ty - H(q) - .008, q => ty + H(q) + .008, 0x0a0506, .003, 20); sticker(det, -1, x0, x1 - .005, q => ty - H(q), q => ty + H(q), 0x5a0a10, .007, 20);
    if (h0 > .09) { sticker(tail, -1, x0 + .012, x1 - .015, () => ty + .02, () => ty + h0 * .85, 0xffffff, .012); sticker(det, -1, x0 + .012, x1 - .015, () => ty - h0 * .45, () => ty - .0, 0xf08a1d, .012, 6, 1); sticker(det, -1, x0 + .012, x1 - .015, () => ty - h0 * .88, () => ty - h0 * .5, 0xe8ebec, .012, 6, 1); }
    else { sticker(tail, -1, x0 + (x0 ? .015 : 0), x1 - .02, q => ty + H(q) * .25, q => ty + H(q) * .8, 0xffffff, .012, 20); if (x0) sticker(tail, -1, x0 + .02, x1 - .03, q => ty - H(q) * .75, q => ty - H(q) * .4, 0xffffff, .012, 20); } }
  // Kennzeichen, Auspuff
  for (const f of [1, -1]) { const y = f > 0 ? Math.min(Q.low[3] + .01, yl - .2 + (id === 'toro' ? .06 : 0)) : Math.max(.42, ty - .24), w = .26 / hw; sticker(det, f, 0, w + .012, () => y - .068, () => y + .068, dk, .022, 4, 1); sticker(det, f, 0, w, () => y - .055, () => y + .055, 0xf1f1ec, .028, 4, 1); for (let i = 0; i < 3; i++) sticker(det, f, .035 + i * w * .28, .035 + i * w * .28 + .03, () => y - .03, () => y + .03, 0x1b1d1f, .032, 1, 1); const e = nS(f * 1.98, y); det.box(-f * .235, y - .055, S(f * 1.9, y)[2] + f * .03, .045, .11, .008, 0x0a4da3); }
  for (const d of [-1, 1]) for (const x of s.val > 30000 ? [.42, .55] : [.52]) { const z = -end(.3, -1) + .045, e = new T.CylinderGeometry(.045, .045, .16, 16, 1, true); e.rotateX(HP); det.geo(e, 0xa7afb5, d * x, .285, z); const i = new T.CylinderGeometry(.038, .038, .1, 16); i.rotateX(HP); det.geo(i, 0x050505, d * x, .285, z + .022); }
  // Fugen: Türen, Haube, Kofferraum; Griffe
  const line = (z, y0, y1) => grid(det, S, nS, [(z - .006) / zc, (z + .006) / zc], seq(y0, y1, 9), 0x08090a, .0025), low = id === 'zuffen' || id === 'toro', bot = z => { let b = yb; for (const q of [zw, -zw]) if (Math.abs(z - q) < R + .03) b = Math.max(b, s.r + Math.sqrt(Math.max(0, (R + .03) ** 2 - (z - q) ** 2))); return b; };
  const seams = [zw - R - .1, s.pil[0], ...(s.pil.length > 1 ? [-zw + R * .55] : s.bed ? [] : [])]; if (s.pil.length < 2 && !s.bed) seams[1] = s.pil[0] - .12;
  for (const z of seams) line(z, bot(z) + .07, sh(z)); grid(det, S, nS, seq(seams[0], Math.max(seams.at(-1), -zw + R + .02), 10).map(z => z / zc), [yb + .066, yb + .074], 0x08090a, .0025);
  for (const z of seams.slice(1)) { const p = S((z + .17) / zc, sh(z + .17) - .1); for (const d of [-1, 1]) { const e = new T.SphereGeometry(1, 12, 8); e.scale(.022, .016, .1); (Q.chrome ? det : paint).geo(e, Q.chrome ? chrome : 0xffffff, d * (p[0] + .006), p[1], p[2]); } }
  const G = s.gh, zf = G[0][0], zr = G[4][0], hz = seq(Math.min(zf + .12, zc), end(.5, 1) - .06, 12).map(z => { let a = 0, b = 2; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; at(m).z < z ? a = m : b = m; } return a; }); grid(det, Ld, nL, hz.slice(0, -2), [.485, .5], 0x08090a, .0025); if (id === 'toro' || id === 'pritsche') grid(det, Ld, nL, hz.slice(2, 6), [.6, .72], dk, .004);
  sticker(det, -1, .0, .74, () => ty - .115, () => ty - .108, 0x08090a, .003, 14, 1);
  // Radhäuser, Schweller, Radlaufleisten
  for (const q of [zw, -zw]) { const k = [], X = 1; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI, b = (i + 1) / 14 * Math.PI, p = c => [q + R * Math.cos(c), s.r + R * Math.sin(c)]; const [z0, y0] = p(a), [z1, y1] = p(b); for (const d of [-1, 1]) { const o0 = d * (S(clamp(z0 / zc, -1, 1), y0)[0] - .004), o1 = d * (S(clamp(z1 / zc, -1, 1), y1)[0] - .004), n = d * (hw - .42); det.quad([o0, y0, z0], [n, y0, z0], [n, y1, z1], [o1, y1, z1], 0x08090a); det.quad([o1, y1, z1], [n, y1, z1], [n, y0, z0], [o0, y0, z0], 0x08090a); } }
    if (Q.clad) for (const r2 of [0]) grid(det, (a, r) => S((q + r * Math.cos(a)) / zc, s.r + r * Math.sin(a)), (a, r) => nS((q + r * Math.cos(a)) / zc, s.r + r * Math.sin(a)), seq(0, Math.PI, 20), [R - .002, R + .055], 0x1b1e21, .014); }
  grid(det, S, nS, seq(zw - R, -zw + R, 8).map(z => z / zc), [yb, yb + .06], dk, .012);
  det.box(0, .2, 0, (hw - .4) * 2, Math.min(mid * .62, s.nose[1][1] - .3), s.L - .7, 0x08090a, { bottom: true }); det.box(0, .2, 0, s.W - .3, .05, (zw - R) * 2, 0x08090a, { bottom: true });
  // Kabine: Scheiben in der Breite gewölbt, Säulen zwischen den Fenstern schwarz
  const cab = new Batch, roof = Q.roof, K = TOUCH ? 24 : 36, raw = z => { for (let i = 0; i < 4; i++) if (z <= G[i][0] && z >= G[i + 1][0]) return lerp(G[i][1], G[i + 1][1], (G[i][0] - z) / (G[i][0] - G[i + 1][0])); return z > zf ? G[0][1] : G[4][1]; };
  const top = z => (raw(z - .16) + raw(z - .08) * 2 + raw(z) * 2 + raw(z + .08) * 2 + raw(z + .16)) / 8, base = z => Math.min(sh(clamp(z, -hl, hl)), top(z)) - .03, wide = (y, z) => W(mid, z) * lerp(.955, .75, clamp((y - mid) / (s.H - mid), 0, 1) ** 1.15), zm0 = (zf + zr) / 2, bow = (x, y, z) => { const w = wide(y, z), k = clamp((z - zm0) / ((zf - zr) / 2), -1, 1); return [x, y, z + (s.bed && k < 0 ? .03 : s.H > 1.7 && k < 0 ? .07 : .17) * k ** 3 * (1 - Math.min(1, Math.abs(x) / w) ** 2)]; };
  for (let k = 0; k < K; k++) {
    const z0 = lerp(zf, zr, k / K), z1 = lerp(zf, zr, (k + 1) / K), t0 = top(z0), t1 = top(z1), zm = (z0 + z1) / 2, steep = Math.abs(t0 - t1) / (z0 - z1) > (s.H > 1.7 ? .8 : .27), w0 = wide(t0, z0), w1 = wide(t1, z1), cr = x => .045 * (1 - x * x), u = [-1, -.97, -.9, -.6, -.3, 0, .3, .6, .9, .97, 1], v = (x, w, t, z) => bow(x * w, t + cr(x) - (Math.abs(x) === 1 ? .012 : 0), z);
    for (let c = 0; c < 10; c++) { const ed = c < 2 || c > 7, gl = steep && !ed; (gl ? glass : cab).quad(v(u[c], w0, t0, z0), v(u[c + 1], w0, t0, z0), v(u[c + 1], w1, t1, z1), v(u[c], w1, t1, z1), 0xffffff); }
    const pil = s.pil.some(q => Math.abs(zm - q) <= (zf - zr) / K * .55), end = s.bed && k > K - 4;
    for (const d of [1, -1]) {
      const F = .06, f0 = Math.max(base(z0), t0 - F), f1 = Math.max(base(z1), t1 - F), pt = (y, z, o = 0) => [d * (wide(y, z) + o), y, z], q = (bt, a0, a1, b0, b1, c = 0xffffff, o = 0) => d > 0 ? bt.quad(pt(a0, z0, o), pt(a1, z1, o), pt(b1, z1, o), pt(b0, z0, o), c) : bt.quad(pt(a1, z1, o), pt(a0, z0, o), pt(b0, z0, o), pt(b1, z1, o), c);
      if (end) q(cab, base(z0), base(z1), f0, f1); else { q(glass, base(z0), base(z1), f0, f1); if (pil) q(det, base(z0), base(z1), f0, f1, 0x0b0d0f, .004); }
      q(cab, f0, f1, t0 - .012, t1 - .012); q(det, Math.max(base(z0), f0 - .014), Math.max(base(z1), f1 - .014), f0, f1, Q.chrome ? chrome : 0x0b0d0f, .003);
      const y0 = sh(z0) + Q.cr * .42, y1 = sh(z1) + Q.cr * .42; if (t0 > y0 + .09 && t1 > y1 + .09) q(det, y0, y1, y0 + .028, y1 + .028, Q.chrome ? chrome : 0x0b0d0f, .007);
    }
  }
  const cabG = crease(cab.build(), .7); paint.geo(body.build(), 0xffffff); (roof ? det : paint).geo(cabG, roof || 0xffffff);
  // Spiegel
  for (const d of [-1, 1]) { const z = zf - .36, x = W(mid, z), y = mid + (s.H > 1.6 ? .17 : .12), e = new T.SphereGeometry(1, TOUCH ? 12 : 18, TOUCH ? 8 : 12), pp = e.attributes.position; for (let i = 0; i < pp.count; i++) if (pp.getZ(i) < -.25) pp.setZ(i, -.25); e.computeVertexNormals(); e.scale(.115, .078, .1); paint.geo(e, 0xffffff, d * (x + .11), y, z); det.box(d * (x + .11), y - .052, z - .03, .175, .104, .006, 0x8fa3ae); det.box(d * (x + .01), y - .075, z, .12, .035, .06, dk, { bottom: true }); }
  if (s.spoiler) { const y = mid + (s.spoiler > 1 ? .37 : .23), z = -hl + .3; for (const [w, h] of [[s.W * .84, .035]]) { const e = new T.CylinderGeometry(.17, .17, w, 20); e.rotateZ(HP); e.scale(1, .13, 1); e.rotateX(-.09); paint.geo(e, 0xffffff, 0, y, z); } for (const d of [-1, 1]) { det.box(d * .52, mid - .02, z, .035, y - mid + .02, .16, dk); det.box(d * s.W * .42, y - .07, z, .025, .13, .36, dk, { bottom: true }); } }
  if (id === 'wolf') { const e = new T.CylinderGeometry(.13, .13, hw * 1.32, 16); e.rotateZ(HP); e.scale(1, .16, 1); paint.geo(e, 0xffffff, 0, top(G[3][0]) + .035, G[3][0] - .02); }
  if (s.bed) { det.flat(0, -1.68, 1.46, 1.62, deck(-1.7) + .012, 0x191c1f); for (let i = 0; i < 9; i++) det.box(-.64 + i * .16, deck(-1.7) + .012, -1.68, .05, .012, 1.6, 0x2c3135); for (const d of [-1, 1]) { const e = new T.CylinderGeometry(.028, .028, 1.5, 10); e.rotateX(HP); det.geo(e, chrome, d * .78, deck(-1.7) + .1, -1.66); } }
  if (Q.clad && id !== 'pritsche') for (const d of [-1, 1]) { const e = new T.CylinderGeometry(.022, .022, 1.7, 10); e.rotateX(HP); det.geo(e, dk, d * hw * .66, s.H + .035, -.95); for (const z of [-.2, -1.7]) det.box(d * hw * .66, s.H - .06, z, .04, .1, .08, dk); }
  if (id === 'kasten') { const e = new T.CylinderGeometry(.34, .34, .17, 26); e.rotateX(HP); det.geo(e, dk, 0, .98, -hl - .08); const e2 = new T.CylinderGeometry(.24, .24, .02, 26); e2.rotateX(HP); det.geo(e2, chrome, 0, .98, -hl - .17); }
  if (s.taxi) det.box(0, s.H + .02, .1, .62, .2, .2, 0xf6c500);
  let blue = null, blue2 = null;
  if (s.police) { det.box(0, s.H + .03, .05, 1.25, .05, .3, dk); blue = new Batch; blue2 = new Batch; for (const [b, d] of [[blue, 1], [blue2, -1]]) { const e = new T.CapsuleGeometry(.085, .36, 4, 12); e.rotateZ(HP); e.scale(1, .85, 1.5); b.geo(e, 0xffffff, d * .33, s.H + .12, .05); } }
  // Innenraum
  for (let k = 0; k < 12; k++) { const a0 = lerp(zf - .04, zr + .04, k / 12), a1 = lerp(zf - .04, zr + .04, (k + 1) / 12), y = z => Math.min(Math.max(deck(z), sh(z) + Q.cr) + .014, top(z) - .01), w = z => wide(y(z), z) - .015; det.quad([-w(a0), y(a0), a0], [w(a0), y(a0), a0], [w(a1), y(a1), a1], [-w(a1), y(a1), a1], 0x0b0c0e); }
  const zs = lerp(zf, zr, .5), seat = z => { for (const d of [-1, 1]) { const h = (s.H - mid) * .46, e = new T.CapsuleGeometry(.1, h, 3, 10); e.scale(2, 1, .7); e.rotateX(-.14); det.geo(e, 0x26211e, d * hw * .4, mid + h * .42, z); const k = new T.SphereGeometry(.1, 12, 8); k.scale(1.2, .62, .55); det.geo(k, 0x26211e, d * hw * .4, mid + (s.H - mid) * .63, z - .05); } }; seat(zs); if (s.L > 4.1 && !low && !s.bed) seat(zs - .85);
  const sw = new T.TorusGeometry(.17, .018, 6, 20); sw.rotateX(-.4); det.geo(sw, 0x1c1e20, hw * .4, mid + .13, zs + .6);
  // Rad: Reifen, Felgenbett, Bremsscheibe mit Sattel, geschwungene Speichen
  const wh = new Batch, r = s.r, cy = (ra, w, c, x = 0, n = WSEG - 4) => { const q = new T.CylinderGeometry(ra, ra, w, n); q.rotateZ(HP); wh.geo(q, c, x); }, rim = Q.dark ? 0x4b5258 : 0xb9c1c6;
  const ti = new T.LatheGeometry([[r * .7, -.105], [r * .74, -.122], [r * .9, -.125], [r * .975, -.105], [r, -.07], [r, .07], [r * .975, .105], [r * .9, .125], [r * .74, .122], [r * .7, .105]].map(p => new T.Vector2(...p)), WSEG); ti.rotateZ(HP); wh.geo(ti, 0x0f1011); cy(r * .7, .13, 0x0c0d0e); cy(r * .46, .16, 0x4a5055); cy(r * .24, .19, 0x24282b);
  for (const d of [-1, 1]) {
    const to = new T.TorusGeometry(r * .705, .014, TOUCH ? 3 : 5, WSEG); to.rotateY(HP); wh.geo(to, rim, d * .12);
    const n = Q.spokes, wide2 = n > 7 ? .5 : n > 5 ? .85 : 1; for (let i = 0; i < n; i++) for (const k of n < 6 ? [-1, 1] : [0]) { const a = i / n * Math.PI * 2, P = (ra, off, x) => { const c = a + k * .17 * (ra / r) + off / ra; return [d * x, Math.cos(c) * ra, Math.sin(c) * ra]; }, r0 = r * .13, r1 = r * .7, w0 = r * .1 * wide2, w1 = r * .078 * (n < 6 ? 1 : wide2 * 1.3), A = P(r0, -w0, .1), B = P(r0, w0, .1), C = P(r1, w1, .122), D = P(r1, -w1, .122), e = p => [p[0] - d * .035, p[1], p[2]], q = (...p) => wh.quad(...(d > 0 ? p : p.reverse()), rim); q(A, B, C, D); q(e(A), A, D, e(D)); q(B, e(B), e(C), C); }
    cy(r * .17, .012, rim, d * .102, 18); cy(r * .09, .016, 0x15181b, d * .105, 14);
  }
  const out = b => b.build(), side = (y, z) => (W(y, z) + .004) / hw;
  return shells[id] = { paint: out(paint), glass: crease(out(glass), .6), det: out(det), head: out(head), tail: out(tail), wheel: out(wh), blue: blue && out(blue), blue2: blue2 && out(blue2), side };
}
const paints = {}, CM = {
  glass: new T.MeshStandardMaterial({ color: 0x0b1216, roughness: .04, metalness: .3, transparent: true, opacity: .8, envMapIntensity: 1.6 }), man: new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), det: new T.MeshStandardMaterial({ vertexColors: true, roughness: .36, metalness: .35 }),
  head: new T.MeshStandardMaterial({ color: 0xf2f6ff, emissive: 0xfff2d6, emissiveIntensity: .4, roughness: .2 }), tail: new T.MeshStandardMaterial({ color: 0x9d0b10, emissive: 0xff1414, emissiveIntensity: .35, roughness: .3 }), brake: new T.MeshBasicMaterial({ color: 0xff3a30 }),
  blueA: new T.MeshBasicMaterial({ color: 0x1230aa }), blueB: new T.MeshBasicMaterial({ color: 0x1230aa }), off: new T.MeshStandardMaterial({ color: 0x2148c8, roughness: .2 }),
};
const paintMat = c => paints[c] ||= new T.MeshPhysicalMaterial({ color: c, metalness: .45, roughness: .36, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.15, side: T.DoubleSide });
const polTex = signTex('POLIZEI', '#0a4da3', '#fff', 512, 84, 76), taxTex = signTex('TAXI', '#f6c500', '#111', 256, 84, 74);
const beamGeo = new T.PlaneGeometry(5, 13); beamGeo.rotateX(-Math.PI / 2);
const beamTex = canvasTex(64, 128, g => { const k = g.createLinearGradient(0, 0, 0, 128); k.addColorStop(0, 'rgba(255,240,205,0)'); k.addColorStop(1, 'rgba(255,240,205,.55)'); g.fillStyle = k; g.beginPath(); g.moveTo(22, 128); g.lineTo(42, 128); g.lineTo(64, 0); g.lineTo(0, 0); g.fill(); });
const beamMat = new T.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, fog: false });
const blobGeo = new T.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
const blobMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .55, map: canvasTex(64, 64, g => { const k = g.createRadialGradient(32, 32, 6, 32, 32, 32); k.addColorStop(0, 'rgba(0,0,0,.9)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); }) });

const manGeo = (() => { const b = new Batch, h = new T.SphereGeometry(.115, 14, 10); h.scale(.92, 1.15, 1); b.geo(h, 0xd9a07a, 0, .34, 0); const r = new T.SphereGeometry(.125, 14, 8, 0, 7, 0, 1.4); r.rotateX(-.35); b.geo(r, 0x2b1d14, 0, .36, -.01); const t = new T.CapsuleGeometry(.15, .16, 3, 10); t.scale(1.25, 1, .75); b.geo(t, 0x39424e, 0, .04, 0); return b.build(); })();
function carModel(id, color) {
  const s = SPECS[id], q = shell(id), g = new T.Group, body = new T.Group, m = (ge, ma, cast) => { const o = new T.Mesh(ge, ma); o.castShadow = !!cast; body.add(o); return o; };
  const v = { g, body, paint: m(q.paint, paintMat(color), true), wheels: [] };
  v.man = m(manGeo, CM.man); v.man.position.set(s.W * .2, s.belt + (s.H > 1.7 ? .1 : 0), (s.gh[0][0] + s.gh[4][0]) / 2 + .16); if (s.H < 1.35) v.man.scale.setScalar(.8); m(q.glass, CM.glass, true); m(q.det, CM.det); m(q.head, CM.head); v.tail = m(q.tail, CM.tail);
  if (q.blue) { v.ba = m(q.blue, CM.off); v.bb = m(q.blue2, CM.off); }
  if (s.police || s.taxi) for (const d of [-1, 1]) {
    if (s.taxi) { const p = new T.Mesh(new T.PlaneGeometry(.58, .18), new T.MeshBasicMaterial({ map: taxTex })); p.position.set(0, s.H + .12, .1 + d * .105); if (d < 0) p.rotation.y = Math.PI; body.add(p); continue; }
    const p = new T.Mesh(new T.PlaneGeometry(s.wb - s.r * 2.6, .26), new T.MeshLambertMaterial({ map: polTex })); p.position.set(d * (s.W / 2 * q.side(.6, .8) + .02), .62, 0); p.rotation.y = d * Math.PI / 2; body.add(p);
  }
  g.add(body);
  for (const z of [1, -1]) for (const x of [1, -1]) { const w = new T.Group, o = new T.Mesh(q.wheel, CM.det); w.position.set(x * (s.W / 2 - .15), s.r, z * s.wb / 2); w.add(o); w.rotation.order = 'YXZ'; g.add(w); v.wheels.push(w); }
  const b = new T.Mesh(blobGeo, blobMat); b.scale.set(s.W * 1.45, 1, s.L * 1.22); b.position.y = .045; b.renderOrder = 1; g.add(b);
  v.beam = new T.Mesh(beamGeo, beamMat); v.beam.position.set(0, .06, s.L / 2 + 6.2); v.beam.rotation.y = Math.PI; v.beam.renderOrder = 3; v.beam.visible = false; g.add(v.beam);
  return v;
}

/* ---------- Figuren ---------- */
const pedGeo = {};
const SKIN = [0xe8b994, 0xd09a72, 0x9a6544, 0x6b432b, 0xf0c8a8], CLOTH = [0x3b4a5e, 0x7d2a2a, 0x2f5a52, 0x8a7a5a, 0x4a4252, 0xd8d5cc, 0x3c4a35, 0x9a6a5a, 0x22262b, 0x6a7a88, 0x1f2f4a];
// Körperteil aus elliptischen Ringen [x, y, z, Breite, Tiefe], Normalen glatt
function tube(b, R, col, cap = true, N = 14) {
  const k = [].concat(col).map(c => Batch.col(c)), P = R.map(([x, y, z, a, c]) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N * Math.PI * 2; return [x + Math.cos(t) * a, y, z + Math.sin(t) * c]; })), nr = (i, j) => { const u = P[i][(j + 1) % N], v = P[i][(j + N - 1) % N], p = P[Math.min(i + 1, R.length - 1)][j % N], q = P[Math.max(i - 1, 0)][j % N], a = [u[0] - v[0], u[1] - v[1], u[2] - v[2]], c = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], t = (j % N) / N * Math.PI * 2, s = n[0] * Math.cos(t) + n[2] * Math.sin(t) < 0 ? -1 : 1, l = Math.hypot(...n) || 1; return n.map(v => v * s / l); };
  const put = (p, n, c) => { b.p.push(...p); b.n.push(...n); b.u.push(0, 0); b.c.push(c.r, c.g, c.b); }, up = R.at(-1)[1] > R[0][1];
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < N; j++) { const c = k[Math.min(i, k.length - 1)], q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]; for (const [a, d] of up ? q : q.reverse()) put(P[a][d], nr(a, d), c); }
  if (cap) for (const [i, d] of [[0, up ? -1 : 1], [R.length - 1, up ? 1 : -1]]) { const m = R[i].slice(0, 3); for (let j = 0; j < N; j++) for (const p of d > 0 ? [m, P[i][j + 1], P[i][j]] : [m, P[i][j], P[i][j + 1]]) put(p, [0, d, 0], k[i ? k.length - 1 : 0]); }
}
function pedModel(o = {}) {
  const skin = o.skin ?? pick(SKIN), shirt = o.shirt ?? pick(CLOTH), pants = o.pants ?? pick([0x263044, 0x3f3a36, 0x4a5866, 0x1b1b1e, 0x75654f, 0x2b3a55]), hair = o.hair ?? pick([0x1c140f, 0x4a3020, 0xa8834a, 0x77736e, 0x5a2a1a]), fem = o.kind ? 0 : Math.random() < .5 ? 1 : 0, coat = o.kind ? 0 : Math.random() < .35 ? 1 : 0;
  const key = [skin, shirt, pants, hair, o.kind || 0, fem, coat].join(); let q = pedGeo[key];
  if (!q) {
    const t = new Batch, w = fem ? .9 : 1, dark = c => new T.Color(c).multiplyScalar(.6).getHex(), S = (r, x, y, z, sx, sy, sz, c, a = 12, d = 9) => { const g = new T.SphereGeometry(r, a, d); g.scale(sx, sy, sz); t.geo(g, c, x, y, z); };
    // Hose, Jacke mit Saum, Kragen, Hals
    tube(t, [[0, .84, 0, .1, .085], [0, .9, -.005, .165, .115], [0, .99, -.005, .172 + fem * .012, .12]], pants);
    tube(t, coat ? [[0, .62, -.005, .215, .15], [0, .8, -.005, .2, .14], [0, .98, 0, .182, .128], [0, 1.1, 0, .172 * w, .118], [0, 1.26, .008, .19 * w, .13], [0, 1.37, .004, .205 * w, .118], [0, 1.435, -.004, .188 * w, .098], [0, 1.47, -.01, .13 * w, .082], [0, 1.5, -.012, .085, .07]] : [[0, .93, -.003, .184, .13], [0, .955, -.003, .188, .133], [0, 1.02, 0, .176 * w, .124], [0, 1.1, 0, .168 * w, .117], [0, 1.26, .008, .188 * w, .128], [0, 1.37, .004, .203 * w, .116], [0, 1.435, -.004, .187 * w, .097], [0, 1.47, -.01, .13 * w, .08], [0, 1.5, -.012, .085, .07]], shirt, true, 18);
    tube(t, [[0, 1.475, -.01, .082, .074], [0, 1.525, -.012, .07, .068]], dark(shirt)); tube(t, [[0, 1.48, -.008, .056, .056], [0, 1.585, .004, .052, .054]], skin, false);
    // Kopf: Schädel, Kiefer, Nase, Ohren, Augen, Brauen, Mund
    tube(t, [[0, 1.555, .035, .03, .034], [0, 1.575, .03, .05, .058], [0, 1.61, .018, .064, .078], [0, 1.655, .008, .073, .09], [0, 1.7, .002, .076, .095], [0, 1.745, -.004, .073, .092], [0, 1.785, -.01, .057, .074], [0, 1.808, -.012, .025, .034]], skin, true, 16);
    S(.018, 0, 1.662, .1, .75, 1.5, 1.1, skin, 8, 6); for (const d of [-1, 1]) { S(.02, d * .076, 1.675, -.002, .45, 1.25, .8, skin, 8, 6); S(.0115, d * .029, 1.698, .083, 1.25, .75, .6, 0xeeeae4, 8, 6); S(.0062, d * .029, 1.698, .089, 1, 1, .6, 0x2a1d14, 6, 5); t.box(d * .029, 1.716, .083, .034, .006, .012, hair); } t.box(0, 1.622, .092, .038, .007, .006, 0x9a5a4c);
    // Haare
    const hc = (y, r) => tube(t, r, hair, true, 16); if (o.kind !== 'cop') { hc(0, [[0, 1.715, -.024, .083, .082], [0, 1.75, -.014, .083, .096], [0, 1.785, -.012, .07, .088], [0, 1.815, -.014, .045, .058], [0, 1.828, -.016, .012, .016]]); } hc(0, [[0, 1.6, -.05, .058, .045], [0, 1.66, -.036, .079, .066], [0, 1.72, -.026, .083, .08]]);
    if (fem) hc(0, [[0, 1.42, -.085, .05, .025], [0, 1.5, -.08, .075, .034], [0, 1.6, -.058, .083, .05], [0, 1.7, -.03, .085, .075]]);
    if (o.kind === 'cop') { tube(t, [[0, 1.738, -.004, .086, .102], [0, 1.77, -.004, .09, .106], [0, 1.79, .004, .118, .135], [0, 1.812, .002, .11, .125], [0, 1.82, 0, .04, .05]], [0x0d1117, 0x14213d, 0x14213d], true, 18); S(.06, 0, 1.742, .1, 1.25, .12, .8, 0x0a0c10); tube(t, [[0, 1.13, 0, .179, .124], [0, 1.2, .004, .193, .132]], 0xc9d63e, false, 18); t.box(0, 1.3, .14, .16, .045, .006, 0xf4f4f0); tube(t, [[0, .985, 0, .19, .135], [0, 1.03, 0, .186, .132]], 0x0d1014); for (const d of [-1, 1]) t.box(d * .17, .93, .04, .05, .13, .09, 0x0d1014); }
    if (o.kind === 'me') { tube(t, [[0, 1.575, .036, .055, .066], [0, 1.61, .022, .07, .086], [0, 1.648, .012, .078, .1]], 0x15181b, false, 16); tube(t, [[0, 1.02, -.17, .13, .06], [0, 1.08, -.185, .15, .085], [0, 1.28, -.18, .148, .08], [0, 1.4, -.165, .115, .055], [0, 1.43, -.155, .06, .03]], 0x3b4034); t.box(0, 1.1, -.27, .19, .13, .03, 0x2e3229); t.box(0, 1.29, -.262, .2, .012, .012, 0xf6c500); for (const d of [-1, 1]) t.box(d * .1, 1.12, .128, .035, .3, .012, 0x2e3229); }
    const part = f => { const b = new Batch; f(b); return b.build(); }, sl = o.kind === 'cop' ? 0x14213d : shirt;
    q = pedGeo[key] = { t: t.build(),
      arm: part(b => tube(b, [[0, .052, 0, .018, .03], [0, .042, 0, .036, .046], [0, .015, 0, .052, .06], [0, -.05, 0, .056, .061], [0, -.2, 0, .048, .053], [0, -.29, 0, .043, .047]], sl)),
      fore: part(b => { tube(b, [[0, .02, 0, .043, .046], [0, -.08, .002, .043, .046], [0, -.21, .004, .034, .037]], sl); tube(b, [[0, -.2, .004, .024, .028], [0, -.235, .006, .02, .034], [0, -.28, .012, .021, .042], [0, -.325, .018, .017, .036], [0, -.365, .026, .01, .022]], skin, true, 10); }),
      leg: part(b => tube(b, [[0, .03, -.003, .084, .1], [0, -.1, 0, .088, .098], [0, -.28, .004, .07, .08], [0, -.42, .004, .058, .066]], pants)),
      shin: part(b => { tube(b, [[0, .03, .002, .056, .064], [0, -.08, -.008, .058, .068], [0, -.22, -.006, .05, .057], [0, -.38, 0, .05, .06]], pants); const so = fem ? 0x2a2522 : 0xd8d6d0, up = fem ? 0x33261f : pick([0x1c1c1e, 0x5a4030, 0xc8c8c4]); tube(b, [[0, -.46, .045, .046, .135], [0, -.435, .045, .048, .138]], so); tube(b, [[0, -.436, .044, .045, .132], [0, -.41, .036, .043, .118], [0, -.385, .01, .041, .08], [0, -.35, -.004, .04, .05]], up); }) };
  }
  const g = new T.Group, rig = new T.Group, m = (ge, x, y, par = rig) => { const e = new T.Mesh(ge, M.plain); e.castShadow = true; e.position.set(x, y, 0); par.add(e); return e; };
  m(q.t, 0, 0); g.add(rig); const r = { g, rig, al: m(q.arm, .2 * (fem ? .91 : 1), 1.395), ar: m(q.arm, -.2 * (fem ? .91 : 1), 1.395), ll: m(q.leg, .088, .88), lr: m(q.leg, -.088, .88), ph: Math.random() * 6 };
  r.fl = m(q.fore, 0, -.29, r.al); r.fr = m(q.fore, 0, -.29, r.ar); r.kl = m(q.shin, 0, -.42, r.ll); r.kr = m(q.shin, 0, -.42, r.lr); g.scale.setScalar(o.kind ? 1.02 : (fem ? .94 : 1.01) + Math.random() * .06); return r;
}
function walkAnim(m, v, dt) {
  const run = clamp((v - 2.2) / 3, 0, 1), a = v > .15 ? lerp(.42, .85, run) * Math.min(1, v + .3) : 0, br = Math.sin((m.br = (m.br || 0) + dt * 1.6)) * .012; m.ph += v * dt * lerp(3.3, 1.9, run); const s = Math.sin(m.ph), c = Math.cos(m.ph);
  m.ll.rotation.x = -s * a - run * .12; m.lr.rotation.x = s * a - run * .12; m.kl.rotation.x = a * (.12 + Math.max(0, c) * lerp(1.25, 1.7, run)); m.kr.rotation.x = a * (.12 + Math.max(0, -c) * lerp(1.25, 1.7, run));
  m.al.rotation.set(s * a * .8, 0, .09); m.ar.rotation.set(-s * a * .8, 0, -.09); m.fl.rotation.x = -.16 - run * 1.15 - Math.max(0, -s) * a * .4; m.fr.rotation.x = -.16 - run * 1.15 - Math.max(0, s) * a * .4;
  m.rig.rotation.x = Math.min(v, 7) * .022; m.rig.rotation.y = s * a * .1; m.rig.position.y = Math.abs(c) * a * .05 - a * .05 + br * .3;
}
function handsUp(m) { m.al.rotation.set(0, 0, 2.65); m.ar.rotation.set(0, 0, -2.65); m.fl.rotation.x = m.fr.rotation.x = -.35; }
