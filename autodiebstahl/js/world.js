// Stadt: Straßen, Häuser, Banken, Licht. Einheiten = Meter. y ist oben.
const T = THREE, P = 80, N = 7, W = N * P, HALF = 8;
const TOUCH = matchMedia('(pointer:coarse)').matches;
let _s = 4242;
const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;   // fester Zufall: die Stadt ist immer gleich
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Sammelt viele Flächen in einer einzigen Geometrie (schnell zu zeichnen)
class Batch {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  quad(a, b, c, d, col = 0xffffff, uv = [0, 0, 1, 1]) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    const k = Batch.col(col), [u0, v0, u1, v1] = uv;
    this.p.push(...a, ...b, ...c, ...a, ...c, ...d);
    this.u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    for (let i = 0; i < 6; i++) { this.n.push(...n); this.c.push(k.r, k.g, k.b); }
  }
  static col(c) { return (Batch.cache[c] ||= new T.Color(c)); }
  box(x, y, z, w, h, d, col, o = {}) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h;
    const m = o.uv, r = () => m ? Math.floor(rnd() * 4) / 4 : 0;
    const uv = len => { if (!m) return undefined; const a = r(), b = r(); return [a, b, a + Math.max(1, Math.round(len / m[0])) / 4, b + Math.max(1, Math.round(h / m[1])) / 4]; };
    this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], col, uv(w));
    this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], col, uv(d));
    this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], col, uv(w));
    this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], col, uv(d));
    if (!o.noTop) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col);
    if (o.bottom) this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col);
  }
  flat(x, z, w, d, y, col) { this.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], col); }
  tile(x, z, w, d, y, col, m) { const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2; this.quad([a, y, e], [b, y, e], [b, y, c], [a, y, c], col, [a / m, -e / m, b / m, -c / m]); }
  geo(g, col, x = 0, y = 0, z = 0) {
    g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, k = Batch.col(col);
    for (let i = 0; i < p.count; i++) { this.p.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); this.n.push(n.getX(i), n.getY(i), n.getZ(i)); this.u.push(0, 0); this.c.push(k.r, k.g, k.b); }
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    return g;
  }
}
Batch.cache = {};

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

const scene = new T.Scene();
scene.fog = new T.Fog(0xc9d8e6, 90, 420);

/* ---------- Kollision ---------- */
const cells = {};
function solid(x0, z0, x1, z1, h = 10) {
  const k = Math.floor((x0 + x1) / 2 / P) + ',' + Math.floor((z0 + z1) / 2 / P), c = { x0, z0, x1, z1, h, off: false };
  (cells[k] ||= []).push(c); return c;
}
const cellAt = (x, z) => cells[Math.floor(x / P) + ',' + Math.floor(z / P)] || [];
const EDGE = 17;
// Schiebt einen Kreis aus Wänden heraus; liefert die Normale der letzten Berührung
function pushOut(o, r) {
  let hit = null;
  for (const c of cellAt(o.x, o.z)) {
    if (c.off) continue;
    const px = clamp(o.x, c.x0, c.x1), pz = clamp(o.z, c.z0, c.z1); let dx = o.x - px, dz = o.z - pz; const d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > 1e-4) { dx /= d; dz /= d; o.x = px + dx * r; o.z = pz + dz * r; }
    else {
      const m = [o.x - c.x0, c.x1 - o.x, o.z - c.z0, c.z1 - o.z], i = m.indexOf(Math.min(...m));
      dx = [-1, 1, 0, 0][i]; dz = [0, 0, -1, 1][i];
      if (i < 2) o.x = (i ? c.x1 + r : c.x0 - r); else o.z = (i === 3 ? c.z1 + r : c.z0 - r);
    }
    hit = { x: dx, z: dz };
  }
  const lo = -EDGE + r, hi = W + EDGE - r;
  if (o.x < lo) { o.x = lo; hit = { x: 1, z: 0 }; } if (o.x > hi) { o.x = hi; hit = { x: -1, z: 0 }; }
  if (o.z < lo) { o.z = lo; hit = { x: 0, z: 1 }; } if (o.z > hi) { o.z = hi; hit = { x: 0, z: -1 }; }
  return hit;
}
function blocked(x, z, y = 2.5) { for (const c of cellAt(x, z)) if (!c.off && c.h > y && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return true; return false; }
function sees(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 2);
  for (let i = 1; i < n; i++) if (blocked(lerp(ax, bx, i / n), lerp(az, bz, i / n))) return false;
  return true;
}
const onBlock = (x, z) => { const a = ((x % P) + P) % P, b = ((z % P) + P) % P; return x < -HALF || z < -HALF || x > W + HALF || z > W + HALF || (a > HALF && a < P - HALF && b > HALF && b < P - HALF && x > 0 && z > 0 && x < W && z < W); };
const groundY = (x, z) => onBlock(x, z) ? 0.14 : 0;

/* ---------- Texturen ---------- */
const lit = [];                                            // welche Fenster nachts leuchten
for (let i = 0; i < 16; i++) lit.push(rnd() < .42 ? pick(['#ffd58a', '#ffe9bd', '#ffc56b', '#cfe4ff'], rnd) : null);
const bays = f => (g, w) => { const s = w / 4; for (let i = 0; i < 16; i++) f(g, (i % 4) * s, Math.floor(i / 4) * s, s, lit[i]); };
// Höhenbild in Normalen umrechnen: gibt Fugen, Simsen und Ziegeln echte Tiefe im Licht
function normalTex(src, k = 2) {
  const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data, H = (x, y) => d[(((y + h) % h) * w + (x + w) % w) * 4] / 255;
  const t = canvasTex(w, h, g => { const o = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (H(x - 1, y) - H(x + 1, y)) * k, Y = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(X, Y, 1), i = (y * w + x) * 4; o.data[i] = (X / l * .5 + .5) * 255; o.data[i + 1] = (Y / l * .5 + .5) * 255; o.data[i + 2] = (1 / l * .5 + .5) * 255; o.data[i + 3] = 255; } g.putImageData(o, 0, 0); }, true);
  t.colorSpace = T.NoColorSpace; return t;
}
const newCanvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = f; g.fillRect(0, 0, w, h); return [c, g]; };
const grey = v => `rgb(${v},${v},${v})`, wrapTex = (c, srgb) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; return t; };
function facade(brick) {
  const S = 1024, [cc, c] = newCanvas(S, S, brick ? '#cfc3b6' : '#fff'), [hc, h] = newCanvas(S, S, grey(brick ? 95 : 128)), [rc, r] = newCanvas(S, S, grey(brick ? 225 : 235));
  const box = (x, y, w, q, col, hi, ro) => { if (col) { c.fillStyle = col; c.fillRect(x, y, w, q); } if (hi != null) { h.fillStyle = grey(hi); h.fillRect(x, y, w, q); } if (ro != null) { r.fillStyle = grey(ro); r.fillRect(x, y, w, q); } };
  if (brick) for (let y = 0; y < 128; y++) for (let x = -1; x < 32; x++) { const v = 200 + Math.random() * 55 | 0; box(x * 32 + (y % 2) * 16 + 1, y * 8 + 1, 30, 6, `rgb(${v},${v - 8},${v - 14})`, 125 + Math.random() * 20 | 0); }
  else for (let i = 0; i < 26000; i++) { const q = 116 + Math.random() * 26 | 0; h.fillStyle = grey(q); h.fillRect(Math.random() * S, Math.random() * S, 3, 3); c.fillStyle = `rgba(80,60,40,${Math.random() * .05})`; c.fillRect(Math.random() * S, Math.random() * S, 5, 4); }
  for (let i = 0; i < 16; i++) {
    const x = (i % 4) * 256, y = (i >> 2) * 256; const k = c.createLinearGradient(0, y + 60, 0, y + 260); k.addColorStop(0, 'rgba(50,40,30,.13)'); k.addColorStop(1, 'rgba(50,40,30,0)'); c.fillStyle = k; c.fillRect(x + 56, y + 224, 144, 32);   // Regenspuren
    box(x + 54, y + 28, 148, 188, '#e4ddd0', 185, 215); box(x + 46, y + 22, 164, 16, '#eee8dc', 235, 215); box(x + 66, y + 44, 124, 166, '#26282a', 20, 200); box(x + 70, y + 48, 116, 160, '#f5f2ea', 70, 120);
    for (const [a, b, w, q] of [[78, 56, 46, 48], [132, 56, 46, 48], [78, 114, 46, 84], [132, 114, 46, 84]]) {
      const l = c.createLinearGradient(x + a, y + b, x + a + w, y + b + q); l.addColorStop(0, '#7b96a8'); l.addColorStop(.45, '#34454f'); l.addColorStop(1, '#161e24'); box(x + a, y + b, w, q, l, 40, 18);
      if (i % 3) { c.fillStyle = 'rgba(240,235,222,.42)'; c.fillRect(x + a + (a < 100 ? 0 : 30), y + b, 16, q); }                                 // Gardine
    }
    box(x + 42, y + 210, 172, 14, '#d8cfbf', 255, 210); box(x, y + 248, 256, 8, 'rgba(255,250,240,.5)', 175);
  }
  return { map: wrapTex(cc, true), normalMap: normalTex(hc, brick ? 2.2 : 2.6), roughnessMap: wrapTex(rc) };
}
const plaster = facade(false), brickF = facade(true);
const altLit = canvasTex(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); bays((g, x, y, s, l) => { if (l) { g.fillStyle = l; g.fillRect(x + 19, y + 14, 12, 12); g.fillRect(x + 33, y + 14, 12, 12); g.fillRect(x + 19, y + 28, 12, 21); g.fillRect(x + 33, y + 28, 12, 21); } })(g, w); }, true);
const towMap = canvasTex(512, 512, (g, w) => {
  g.fillStyle = '#dfe5ea'; g.fillRect(0, 0, w, w);
  bays((g, x, y, s) => { const k = g.createLinearGradient(x, y, x + s, y + s); k.addColorStop(0, '#8fb2c9'); k.addColorStop(.5, '#40617a'); k.addColorStop(1, '#2b4356'); g.fillStyle = k; g.fillRect(x + 5, y + 8, 56, 100); g.fillRect(x + 66, y + 8, 57, 100); g.fillStyle = '#9aa6af'; g.fillRect(x, y + 114, s, 8); })(g, w);
}, true);
const towLit = canvasTex(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); bays((g, x, y, s, l) => { if (l) { g.fillStyle = l; g.fillRect(x + 3, y + 4, 28, 50); if (l < '#f') g.fillRect(x + 33, y + 4, 28, 50); } })(g, w); }, true);
const SHOPS = [['DÖNER HAUS', '#c1121f', '#fff'], ['BÄCKEREI KRUME', '#e9d8a6', '#5b3a1e'], ['APOTHEKE', '#fff', '#c8102e'], ['SPÄTI 24', '#14213d', '#ffd60a'], ['FRISEUR SCHNITT', '#2b2d42', '#fff'], ['BLUMEN LILO', '#386641', '#fff'], ['ELEKTRO WATT', '#0077b6', '#fff'], ['EISCAFÉ ROMA', '#f4acb7', '#6d1a36']];
const shopMap = canvasTex(2048, 1024, g => { g.scale(2, 2); SHOPS.forEach((s, i) => {
  const x = (i % 2) * 512, y = (i >> 1) * 128;
  g.fillStyle = '#8b8378'; g.fillRect(x, y, 512, 128); g.fillStyle = s[1]; g.fillRect(x + 6, y + 4, 500, 32);
  g.fillStyle = s[2]; g.font = '700 25px "Barlow Condensed",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s[0], x + 256, y + 21);
  for (const [a, b] of [[14, 180], [318, 180]]) { const k = g.createLinearGradient(0, y + 40, 0, y + 128); k.addColorStop(0, '#fbe7b8'); k.addColorStop(1, '#6b5a48'); g.fillStyle = k; g.fillRect(x + a, y + 44, b, 72); g.fillStyle = 'rgba(40,30,30,.55)'; for (let q = 0; q < 7; q++) g.fillRect(x + a + 8 + q * 25, y + 84 + (q * 7) % 14, 15, 32); }
  g.fillStyle = '#26333f'; g.fillRect(x + 212, y + 42, 88, 86); g.fillStyle = '#f7dfa4'; g.fillRect(x + 219, y + 49, 34, 72); g.fillRect(x + 259, y + 49, 34, 72);
}); });
const glowTex = canvasTex(128, 128, g => { const k = g.createRadialGradient(64, 64, 0, 64, 64, 64); k.addColorStop(0, 'rgba(255,214,150,.75)'); k.addColorStop(.5, 'rgba(255,190,110,.22)'); k.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); });
function speckle(S, base, n, spread, size, extra) {                 // Farb-, Höhen- und Glanzbild für Böden
  const [cc, c] = newCanvas(S, S, base), [hc, h] = newCanvas(S, S, grey(128)), [rc, r] = newCanvas(S, S, grey(225));
  for (let i = 0; i < n; i++) { const x = Math.random() * S, y = Math.random() * S, v = Math.random(), q = 1 + Math.random() * size; c.fillStyle = v < .5 ? `rgba(0,0,0,${spread * Math.random()})` : `rgba(255,255,255,${spread * .8 * Math.random()})`; c.fillRect(x, y, q, q); h.fillStyle = grey(70 + Math.random() * 120 | 0); h.fillRect(x, y, q, q); }
  extra?.(c, h, r, S); return { map: wrapTex(cc, true), normalMap: normalTex(hc, 1.3), roughnessMap: wrapTex(rc) };
}
const asphalt = speckle(1024, '#504d4a', 90000, .19, 2.2, (c, h, r, S) => {
  for (let i = 0; i < 26; i++) { const x = Math.random() * S, y = Math.random() * S, q = 40 + Math.random() * 120, k = r.createRadialGradient(x, y, 0, x, y, q), l = c.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, 'rgba(110,110,110,.65)'); k.addColorStop(1, 'rgba(110,110,110,0)'); r.fillStyle = k; r.fillRect(0, 0, S, S); l.addColorStop(0, 'rgba(18,19,22,.28)'); l.addColorStop(1, 'rgba(18,19,22,0)'); c.fillStyle = l; c.fillRect(0, 0, S, S); }
  c.strokeStyle = 'rgba(16,17,19,.75)'; h.strokeStyle = grey(35); for (let i = 0; i < 9; i++) { let x = 120 + Math.random() * 780, y = 120 + Math.random() * 780, a = Math.random() * 7; c.lineWidth = h.lineWidth = 1.5 + Math.random() * 2.5; c.beginPath(); h.beginPath(); c.moveTo(x, y); h.moveTo(x, y); for (let j = 0; j < 14; j++) { a += (Math.random() - .5) * 1.1; x += Math.cos(a) * 14; y += Math.sin(a) * 14; c.lineTo(x, y); h.lineTo(x, y); } c.stroke(); h.stroke(); }
});
const paving = speckle(1024, '#d6d2ca', 30000, .16, 3, (c, h, r, S) => { const n = 8, q = S / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = Math.random(); c.fillStyle = v < .5 ? `rgba(60,50,40,${v * .22})` : `rgba(255,255,255,${(v - .5) * .3})`; c.fillRect(x * q, y * q, q, q); } c.strokeStyle = 'rgba(60,55,48,.75)'; h.strokeStyle = grey(20); c.lineWidth = h.lineWidth = 5; for (let i = 0; i <= n; i++) for (const g of [c, h]) { g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q, S); g.moveTo(0, i * q); g.lineTo(S, i * q); g.stroke(); } });
const lawn = speckle(512, '#ffffff', 26000, .34, 4);
const tiles = (() => { const S = 512, [cc, c] = newCanvas(S, S, '#fff'), [hc, h] = newCanvas(S, S, grey(60)); for (let y = 0; y < 16; y++) for (let x = -1; x < 16; x++) { const X = x * 32 + (y % 2) * 16, Y = y * 32, v = 175 + Math.random() * 80 | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(X, Y, 32, 32); const k = h.createLinearGradient(0, Y, 0, Y + 32); k.addColorStop(0, grey(60)); k.addColorStop(1, grey(240)); h.fillStyle = k; h.fillRect(X + 2, Y, 28, 30); c.fillStyle = 'rgba(20,10,5,.5)'; c.fillRect(X, Y + 29, 32, 3); c.fillRect(X, Y, 2, 32); } return { map: wrapTex(cc, true), normalMap: normalTex(hc, 3) }; })();
const leafTex = canvasTex(256, 256, g => { for (let i = 0; i < 150; i++) { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * 104, v = 150 + Math.random() * 105 | 0; g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(Math.random() * 7); g.fillStyle = `rgb(${v},${v},${v - 25})`; g.beginPath(); g.ellipse(0, 0, 15, 7, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(-14, -1, 28, 1.5); g.restore(); } });
const waves = (() => { const S = 256, [hc, h] = newCanvas(S, S, '#000'), o = h.createImageData(S, S), w = [[1, 3], [3, 1], [-2, 4], [5, -3], [4, 6], [-7, 5], [9, 4], [-6, -11], [13, 7]].map(q => [...q, Math.random() * 7]); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0; for (const [a, b, p] of w) v += Math.sin((a * x + b * y) / S * Math.PI * 2 + p) / Math.hypot(a, b) * 3; const i = (y * S + x) * 4; o.data[i] = 128 + v * 26; o.data[i + 3] = 255; } h.putImageData(o, 0, 0); return normalTex(hc, 5); })();
const signTex = (txt, bg, fg, w = 512, h = 96, size = 66) => canvasTex(w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `800 ${size}px "Barlow Condensed",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 4, w - 24); });

const std = o => new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...o }), front = { emissiveMap: altLit, emissive: 0xffffff, emissiveIntensity: 0 };
const M = {
  plain: std({ roughness: .78 }), alt: std({ ...plaster, ...front }), brick: std({ ...brickF, ...front }), roof: std({ ...tiles, roughness: .82 }), pave: std(paving), grass: std(lawn), leaf: std({ map: leafTex, alphaTest: .45, roughness: .85 }),
  tow: std({ map: towMap, emissiveMap: towLit, emissive: 0xffffff, emissiveIntensity: 0, roughness: .16, metalness: .55 }),
  shop: new T.MeshStandardMaterial({ map: shopMap, emissiveMap: shopMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: .35 }),
  lamp: new T.MeshBasicMaterial({ color: 0xffe2b0 }),
  glow: new T.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, fog: false }),
};
const B = { brick: new Batch, roof: new Batch, pave: new Batch, grass: new Batch, leaf: new Batch, plain: new Batch, alt: new Batch, tow: new Batch, shop: new Batch, lamp: new Batch, glow: new Batch, ground: new Batch };

/* ---------- Bausteine ---------- */
const WALLS = [0xf2d6a2, 0xe8b796, 0xd9dcc6, 0xf3ead7, 0xc9d6dc, 0xe6a57e, 0xe9c46a, 0xcfb8a5, 0xb5c7b0], ROOFS = [0xa8452f, 0x8f3b2b, 0x6b4038, 0xb5533a, 0x4d4a50];
function house(x0, z0, x1, z1, h, alongX, street) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, rc = pick(ROOFS, rnd), rh = 4.2, o = .5;
  const bk = rnd() < .38; (bk ? B.brick : B.alt).box(x, 0, z, w, h, d, bk ? pick([0xb5654a, 0xa85a44, 0xc98a62, 0xd8b890], rnd) : pick(WALLS, rnd), { uv: [3.5, 3.3], noTop: true });
  B.plain.box(x, h - .25, z, w + .5, .35, d + .5, 0xeee6d8);
  const a = x0 - o, b = x1 + o, c = z0 - o, e = z1 + o, y = h + .1, t = y + rh, gable = 0xe8dcc8;
  const ruv = [0, 0, (alongX ? w : d) / 4, 2];
  if (alongX) {
    B.roof.quad([a, y, e], [b, y, e], [b, t, z], [a, t, z], rc, ruv); B.roof.quad([b, y, c], [a, y, c], [a, t, z], [b, t, z], rc, ruv);
    B.plain.quad([x1, y, e], [x1, y, c], [x1, t, z], [x1, t, z], gable); B.plain.quad([x0, y, c], [x0, y, e], [x0, t, z], [x0, t, z], gable);
  } else {
    B.roof.quad([b, y, e], [b, y, c], [x, t, c], [x, t, e], rc, ruv); B.roof.quad([a, y, c], [a, y, e], [x, t, e], [x, t, c], rc, ruv);
    B.plain.quad([a, y, z1], [b, y, z1], [x, t, z1], [x, t, z1], gable); B.plain.quad([b, y, z0], [a, y, z0], [x, t, z0], [x, t, z0], gable);
  }
  B.plain.box(x + (rnd() - .5) * w * .5, h + 2, z + (rnd() - .5) * d * .3, .9, 3.6, .9, 0x7d4a3a);
  for (const s of street) { shop(s, x0, z0, x1, z1); if (rnd() < .45) balconies(s, x0, z0, x1, z1, h); }
  solid(x0, z0, x1, z1, h + 3);
}
const dirOf = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] };
function balconies(s, x0, z0, x1, z1, h) {
  const [nx, nz] = dirOf[s], cx = nx > 0 ? x1 : nx < 0 ? x0 : (x0 + x1) / 2, cz = nz > 0 ? z1 : nz < 0 ? z0 : (z0 + z1) / 2, W2 = 1.7, ir = 0x23272b;
  const b = (u, o, y, wu, hh, wo, c) => B.plain.box(cx + nx * o + nz * u, y, cz + nz * o + nx * u, nx ? wo : wu, hh, nx ? wu : wo, c, { bottom: true });
  for (let y = 3.75; y < h - 2.5; y += 3.3) { b(0, .6, y - .16, W2 * 2, .16, 1.2, 0xd9d2c4); b(0, 1.15, y + .95, W2 * 2, .06, .06, ir); for (const d of [-1, 1]) b(d * (W2 - .03), .6, y + .95, .06, .06, 1.15, ir); for (let u = -W2 + .04; u <= W2; u += .24) b(u, 1.15, y, .03, .95, .03, ir); if (rnd() < .6) for (let u = -1.2; u < 1.3; u += .6) { b(u, 1.3, y + .62, .5, .2, .2, 0x8c4a32); b(u, 1.3, y + .82, .46, .16, .24, pick([0xd6336c, 0xe8590c, 0x5c940d, 0xf1f3f5], rnd)); } }
}
function shop(s, x0, z0, x1, z1) {
  const i = Math.floor(rnd() * 8), u = (i % 2) * .5, v = 1 - (i >> 1) * .25 - .25, uv = [u, v, u + .5, v + .25], h = 3.7, y = .14, q = .12, c = 0xffffff;
  const E = { s: [[x0, z1 + q], [x1, z1 + q]], n: [[x1, z0 - q], [x0, z0 - q]], e: [[x1 + q, z1], [x1 + q, z0]], w: [[x0 - q, z0], [x0 - q, z1]] }[s];
  B.shop.quad([E[0][0], y, E[0][1]], [E[1][0], y, E[1][1]], [E[1][0], h, E[1][1]], [E[0][0], h, E[0][1]], c, uv);
  const mx = (E[0][0] + E[1][0]) / 2, mz = (E[0][1] + E[1][1]) / 2, ns = s === 's' || s === 'n';
  B.plain.box(mx, h, mz, ns ? x1 - x0 : .7, .16, ns ? .7 : z1 - z0, 0xe2dacb);
  if (rnd() < .5) {                                                // Markise
    const [nx, nz] = dirOf[s], L = ns ? x1 - x0 : z1 - z0, n = 10, c1 = pick([0xb3261e, 0x1f5f4a, 0x1d4e89, 0xc77d0a], rnd), w = L * .36, sg = nz - nx;
    for (const m of [-1, 1]) for (let i = 0; i < n; i++) { const p = (u, o, y) => [mx + nx * o + (nx ? 0 : u * sg), y, mz + nz * o + (nx ? u * sg : 0)], a = m * L * .27 - w / 2 + i / n * w, b = a + w / n, k = i % 2 ? 0xf4f1ea : c1; B.plain.quad(p(a, 1.35, 2.45), p(b, 1.35, 2.45), p(b, .05, 2.95), p(a, .05, 2.95), k); B.plain.quad(p(b, 1.35, 2.44), p(a, 1.35, 2.44), p(a, .05, 2.94), p(b, .05, 2.94), k); B.plain.quad(p(a, 1.35, 2.25), p(b, 1.35, 2.25), p(b, 1.35, 2.46), p(a, 1.35, 2.46), k); }
  }
}
function tree(x, z, s = 1) {
  const g = pick([0x6f9a3e, 0x84a844, 0x5b8a3a, 0x93ad4a], rnd), L = B.leaf, wood = 0x5a4636, cy = 4.1 * s, V = new T.Vector3, Q = new T.Quaternion, E = new T.Euler, k = Batch.col(g);
  B.plain.geo(new T.CylinderGeometry(.1 * s, .23 * s, 3.2 * s, 8), wood, x, 1.6 * s, z);
  for (let i = 0; i < 4; i++) { const b = new T.CylinderGeometry(.035 * s, .08 * s, 1.8 * s, 5); b.translate(0, .9 * s, 0); b.rotateZ(.7); b.rotateY(i * 1.6 + rnd()); B.plain.geo(b, wood, x, 2.6 * s, z); }
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4, v = 1 - (i + .5) / 23, r = Math.sqrt(1 - v * v), R = (1.25 + rnd() * .55) * s, c = [Math.cos(a) * r * R, v * R * .95, Math.sin(a) * r * R], q = (.72 + rnd() * .35) * s; Q.setFromEuler(E.set(rnd() * 6, rnd() * 6, rnd() * 6));
    const P4 = [[-q, -q], [q, -q], [q, q], [-q, q]].map(p => { V.set(p[0], p[1], 0).applyQuaternion(Q); return [c[0] + V.x, c[1] + V.y, c[2] + V.z]; }), sh = .62 + .38 * clamp((c[1] / s + 1.6) / 3, 0, 1);
    for (const o of [[0, 1, 2, 0, 2, 3], [0, 2, 1, 0, 3, 2]]) for (const j of o) { const p = P4[j], l = Math.hypot(p[0], p[1] + .6 * s, p[2]) || 1; L.p.push(x + p[0], cy + p[1], z + p[2]); L.n.push(p[0] / l, (p[1] + .6 * s) / l, p[2] / l); L.u.push(j === 1 || j === 2 ? 1 : 0, j > 1 ? 1 : 0); L.c.push(k.r * sh, k.g * sh, k.b * sh); }
  }
  solid(x - .25, z - .25, x + .25, z + .25, 2);
}
const tufts = [];
function board(txt, bg, fg, x, y, z, w, h) {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: signTex(txt, bg, fg, Math.round(96 * w / h), 96) })); m.position.set(x, y, z); scene.add(m);
}

/* ---------- Stadtplan ---------- h Altbau, t Hochhaus, s Park, p Parkplatz, b Bank, 1 Versteck, 2 Tuning, 3 Schrottplatz, 4 Lackiererei */
const PLAN = ['hhphhbh', 'h1hthhp', 'phttshh', 'hbtsth2', 'hhsttph', '3phhhhh', 'hhhbh4s'];
const spots = [], banks = [], places = {};
const BANKS = [['SPARBANK NORD', 42000, 3], ['ALTSTADT KREDIT', 65000, 4], ['GOLDHAFEN BANK', 95000, 5]];

function buildBlock(k, i, j) {
  const x = i * P, z = j * P, q = 12, r = 68;
  B.plain.box(x + 40, 0, z + 40, 64, .14, 64, 0xaaa59b, { noTop: true }); B.pave.tile(x + 40, z + 40, 64, 64, .14, 0xc9c4ba, 4);                            // Gehweg
  const inner = { s: 0x6f9a4a, h: 0x7d9560, t: 0xc4c1ba, p: 0x4c4e52 }[k] || 0x8c8a85;
  if (k === 's' || k === 'h') B.grass.tile(x + 40, z + 40, 56, 56, .155, k === 's' ? 0x7f9f4c : 0x7f8f58, 5); else if (k === 't') B.pave.tile(x + 40, z + 40, 56, 56, .155, 0xded9d0, 8); else B.ground.flat(x + 40, z + 40, 56, 56, .155, inner);
  if (k === 's') for (let a = 0; a < 2600; a++) { const u = 13 + rnd() * 54, v = 13 + rnd() * 54; if (Math.abs(u - 40) > 2.3 && Math.abs(v - 40) > 2.3 && Math.hypot(u - 40, v - 40) > 6.8) tufts.push(x + u, z + v); }
  if (k === 'h') {
    for (let a = 0; a < 4; a++) {
      const st = a === 0 ? 'w' : a === 3 ? 'e' : '';
      house(x + q + a * 14, z + q, x + q + a * 14 + 14, z + q + 12, 9.9 + Math.floor(rnd() * 3) * 3.3, true, 'n' + st);
      house(x + q + a * 14, z + r - 12, x + q + a * 14 + 14, z + r, 9.9 + Math.floor(rnd() * 3) * 3.3, true, 's' + st);
    }
    for (let a = 0; a < 2; a++) {
      house(x + q, z + 24 + a * 16, x + q + 12, z + 40 + a * 16, 9.9 + Math.floor(rnd() * 2) * 3.3, false, 'w');
      house(x + r - 12, z + 24 + a * 16, x + r, z + 40 + a * 16, 9.9 + Math.floor(rnd() * 2) * 3.3, false, 'e');
    }
    tree(x + 36, z + 36); tree(x + 45, z + 44, 1.2);
  } else if (k === 't') {
    for (const [a, b] of [[25, 25], [55, 25], [25, 55], [55, 55]]) {
      const w = 20 + Math.floor(rnd() * 2) * 3.5, h = 26.4 + Math.floor(rnd() * 11) * 3.3, col = pick([0xffffff, 0xd9e6ee, 0xf1e3cf, 0xbccad6, 0xe7d3c6], rnd), X = x + a, Z = z + b;
      B.tow.box(X, 4, Z, w, h, w, col, { uv: [3.5, 3.3] }); B.plain.box(X, 0, Z, w - 1.4, 4, w - 1.4, 0x39424b); B.plain.box(X, 3.8, Z, w + .8, .5, w + .8, 0xe9ecee);
      for (const c of [-1, 1]) for (const d of [-1, 1]) B.plain.box(X + c * (w / 2 - .5), 0, Z + d * (w / 2 - .5), .7, 4, .7, 0xd7dadd);
      B.plain.box(X, h + 4, Z, w + .4, .8, w + .4, 0xcfd4d8); B.plain.box(X + 3, h + 4.8, Z - 2, 6, 2.6, 5, 0x8e969c);
      if (rnd() < .5) B.plain.box(X - 5, h + 4.8, Z + 4, .3, 9, .3, 0xb23a3a);
      solid(X - w / 2, Z - w / 2, X + w / 2, Z + w / 2, h);
    }
    tree(x + 40, z + 14, .8); tree(x + 40, z + 66, .8); tree(x + 40, z + 40, 1.1);
  } else if (k === 's') {
    B.ground.flat(x + 40, z + 40, 56, 4, .17, 0xb8a67e); B.ground.flat(x + 40, z + 40, 4, 56, .17, 0xb8a67e);
    B.plain.geo(new T.CylinderGeometry(6, 6.3, .7, 28), 0x9b9486, x + 40, .4, z + 40); B.plain.geo(new T.CylinderGeometry(5.4, 5.4, .1, 28), 0x24596e, x + 40, .76, z + 40);
    B.plain.geo(new T.CylinderGeometry(.5, 1, 2.6, 10), 0x9b9486, x + 40, 1.6, z + 40); B.plain.geo(new T.SphereGeometry(.9, 12, 8), 0x5b8fa3, x + 40, 3.2, z + 40);
    solid(x + 34.6, z + 34.6, x + 45.4, z + 45.4, 1);
    for (let a = 0; a < 20; a++) { const X = 15 + rnd() * 50, Z = 15 + rnd() * 50; if (Math.abs(X - 40) > 4 && Math.abs(Z - 40) > 4 && Math.hypot(X - 40, Z - 40) > 10) tree(x + X, z + Z, .8 + rnd() * .7); }
    for (const a of [-1, 1]) { B.plain.box(x + 40 + a * 12, .5, z + 43.2, 2.2, .12, .6, 0x8a5a33); B.plain.box(x + 40 + a * 12, .7, z + 43.5, 2.2, .5, .1, 0x8a5a33); }
  } else if (k === 'p') {
    B.plain.box(x + 40, 0, z + 20, 50, 5.5, 15, 0xf0ece3); B.plain.box(x + 40, 4.4, z + 27.7, 50, 1.6, .5, 0xd62828); B.plain.box(x + 40, 0, z + 27.6, 30, 3.4, .3, 0x53707f);
    board('KAUFMARKT', '#d62828', '#fff', x + 40, 5.2, z + 28, 9, 1.5); solid(x + 15, z + 12.5, x + 65, z + 27.8, 5.5);
    for (let a = 0; a < 14; a++) for (const Z of [40, 58]) {
      B.ground.flat(x + 18 + a * 3.4 - 1.7, z + Z, .12, 5, .17, 0xffffff);
      if (rnd() < .5 && a < 13) spots.push({ x: x + 18 + a * 3.4, z: z + Z, h: rnd() < .5 ? 0 : Math.PI });
    }
  } else if (k === 'b') {
    const b = BANKS[banks.length], cx = x + 40, f = z + 64, H = 7, wall = 0xe9e0cc;
    house(x + 12, z + 12, x + 25, z + 40, 13.2, false, 'w'); house(x + 12, z + 40, x + 25, z + 68, 9.9, false, 'w');
    house(x + 55, z + 12, x + 68, z + 40, 9.9, false, 'e'); house(x + 55, z + 40, x + 68, z + 68, 13.2, false, 'e');
    house(x + 25, z + 12, x + 40, z + 28, 13.2, true, 'n'); house(x + 40, z + 12, x + 55, z + 28, 9.9, true, 'n');
    B.ground.flat(cx, z + 52, 28, 24, .17, 0xd9d2c4); for (let a = 0; a < 7; a++) for (let c = 0; c < 6; c++) if ((a + c) % 2) B.ground.flat(cx - 12 + a * 4, z + 42 + c * 4, 4, 4, .18, 0xb7ab97);
    const w = (X, Z, ww, d, h = H, c = wall) => { B.plain.box(X, 0, Z, ww, h, d, c); return solid(X - ww / 2, Z - d / 2, X + ww / 2, Z + d / 2, h); };
    w(cx - 14, z + 52, .6, 24.6); w(cx + 14, z + 52, .6, 24.6); w(cx, z + 40, 28, .6); w(cx - 8.4, f, 11.2, .6); w(cx + 8.4, f, 11.2, .6);
    w(cx - 8, z + 49, 12, .6, 5, 0xa9b0b5); w(cx + 8, z + 49, 12, .6, 5, 0xa9b0b5);
    w(cx - 8, z + 55, 9, 1.1, 1.15, 0x7b4b2a); w(cx + 8, z + 55, 9, 1.1, 1.15, 0x7b4b2a); B.plain.box(cx - 8, 1.15, z + 55, 9.3, .1, 1.4, 0xf3efe6); B.plain.box(cx + 8, 1.15, z + 55, 9.3, .1, 1.4, 0xf3efe6);
    for (let a = 0; a < 6; a++) { B.plain.box(cx - 13 + a * 1.9, .2, z + 40.7, 1.7, 3.4, .7, a % 2 ? 0x8c969d : 0x9ca6ac); B.plain.box(cx + 3.6 + a * 1.9, .2, z + 40.7, 1.7, 3.4, .7, a % 2 ? 0x8c969d : 0x9ca6ac); }
    const roof = new T.Group(), rb = new Batch;
    rb.box(cx, H, z + 52, 29.4, .7, 25.4, 0xd8cdb6, { bottom: true });
    rb.quad([cx - 14.8, H + .7, f + 1.6], [cx + 14.8, H + .7, f + 1.6], [cx, H + 4.4, f + 1.6], [cx, H + 4.4, f + 1.6], 0xefe6d2);
    rb.quad([cx + 14.8, H + .7, f + 1.6], [cx + 14.8, H + .7, f - 5], [cx, H + 4.4, f - 5], [cx, H + 4.4, f + 1.6], 0x5d8a7a); rb.quad([cx - 14.8, H + .7, f - 5], [cx - 14.8, H + .7, f + 1.6], [cx, H + 4.4, f + 1.6], [cx, H + 4.4, f - 5], 0x5d8a7a);
    rb.box(cx, H - .9, f + 1.2, 29.4, 1.6, 1.1, 0xe3d8c0, { bottom: true });
    const rm = new T.Mesh(rb.build(), M.plain); rm.castShadow = true; roof.add(rm);
    const sg = new T.Mesh(new T.PlaneGeometry(15, 1.3), new T.MeshBasicMaterial({ map: signTex(b[0], '#0a4da3', '#fff', 1100, 96, 74) })); sg.position.set(cx, H - .05, f + 1.8); roof.add(sg); scene.add(roof);
    for (const a of [-12.5, -8.2, -4, 4, 8.2, 12.5]) { B.plain.geo(new T.CylinderGeometry(.42, .5, 6, 14), 0xf4ecd9, cx + a, 3.1, f + 1.2); solid(cx + a - .4, f + .8, cx + a + .4, f + 1.6, 6); }
    // Tresortür (dreht beim Knacken auf) und Geld
    const door = new T.Group(); door.position.set(cx - 1.9, 0, z + 49);
    const db = new Batch, dg = new T.CylinderGeometry(1.95, 1.95, .5, 28); dg.rotateX(Math.PI / 2); db.geo(dg, 0x8f9aa3, 1.9, 2.05, 0);
    const d2 = new T.CylinderGeometry(1.45, 1.45, .62, 28); d2.rotateX(Math.PI / 2); db.geo(d2, 0xc3ccd3, 1.9, 2.05, 0);
    const d3 = new T.TorusGeometry(.6, .08, 8, 20); db.geo(d3, 0xf6c500, 1.9, 2.05, .42); for (let a = 0; a < 3; a++) { const s = new T.BoxGeometry(1.2, .08, .08); s.rotateZ(a * Math.PI / 3); db.geo(s, 0xf6c500, 1.9, 2.05, .42); }
    const dm = new T.Mesh(db.build(), new T.MeshStandardMaterial({ vertexColors: true, metalness: .8, roughness: .3 })); door.add(dm); scene.add(door);
    B.plain.box(cx, 4.1, z + 49, 4, .9, .6, 0xa9b0b5);
    const cash = new T.Group(); for (let a = 0; a < 26; a++) { const gold = a % 3 === 0, m = new T.Mesh(new T.BoxGeometry(gold ? .7 : .55, .22, .32), cashMat[gold ? 1 : 0]); m.position.set((a % 5) * .62 - 1.25, .3 + Math.floor(a / 10) * .23, (Math.floor(a / 5) % 2) * .5 - .2); cash.add(m); }
    cash.position.set(cx, 0, z + 43.6); scene.add(cash);
    banks.push({ name: b[0], max: b[1], stars: b[2], x: cx, z: f + 5, cx, z0: z + 40, z1: f, vx: cx, vz: z + 50.6, mx: cx, mz: z + 43.6, roof, door, cash, wall: solid(cx - 2, z + 48.7, cx + 2, z + 49.3, 5), left: b[1], open: false, cool: 0, id: banks.length });
  } else {
    const [key, name, bg, fg] = { 1: ['home', 'VERSTECK', '#222', '#f6c500'], 2: ['tune', 'TUNING KRAUSE', '#b5179e', '#fff'], 3: ['scrap', 'SCHROTT & CASH', '#c4581b', '#fff'], 4: ['paint', 'LACKIEREREI BUNT', '#1b998b', '#fff'] }[k];
    const cx = x + 40, wc = { home: 0x9b5a45, tune: 0x4a4e69, scrap: 0x8a7a66, paint: 0xe4efe9 }[key];
    B.plain.box(cx, 0, z + 24, 44, 8, 24, wc); B.plain.box(cx, 8, z + 24, 45, .5, 25, 0x3a3d42); solid(cx - 22, z + 12, cx + 22, z + 36, 8);
    for (const a of [-13, 0, 13]) { B.plain.box(cx + a, 0, z + 36.1, 9, 4.8, .3, 0xd3d6d8); for (let c = 0; c < 6; c++) B.plain.box(cx + a, .5 + c * .75, z + 36.3, 9, .08, .1, 0x9ba1a6); }
    board(name, bg, fg, cx, 6.5, z + 36.3, 16, 2); B.ground.flat(cx, z + 54, 56, 28, .16, 0x5b5d61);
    if (key === 'scrap') for (let a = 0; a < 9; a++) { const X = x + 16 + (a % 2) * 5, Z = z + 42 + Math.floor(a / 2) * 5.4; for (let y = 0; y < 1 + a % 3; y++) { B.plain.box(X, .2 + y * 1.1, Z, 1.9, .8, 4.2, pick([0x9c4a2f, 0x5a6b78, 0x8a8d63, 0x7a3b3b], rnd)); B.plain.box(X, 1 + y * 1.1, Z - .2, 1.6, .35, 2, 0x2b2f33); } solid(X - 1, Z - 2.1, X + 1, Z + 2.1, 2); }
    places[key] = { key, name, x: cx, z: z + 53 };
  }
}
const cashMat = [new T.MeshLambertMaterial({ color: 0x5fa777 }), new T.MeshStandardMaterial({ color: 0xffc83d, metalness: .9, roughness: .25, emissive: 0x6b4700 })];

/* ---------- Aufbau ---------- */
const lights = { ns: [], ew: [] };
const seaMat = new T.MeshStandardMaterial({ color: 0x1c5a70, roughness: .12, metalness: .1, normalMap: waves, normalScale: new T.Vector2(.5, .5) }); waves.repeat.set(110, 110);
(function build() {
  const land = new T.Mesh(new T.PlaneGeometry(W + 40, W + 40), new T.MeshStandardMaterial({ ...asphalt, metalness: 0 })); for (const t of Object.values(asphalt)) t.repeat.set(50, 50);
  land.rotation.x = -Math.PI / 2; land.position.set(W / 2, 0, W / 2); land.receiveShadow = true; scene.add(land);
  const sea = new T.Mesh(new T.PlaneGeometry(3000, 3000), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.set(W / 2, -2.5, W / 2); scene.add(sea);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) buildBlock(PLAN[j][i], i, j);
  // Uferpromenade und Kaimauer
  for (const s of [-1, 1]) {
    const e = s < 0 ? -14 : W + 14, k = s < 0 ? -EDGE - .5 : W + EDGE + .5;
    B.plain.box(e + s * -.5, 0, W / 2, 11, .14, W + 40, 0xaaa59b, { noTop: true }); B.plain.box(W / 2, 0, e + s * -.5, W + 16, .14, 11, 0xaaa59b, { noTop: true }); B.pave.tile(e + s * -.5, W / 2, 11, W + 40, .14, 0xc9c4ba, 4); B.pave.tile(W / 2, e + s * -.5, W + 16, 11, .14, 0xc9c4ba, 4);
    B.plain.box(k, -3, W / 2, 1, 4, W + 36, 0xd2cbbd); B.plain.box(W / 2, -3, k, W + 36, 4, 1, 0xd2cbbd);
  }
  const gl = (x, z, r = 9) => B.glow.flat(x, z, r * 2, r * 2, .2, 0xffffff);
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const X = i * P, Z = j * P;
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const rx = -dz, rz = dx, ni = i - dx, nj = j - dz; if (ni < 0 || nj < 0 || ni > N || nj > N) continue;   // Auto kommt aus Richtung n
      const at = (f, r) => [X - dx * f + rx * r, Z - dz * f + rz * r];
      const q = (f, r, l, w, y, c) => { const p = at(f, r); B.ground.flat(p[0], p[1], dx ? l : w, dx ? w : l, y, c); };
      q(12.6, 4, .5, 7, .02, 0xf5f5f0);                                                        // Haltelinie
      for (let a = 0; a < 7; a++) q(10, -7 + a * 2.33, 2.6, 1, .02, 0xf5f5f0);                 // Zebrastreifen
      if (dx + dz > 0) for (let a = 0; a < 8; a++) q(17 + a * 6.5, 0, 3, .16, .02, 0xf5f5f0);  // Mittelstreifen
      const p = at(9.2, 9.2); B.plain.box(p[0], 0, p[1], .16, 4.2, .16, 0x3c4146); B.plain.box(p[0], 3, p[1], .42, 1.25, .42, 0x22262a);
      const g = dx ? 'ew' : 'ns'; for (let c = 0; c < 3; c++) { const bt = (lights[g][c] ||= new Batch); bt.box(p[0] - dx * .2, 3.88 - c * .38, p[1] - dz * .2, .26, .26, .26, 0xffffff); }
      for (const a of [26, 54]) {
        const l = at(a, 9.3); B.plain.box(l[0], 0, l[1], .16, 6.6, .16, 0x4a5056); const t = at(a, 7.6); B.plain.box((l[0] + t[0]) / 2, 6.5, (l[1] + t[1]) / 2, dx ? .12 : 1.9, .12, dx ? 1.9 : .12, 0x4a5056);
        B.lamp.box(t[0], 6.35, t[1], .5, .16, .5, 0xffffff, { bottom: true }); const u = at(a, 5.5); gl(u[0], u[1]);
      }
      for (const a of [22, 29, 36, 44, 51, 58]) if (rnd() < .27) { const s = at(a, 6.8); spots.push({ x: s[0], z: s[1], h: Math.atan2(dx, dz) }); }
      for (const a of [32, 48]) if (rnd() < .6) {                    // Straßenmöbel
        const s = at(a, 9.6), t = rnd(), bx = (o, y, l, h, w, c) => B.plain.box(s[0] + dx * o, y, s[1] + dz * o, dx ? l : w, h, dx ? w : l, c, { bottom: true });
        if (t < .25) { bx(0, .14, .5, 1, .4, 0xf2c200); bx(0, 1.14, .54, .08, .44, 0xd9ad00); } else if (t < .5) { bx(0, .14, .38, .85, .38, 0x3b4045); bx(0, .99, .44, .06, .44, 0xe8590c); } else if (t < .75) { for (const o of [-.7, .7]) bx(o, .14, .08, .42, .45, 0x2b2f33); bx(0, .56, 1.9, .07, .5, 0x8a5a33); } else for (const o of [-1.2, 0, 1.2]) { bx(o, .14, .12, .85, .12, 0x2f3438); bx(o, .85, .13, .08, .13, 0xf1f3f5); }
      }
      if (rnd() < .5) { const s = at(35, 2.2); B.ground.geo(new T.CircleGeometry(.38, 20).rotateX(-Math.PI / 2), 0x35373a, s[0], .018, s[1]); }
      if (rnd() < .7) { const s = at(40, 10.4); if (onBlock(...s) && s[0] > 0 && s[1] > 0 && s[0] < W && s[1] < W) tree(s[0], s[1], .7); }
    }
  }
  const add = (b, m, cast, recv) => { const o = new T.Mesh(b.build(), m); o.castShadow = cast; o.receiveShadow = recv; scene.add(o); return o; };
  add(B.plain, M.plain, true, true); add(B.alt, M.alt, true, true); add(B.brick, M.brick, true, true); add(B.roof, M.roof, true, true); add(B.pave, M.pave, false, true); add(B.grass, M.grass, false, true); add(B.leaf, M.leaf, true, true); add(B.tow, M.tow, true, true); add(B.shop, M.shop, false, true); add(B.lamp, M.lamp); add(B.ground, M.plain, false, true); add(B.glow, M.glow).renderOrder = 2;
  for (const g in lights) lights[g] = lights[g].map(b => { const m = new T.MeshBasicMaterial({ color: 0x222222 }); scene.add(new T.Mesh(b.build(), m)); return m; });
})();
window.grassMesh = (() => {                                            // Grashalme im Park
  const p = [], n = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .05 + i * .02, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .16 + (i % 3) * .06, c = Math.cos(a + 1.2) * .018, s = Math.sin(a + 1.2) * .018; p.push(x - c, 0, z - s, x + c, 0, z + s, x * 1.8, h, z * 1.8); n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); }
  const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  const c = tufts.length / 2, m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 1, forceSinglePass: true }), c), o = new T.Object3D, k = new T.Color; for (let i = 0; i < c; i++) { o.position.set(tufts[i * 2], .15, tufts[i * 2 + 1]); o.rotation.y = i; o.scale.setScalar(.7 + (i % 7) * .12); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, k.setHSL(.2 + (i % 11) * .006, .42, .3 + (i % 5) * .025)); } m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
})();
const wind = [];
for (let i = 0; i < 6; i++) {
  const g = new T.Group(), b = new Batch; b.geo(new T.CylinderGeometry(.7, 1.6, 60, 10), 0xffffff, 0, 27, 0); g.add(new T.Mesh(b.build(), M.plain));
  const r = new Batch; for (let a = 0; a < 3; a++) { const s = new T.BoxGeometry(1.1, 24, .3); s.translate(0, 12, 0); s.rotateZ(a * Math.PI * 2 / 3); r.geo(s, 0xffffff); } const m = new T.Mesh(r.build(), M.plain); m.position.set(0, 57, 1.6); g.add(m);
  g.position.set(40 + i * 95, 0, -120 - (i % 2) * 50); scene.add(g); wind.push(m);
}

/* ---------- Himmel und Tageszeit ---------- */
const skyU = { top: { value: new T.Color }, bot: { value: new T.Color }, sun: { value: new T.Vector3 }, sc: { value: new T.Color }, night: { value: 0 }, time: { value: 0 } };
const sky = new T.Mesh(new T.SphereGeometry(900, 32, 16), new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 top,bot,sun,sc;uniform float night,time;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(bot,top,pow(y,.55));c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.82);float s=max(dot(v,normalize(sun)),0.);
c+=sc*(pow(s,900.)*4.+pow(s,14.)*.45);if(v.y>.02){vec2 q=v.xz/(v.y+.18)*2.+time*.01;float f=n(q)*.5+n(q*2.1)*.27+n(q*4.3)*.15+n(q*9.)*.08;
float k=smoothstep(.5,.8,f)*smoothstep(.02,.25,v.y)*.75;c=mix(c,mix(vec3(1.),sc,.45)*mix(1.,.12,night),k);
vec2 g=floor(v.xz/(v.y+.4)*170.);c+=vec3(step(.9965,h(g)))*night*(1.-k)*.8;}
gl_FragColor=vec4(c*1.25,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
scene.add(sky);
const hemi = new T.HemisphereLight(0xffffff, 0x777066, 1), sunL = new T.DirectionalLight(0xffffff, 2); scene.add(hemi, sunL, sunL.target);
sunL.castShadow = true; sunL.shadow.mapSize.set(TOUCH ? 1024 : 2048, TOUCH ? 1024 : 2048);
Object.assign(sunL.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 1, far: 260 }); sunL.shadow.bias = -.0006; sunL.shadow.normalBias = .06;
const C = h => new T.Color(h), SKY = { night: [C(0x0b1838), C(0x2a3558), C(0x8ea6e0)], dusk: [C(0x4a5f9e), C(0xffa56b), C(0xffb070)], day: [C(0x3f86cf), C(0xcfe3ee), C(0xfff3dd)] };
let night = 0; const _a = new T.Color, _d = new T.Vector3;
function setTime(h, fx, fz) {
  const e = Math.sin((h - 6) / 12 * Math.PI), a = (h - 6) / 12 * Math.PI;
  const [A, Z, t] = e < .05 ? [SKY.night, SKY.dusk, clamp((e + .22) / .27, 0, 1)] : [SKY.dusk, SKY.day, clamp((e - .05) / .4, 0, 1)];
  const mix = i => _a.copy(A[i]).lerp(Z[i], t);
  skyU.top.value.copy(mix(0)); skyU.bot.value.copy(mix(1)); scene.fog.color.copy(_a); skyU.sc.value.copy(mix(2));
  night = clamp((.18 - e) / .3, 0, 1); skyU.night.value = night;
  _d.set(Math.cos(a) * .85, Math.max(e, -.4), .5).normalize(); skyU.sun.value.copy(_d); if (e < 0) _d.set(-.4, .8, .45).normalize(); else _d.y = Math.max(_d.y, .22);
  sunL.position.set(fx + _d.x * 120, _d.y * 120, fz + _d.z * 120); sunL.target.position.set(fx, 0, fz);
  sunL.color.copy(skyU.sc.value); sunL.intensity = e > 0 ? lerp(1.6, 3.9, clamp(e * 2.2, 0, 1)) : lerp(1.2, .7, clamp(-e * 4, 0, 1));
  hemi.intensity = lerp(.75, .55, night); hemi.color.copy(skyU.top.value).lerp(_a.set(0xfff0dc), .8);
  M.alt.emissiveIntensity = M.brick.emissiveIntensity = night * 1.15; M.tow.emissiveIntensity = night * .85; M.shop.emissiveIntensity = night * .7; M.glow.opacity = night * .5; M.lamp.color.set(0x8d8a80).lerp(_a.set(0xffe9c0), night);
}
// Ampelphase: 0 rot, 1 gelb, 2 grün
let lampT = 0; const phase = { ns: 0, ew: 0 };
function stepLights(dt) {
  lampT = (lampT + dt) % 18; const f = t => t < 6.5 ? 2 : t < 8 ? 1 : 0; phase.ns = f(lampT); phase.ew = f((lampT + 9) % 18);
  for (const g of ['ns', 'ew']) lights[g].forEach((m, i) => m.color.set(i === phase[g] ? [0xff3b30, 0xffc400, 0x2fe36b][i] : 0x1f2224));
}
