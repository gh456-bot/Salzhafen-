// Autos: Karosserie aus Seitenprofil gezogen, dazu Glas, Lampen, Felgen. Vorne ist +z.
const SPECS = {
  wolf: { name: 'Falk Wolf GTI', L: 4.2, W: 1.8, H: 1.48, wb: 2.6, r: .33, top: 42, acc: 11, grip: 1, val: 6000, belt: .92, nose: [[2.08, .5], [2.02, .72], [1.75, .84], [1.05, .94]], tail: [[-1.7, .98], [-2.03, .92], [-2.08, .55]], gh: [[1.2, .9], [.42, 1.44], [-.5, 1.48], [-1.5, 1.4], [-1.95, .94]], pil: [-.35, -1.35], cols: [0xc1121f, 0xf4f4f0, 0x1d3557, 0x3a3f45, 0x6c9a8b] },
  bayro: { name: 'Bayro B5', L: 4.9, W: 1.88, H: 1.46, wb: 2.95, r: .35, top: 48, acc: 13, grip: 1.05, val: 14000, belt: .93, nose: [[2.43, .5], [2.4, .74], [2.1, .87], [1.2, .95]], tail: [[-1.7, 1.02], [-2.36, .99], [-2.43, .55]], gh: [[1.22, .93], [.4, 1.42], [-.4, 1.46], [-1.1, 1.38], [-1.95, 1]], pil: [-.3, -1.25], cols: [0x101418, 0x27466b, 0xb9c0c6, 0x5a1a22, 0xeeeeea] },
  zuffen: { name: 'Zuffen 9X', L: 4.5, W: 1.9, H: 1.29, wb: 2.45, r: .36, top: 57, acc: 18, grip: 1.25, val: 38000, belt: .84, nose: [[2.2, .42], [2.12, .66], [1.75, .83], [1, .84]], tail: [[-1.3, .95], [-2.05, .86], [-2.2, .52]], gh: [[1.02, .82], [.22, 1.25], [-.35, 1.29], [-1, 1.15], [-1.85, .86]], pil: [-.55], cols: [0xf6c500, 0xd8dcdf, 0x0a7a5a, 0xe4572e, 0x15181b], spoiler: 1 },
  toro: { name: 'Toro Furia', L: 4.6, W: 2.02, H: 1.15, wb: 2.7, r: .37, top: 64, acc: 23, grip: 1.4, val: 85000, belt: .74, nose: [[2.28, .34], [2.2, .46], [1.6, .66], [.95, .76]], tail: [[-1.4, .9], [-2.15, .86], [-2.26, .5]], gh: [[1.12, .72], [.15, 1.12], [-.35, 1.15], [-.95, 1.04], [-1.9, .84]], pil: [-.6], cols: [0x8ac926, 0xff7b00, 0xe3170a, 0x5f0f9f, 0x00a6c7], spoiler: 2 },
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
const shells = {};
function shell(id) {
  if (shells[id]) return shells[id];
  const s = SPECS[id], hl = s.L / 2, hw = s.W / 2, b = .13, yb = .24, R = s.r * 1.17, zw = s.wb / 2;
  // Seitenprofil mit Radkästen
  const sh = new T.Shape, a = Math.asin((yb - s.r) / R);
  sh.moveTo(s.tail.at(-1)[0] + .06, yb);
  for (const z of [-zw, zw]) { sh.lineTo(z - R * Math.cos(a), yb); sh.absarc(z, s.r, R, Math.PI - a, a, true); }
  sh.lineTo(s.nose[0][0] - .08, yb); sh.lineTo(...s.nose[0]);
  sh.splineThru(s.nose.slice(1).map(p => new T.Vector2(...p))); sh.lineTo(...s.tail[0]); sh.splineThru(s.tail.slice(1).map(p => new T.Vector2(...p))); sh.closePath();
  const g = new T.ExtrudeGeometry(sh, { depth: s.W - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: .09, bevelOffset: -.09, bevelSegments: 3, curveSegments: 9 });
  const side = (y, z) => (1 - .11 * Math.abs(z / hl) ** 4) * (1 - .07 * clamp((y - s.belt * .62) / (s.belt * .5), 0, 1.2) ** 2 - .05 * clamp((s.belt * .5 - y) / .4, 0, 1));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i) - (s.W - 2 * b) / 2; p.setXYZ(i, -Z * side(Y, X), Y, X); }
  const paint = new Batch; paint.geo(g, 0xffffff);
  const body = p, zEnd = (y, f) => { let m = 0; for (let i = 0; i < body.count; i++) if (Math.abs(body.getY(i) - y) < .13) m = f > 0 ? Math.max(m, body.getZ(i)) : Math.min(m, body.getZ(i)); return m; };
  // Kabine
  const glass = new Batch, G = s.gh, K = 34, zf = G[0][0], zr = G[4][0], raw = z => { for (let i = 0; i < 4; i++) if (z <= G[i][0] && z >= G[i + 1][0]) return lerp(G[i][1], G[i + 1][1], (G[i][0] - z) / (G[i][0] - G[i + 1][0])); return z > zf ? G[0][1] : G[4][1]; };
  const top = z => (raw(z - .1) + raw(z - .05) + raw(z) + raw(z + .05) + raw(z + .1)) / 5, base = z => lerp(G[0][1], G[4][1], (zf - z) / (zf - zr)) - .05;
  const wide = (y, z) => hw * side(s.belt, z) * lerp(.965, .76, clamp((y - s.belt) / (s.H - s.belt), 0, 1));
  for (let k = 0; k < K; k++) {
    const z0 = lerp(zf, zr, k / K), z1 = lerp(zf, zr, (k + 1) / K), t0 = top(z0), t1 = top(z1), zm = (z0 + z1) / 2, steep = Math.abs(t0 - t1) / (z0 - z1) > .3, w0 = wide(t0, z0), w1 = wide(t1, z1);
    const cr = (x, w) => .035 * (1 - (x / w) ** 2);                          // leicht gewölbt
    for (let c = 0; c < 8; c++) {
      const u = [-1, -.91, -.6, -.3, 0, .3, .6, .91, 1], x0 = u[c], x1 = u[c + 1], ed = c === 0 || c === 7;
      (steep && !ed ? glass : paint).quad([x0 * w0, t0 + cr(x0, 1), z0], [x1 * w0, t0 + cr(x1, 1), z0], [x1 * w1, t1 + cr(x1, 1), z1], [x0 * w1, t1 + cr(x0, 1), z1], 0xffffff);
    }
    const pil = s.pil.some(q => Math.abs(zm - q) < .075) || (s.bed && k > K - 4);
    for (const d of [1, -1]) {
      const f0 = Math.max(base(z0), t0 - .075), f1 = Math.max(base(z1), t1 - .075), pt = (y, z) => [d * wide(y, z), y, z];
      const q = (bt, a0, a1, b0, b1) => d > 0 ? bt.quad(pt(a0, z0), pt(a1, z1), pt(b1, z1), pt(b0, z0), 0xffffff) : bt.quad(pt(a1, z1), pt(a0, z0), pt(b0, z0), pt(b1, z1), 0xffffff);
      q(pil ? paint : glass, base(z0), base(z1), f0, f1); q(paint, f0, f1, t0, t1);
    }
  }
  // Anbauteile
  const det = new Batch, head = new Batch, tail = new Batch, dk = 0x15181b, low = id === 'zuffen' || id === 'toro', yl = s.nose[1][1] - (low ? .02 : .07), nz = zEnd(yl, 1), tz = zEnd(s.belt - .16, -1);
  det.box(0, .22, 0, s.W - .62, s.belt * .55, s.L - .5, dk, { bottom: true });
  for (const d of [-1, 1]) {
    const hx = d * (hw * .87 - .27);
    if (id === 'kasten' || id === 'bulli') { const c = new T.CylinderGeometry(.14, .14, .16, 18); c.rotateX(Math.PI / 2); head.geo(c, 0xffffff, hx, yl, nz - .02); const e = new T.CylinderGeometry(.18, .18, .12, 18); e.rotateX(Math.PI / 2); det.geo(e, 0xb8bec3, hx, yl, nz - .03); }
    else { const eye = (b, w, h, z, c) => { const e = new T.SphereGeometry(1, 20, 12); e.scale(w, h, .2); e.rotateY(d * .3); e.rotateZ(d * .04); b.geo(e, c, hx, yl, z); }; eye(det, .27, low ? .058 : .083, nz - .12, dk); eye(head, .255, low ? .047 : .07, nz - .112, 0xffffff); for (const q of [-.09, .08]) { const e = new T.SphereGeometry(low ? .036 : .05, 14, 10); det.geo(e, 0x9aa7b0, hx + q, yl, nz + (low ? .062 : .05) - (d * q > 0 ? .03 : 0)); } }
    const lamp = (b, w, h, z, c) => { const e = new T.SphereGeometry(1, 18, 10); e.scale(w, h, .17); e.rotateY(-d * .3); b.geo(e, c, d * (hw * .87 - .22), s.belt - .18, z); }; lamp(det, .28, .105, tz + .12, dk); lamp(tail, .245, .07, tz + .1, 0xffffff);
    det.box(d * .5, .24, zEnd(.4, -1) + .05, .16, .09, .14, 0x9aa1a6);                                    // Auspuff
    const mz = G[0][0] - .32, mx = hw * side(s.belt, mz); paint.box(d * (mx + .09), s.belt + .04, mz, .2, .14, .13, 0xffffff, { bottom: true });
    const X = (y, z) => hw * side(y, z);
    for (const z of [mz - .05, ...s.pil, ...(s.pil.length > 1 ? [] : [s.pil[0] - .25])].slice(0, 3)) for (let y = .34; y < s.belt - .06; y += .08) det.box(d * (X(y + .04, z) - .004), y, z, .02, .082, .014, 0x202327);  // Türfugen
    for (const z of s.pil) det.box(d * (X(s.belt - .16, z + .17)), s.belt - .18, z + .17, .035, .03, .17, 0xb8bec3);  // Türgriffe
    det.box(d * (hw - .08), .2, 0, .1, .1, s.wb - s.r * 2.6, dk);                                         // Schweller
  }
  if (id !== 'bulli') det.box(0, yl - .13, zEnd(yl - .08, 1) - .09, low ? .5 : hw * .85, low ? .06 : .2, .2, dk); else { const e = new T.TorusGeometry(.16, .02, 6, 22); det.geo(e, 0xd8dde0, 0, yl + .02, nz + .02); }
  if (id === 'bayro') for (const d of [-1, 1]) { det.box(d * .17, yl - .15, zEnd(yl - .08, 1) - .07, .28, .24, .2, 0xb8bec3); det.box(d * .17, yl - .13, zEnd(yl - .08, 1) - .06, .24, .2, .2, dk); }
  det.box(0, .27, zEnd(.36, 1) - .09, hw * 1.35, .13, .2, dk);
  for (const f of [1, -1]) { const y = f > 0 ? .41 : s.belt - .4, z = zEnd(y + .05, f); det.box(0, y, z - f * .08, .52, .115, .22, 0xf6f6f2); det.box(f * .235, y, z - f * .078, .05, .115, .222, 0x0a4da3); }
  if (s.spoiler) { const y = s.belt + (s.spoiler > 1 ? .42 : .2), z = -hl + .28; paint.box(0, y, z, s.W * .84, .05, .34, 0xffffff, { bottom: true }); for (const d of [-1, 1]) det.box(d * .5, s.belt - .02, z, .06, y - s.belt + .03, .16, dk); }
  if (s.bed) det.flat(0, -1.65, 1.5, 1.6, s.belt + .035, 0x24272a);
  if (s.taxi) { det.box(0, s.H + .02, .1, .62, .2, .2, 0xf6c500); }
  let blue = null, blue2 = null;
  if (s.police) { det.box(0, s.H + .02, .05, 1.25, .06, .32, dk); blue = new Batch; blue.box(.36, s.H + .07, .05, .5, .15, .28, 0xffffff); blue2 = new Batch; blue2.box(-.36, s.H + .07, .05, .5, .15, .28, 0xffffff); }
  // Rad mit Fünfspeichenfelge (Achse = x)
  for (const d of [-1, 1]) for (const z of [-zw, zw]) { const t = new T.TorusGeometry(R + .012, .022, 6, 26, Math.PI * 1.08); t.rotateZ(-.12); t.rotateY(Math.PI / 2); det.geo(t, dk, d * (hw * side(.55, z) - .035), s.r, z); }   // Radlaufkanten
  if (low || id === 'polizei') tail.box(0, s.belt - .19, tz + .06, hw * 1.1, .03, .1, 0xffffff);
  // Innenraum hinter den Scheiben
  for (let k = 0; k < 10; k++) { const a0 = lerp(zf - .1, zr + .1, k / 10), a1 = lerp(zf - .1, zr + .1, (k + 1) / 10), w = hw * .84; det.quad([-w, base(a0) + .075, a0], [w, base(a0) + .075, a0], [w, base(a1) + .075, a1], [-w, base(a1) + .075, a1], 0x101214); }
  const zs = lerp(zf, zr, .5), seat = z => { for (const d of [-1, 1]) { det.box(d * hw * .4, s.belt - .05, z, .42, (s.H - s.belt) * .5, .13, 0x3a2f28); det.box(d * hw * .4, s.belt + (s.H - s.belt) * .45, z, .24, .13, .1, 0x3a2f28); } }; seat(zs); if (s.L > 4.3 && !low && !s.bed) seat(zs - .85);
  const sw = new T.TorusGeometry(.17, .02, 6, 18); sw.rotateX(-.4); det.geo(sw, 0x1c1e20, hw * .4, s.belt + .1, zs + .62);
  const wh = new Batch, r = s.r, cy = (ra, w, c, x = 0, n = 22) => { const q = new T.CylinderGeometry(ra, ra, w, n); q.rotateZ(Math.PI / 2); wh.geo(q, c, x); };
  const ti = new T.LatheGeometry([[r * .7, -.115], [r * .88, -.125], [r * .97, -.1], [r, -.06], [r, .06], [r * .97, .1], [r * .88, .125], [r * .7, .115]].map(p => new T.Vector2(...p)), 30); ti.rotateZ(Math.PI / 2); wh.geo(ti, 0x18191b); cy(r * .72, .245, 0x2a2d30); const rim = low ? 0x3a3e42 : 0xcfd4d8;
  for (const d of [-1, 1]) { const to = new T.TorusGeometry(r * .69, .025, 6, 22); to.rotateY(Math.PI / 2); wh.geo(to, rim, d * .12); for (let i = 0; i < 5; i++) { const q = new T.BoxGeometry(.03, r * .68, .075); q.translate(d * .125, r * .34, 0); q.rotateX(i * Math.PI * .4); wh.geo(q, rim); } cy(.06, .02, rim, d * .13, 10); }
  const out = b => b.build();
  return shells[id] = { paint: crease(out(paint)), glass: crease(out(glass)), det: out(det), head: out(head), tail: out(tail), wheel: out(wh), blue: blue && out(blue), blue2: blue2 && out(blue2), side };
}
const paints = {}, CM = {
  glass: new T.MeshStandardMaterial({ color: 0x0b1216, roughness: .04, metalness: .3, transparent: true, opacity: .66, envMapIntensity: 1.5 }), man: new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), det: new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .3 }),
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
const SKIN = [0xf1c7a3, 0xd9a07a, 0x9a6544, 0x6b432b, 0xffd9ba], CLOTH = [0x3d5a80, 0xc1121f, 0x2a9d8f, 0xe9c46a, 0x6d597a, 0xf1f1ec, 0x31572c, 0xff8fab, 0x22262b];
function pedModel(o = {}) {
  const skin = o.skin ?? pick(SKIN), shirt = o.shirt ?? pick(CLOTH), pants = o.pants ?? pick([0x263044, 0x3f3a36, 0x5b6b7b, 0x1b1b1e, 0x8d7b68]), hair = o.hair ?? pick([0x20150f, 0x5a3820, 0xc99a4b, 0x8a8a8a, 0x7a2e18]);
  const k = [skin, shirt, pants, hair, o.kind || 0].join(); let q = pedGeo[k];
  if (!q) {
    const t = new Batch, cap = (r, l, c, x, y, z = 0, sx = 1) => { const g = new T.CapsuleGeometry(r, l, 3, 10); g.scale(sx, 1, .72); t.geo(g, c, x, y, z); };
    cap(.21, .34, shirt, 0, 1.2, 0, 1.12); cap(.19, .06, pants, 0, .92, 0, 1.05); t.geo(new T.CylinderGeometry(.065, .075, .14, 8), skin, 0, 1.53, 0);
    const hd = new T.SphereGeometry(.145, 14, 10); hd.scale(.92, 1.15, 1); t.geo(hd, skin, 0, 1.69, .01);
    const hr = new T.SphereGeometry(.158, 14, 8, 0, 7, 0, 1.45); hr.scale(.95, 1.12, 1.04); hr.rotateX(-.35); t.geo(hr, hair, 0, 1.71, -.012);
    for (const d of [-1, 1]) t.box(d * .05, 1.7, .145, .025, .03, .02, 0x15181b); t.box(0, 1.645, .15, .03, .05, .035, skin);
    if (o.kind === 'cop') { t.geo(new T.CylinderGeometry(.19, .165, .08, 14), 0x14213d, 0, 1.83, 0); t.box(0, 1.79, .15, .24, .02, .13, 0x0d1117); t.box(0, 1.22, .165, .34, .1, .02, 0xe8f04a); t.box(0, 1.22, -.165, .34, .1, .02, 0xe8f04a); }
    if (o.kind === 'me') { t.box(0, 1.665, .1, .27, .12, .12, 0x15181b); t.box(0, 1.2, -.2, .32, .42, .14, 0xf6c500); }
    const limb = (r, l, c, tip, foot) => { const b = new Batch, g = new T.CapsuleGeometry(r, l, 3, 8); g.translate(0, -l / 2, 0); b.geo(g, c); if (foot) b.box(0, -l - r - .04, .05, .12, .1, .27, 0x1c1c1e); else b.geo(new T.SphereGeometry(r * 1.05, 8, 6), tip, 0, -l - r * .6, 0); return b.build(); };
    q = pedGeo[k] = { t: t.build(), arm: limb(.058, .5, shirt, skin), leg: limb(.082, .7, pants, 0, 1) };
  }
  const g = new T.Group, rig = new T.Group, m = (ge, x, y) => { const o = new T.Mesh(ge, M.plain); o.castShadow = true; o.position.set(x, y, 0); rig.add(o); return o; };
  m(q.t, 0, 0); g.add(rig); return { g, rig, al: m(q.arm, .27, 1.42), ar: m(q.arm, -.27, 1.42), ll: m(q.leg, .1, .9), lr: m(q.leg, -.1, .9), ph: Math.random() * 6 };
}
function walkAnim(m, v, dt) { m.ph += v * dt * 2.3; const a = Math.min(1, v / 5) * .85 + (v > .2 ? .18 : 0), s = Math.sin(m.ph) * a; m.ll.rotation.x = s; m.lr.rotation.x = -s; m.al.rotation.x = -s; m.ar.rotation.x = s; m.al.rotation.z = .1; m.ar.rotation.z = -.1; m.rig.rotation.x = Math.min(v, 7) * .02; m.rig.position.y = Math.abs(Math.cos(m.ph)) * a * .05; }
function handsUp(m) { m.al.rotation.set(0, 0, 2.7); m.ar.rotation.set(0, 0, -2.7); }
