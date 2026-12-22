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
    const m = o.uv, n = m && m[2] || 4, r = () => m ? Math.floor(rnd() * 8) / n : 0;
    const uv = len => { if (!m) return undefined; const a = r(), b = r(); return [a, b, a + Math.max(1, Math.round(len / m[0])) / n, b + Math.max(1, Math.round(h / m[1])) / n]; };
    this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], col, uv(w));
    this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], col, uv(d));
    this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], col, uv(w));
    this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], col, uv(d));
    if (!o.noTop) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col);
    if (o.bottom) this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col);
  }
  flat(x, z, w, d, y, col) { this.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], col, this.world ? [(x - w / 2) / 4, -(z + d / 2) / 4, (x + w / 2) / 4, -(z - d / 2) / 4] : undefined); }
  tile(x, z, w, d, y, col, m) { const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2; this.quad([a, y, e], [b, y, e], [b, y, c], [a, y, c], col, [a / m, -e / m, b / m, -c / m]); }
  geo(g, col, x = 0, y = 0, z = 0, us = 0, vs = 0) {
    g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, w = us && g.attributes.uv, k = Batch.col(col);
    for (let i = 0; i < p.count; i++) { this.p.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); this.n.push(n.getX(i), n.getY(i), n.getZ(i)); this.u.push(w ? w.getX(i) * us : 0, w ? w.getY(i) * vs : 0); this.c.push(k.r, k.g, k.b); }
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
/* Fassaden: jede Kachel zeigt 2 x 2 Fensterachsen (7 m breit), gezeichnet in 1024er-Koordinaten.
   Farbe, Höhe (Fugen, Rahmen) und Glanz entstehen zusammen, damit das Licht zur Zeichnung passt. */
const FS = TOUCH ? 768 : 1024;
// Echtes Foto als Untergrund: Farbe und Höhe gekachelt, n Kacheln auf 7 m
const photo = (u, name, n, tint, a = 1) => { const q = 1024 / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { u.c.drawImage(IMG[name], x * q, y * q, q, q); u.h.globalAlpha = a; u.h.drawImage(IMG[name + '_h'], x * q, y * q, q, q); u.h.globalAlpha = 1; } if (tint) { u.c.globalCompositeOperation = 'multiply'; u.c.fillStyle = tint; u.c.fillRect(0, 0, 1024, 1024); u.c.globalCompositeOperation = 'source-over'; } };
function facade(paint, wins, depth) {
  const [cc, c] = newCanvas(FS, FS, '#fff'), [hc, h] = newCanvas(FS, FS, grey(128)), [rc, r] = newCanvas(FS / 2, FS / 2, grey(230)), k = FS / 1024; c.scale(k, k); h.scale(k, k); r.scale(k / 2, k / 2);
  const box = (x, y, w, q, col, hi, ro) => { if (col) { c.fillStyle = col; c.fillRect(x, y, w, q); } if (hi != null) { h.fillStyle = grey(hi); h.fillRect(x, y, w, q); } if (ro != null) { r.fillStyle = grey(ro); r.fillRect(x, y, w, q); } };
  const noise = (n, a, z = 5) => { for (let i = 0; i < n; i++) { const x = Math.random() * 1024, y = Math.random() * 1024, q = 1 + Math.random() * z; c.fillStyle = Math.random() < .5 ? `rgba(0,0,0,${a * Math.random()})` : `rgba(255,255,255,${a * Math.random()})`; c.fillRect(x, y, q, q); h.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},.16)`; h.fillRect(x, y, q, q); } };
  const line = (x0, y0, x1, y1, w, col, hi) => { for (const [g, f] of [[c, col], [h, grey(hi)]]) { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } };
  const glass = (x, y, w, q, cur) => {                              // Scheibe mit Himmelsspiegelung, Tiefe und Gardine
    const g = c.createLinearGradient(x, y, x + w * .6, y + q); g.addColorStop(0, '#86a3b5'); g.addColorStop(.38, '#4b6371'); g.addColorStop(.42, '#2b3a44'); g.addColorStop(1, '#141c22'); box(x, y, w, q, g, 45, 14);
    if (cur) { c.fillStyle = 'rgba(238,232,218,.5)'; c.fillRect(x, y, w * .26, q); c.fillRect(x + w * .8, y, w * .2, q); }
  };
  const sash = (x, y, w, q, fr, cur, bars) => { box(x, y, w, q, fr, 78, 130); const a = 9, m = (w - 3 * a) / 2; for (const X of [x + a, x + 2 * a + m]) { glass(X, y + a, m, q - 2 * a, cur); for (let i = 1; i <= bars; i++) box(X, y + a + (q - 2 * a) * i / (bars + 1) - 3, m, 6, fr, 70, 130); } };
  const grime = (x, y, w, q, a = .2) => { const g = c.createLinearGradient(0, y, 0, y + q); g.addColorStop(0, `rgba(40,32,24,${a})`); g.addColorStop(1, 'rgba(40,32,24,0)'); c.fillStyle = g; c.fillRect(x, y, w, q); };
  const u = { c, h, r, box, noise, line, glass, sash, grime }; paint.wall(u); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) paint.bay(u, i * 512, j * 512, i + j * 2);
  const L = canvasTex(512, 512, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (Math.random() < .4) { const f = pick(['#ffd08a', '#ffe3b0', '#ffbe66', '#ffd9a0', '#d3e4ff']); for (const [x, y, w, q] of wins) { const t = g.createLinearGradient(0, j * 64 + y / 8, 0, j * 64 + (y + q) / 8); t.addColorStop(0, f); t.addColorStop(1, '#8a5a2c'); g.fillStyle = t; g.fillRect(i * 64 + x / 8, j * 64 + y / 8, w / 8, q / 8); } } }, true); L.repeat.set(.25, .25);
  return std({ map: wrapTex(cc, true), normalMap: normalTex(hc, depth * (FS / 1024 + .35)), roughnessMap: wrapTex(rc), emissiveMap: L, emissive: 0xffffff, emissiveIntensity: 0 });
}
const lobbyTex = canvasTex(1024, 256, g => {                       // Eingangshalle hinter Glas
  const lg = (x0, y0, x1, y1, ...q) => { const k = g.createLinearGradient(x0, y0, x1, y1); q.forEach((c, i) => k.addColorStop(i / (q.length - 1), c)); return k; }, b = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  b(0, 0, 1024, 256, lg(0, 0, 0, 256, '#e9d3ac', '#b89b75', '#8a7259')); b(0, 0, 1024, 46, lg(0, 0, 0, 46, '#8b8173', '#d8c7a8')); b(0, 196, 1024, 60, lg(0, 196, 0, 256, '#6d6257', '#a89a88'));
  for (let i = 0; i < 26; i++) b(300 + i * 13, 60, 9, 136, i % 2 ? '#8a5c37' : '#7a4f2f'); b(380, 150, 190, 56, lg(0, 150, 0, 206, '#f4efe6', '#a79c8d')); b(372, 144, 206, 8, '#3a332c');
  for (const x of [60, 720, 860]) { b(x, 56, 84, 142, '#9da3a6'); b(x + 4, 60, 37, 138, lg(x, 0, x + 40, 0, '#c9ced0', '#7e8588')); b(x + 43, 60, 37, 138, lg(x + 43, 0, x + 80, 0, '#7e8588', '#c4c9cb')); }
  for (const x of [230, 660, 990]) b(x, 40, 30, 170, lg(x, 0, x + 30, 0, '#efe6d6', '#a5967f')); for (let i = 0; i < 16; i++) b(18 + i * 64, 18, 34, 6, '#fffaf0');
  b(0, 0, 1024, 256, lg(0, 0, 0, 256, 'rgba(70,100,120,.5)', 'rgba(24,38,48,.42)')); g.fillStyle = 'rgba(215,232,240,.13)'; for (let i = 0; i < 6; i++) { const x = i * 190; g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 90, 0); g.lineTo(x + 150, 0); g.lineTo(x + 60, 256); g.fill(); }
  for (let i = 0; i <= 8; i++) { b(i * 128 - 3, 0, 6, 256, '#30373c'); b(i * 128 + 3, 0, 1, 256, '#8b959b'); } b(0, 0, 1024, 8, '#30373c'); b(0, 60, 1024, 4, '#30373c'); b(0, 246, 1024, 10, '#30373c');
}, true);
const std = o => new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...o }), rv = (a, b) => a + Math.random() * (b - a), two = [[165, 120, 82, 240], [265, 120, 82, 240]];
const masonry = (u, bw, bh, gap, mortar, colour, hi) => { u.box(0, 0, 1024, 1024, mortar, 60, 240); for (let y = 0, j = 0; y < 1024; y += bh, j++) for (let x = -bw; x < 1024; x += bw) { const X = x + (j % 2) * bw / 2, k = colour(); for (const X2 of X + bw > 1024 ? [X, X - 1024] : [X]) u.box(X2 + gap / 2, y + gap / 2, bw - gap, bh - gap, k, hi()); } };
const STYLES = {
  mauer: facade({ wall(u) { photo(u, 'brick', 5); }, bay() { } }, [], 2.6),   // ohne Fenster: Versteck, Werkstatt
  quader: facade({ wall(u) { photo(u, 'stone', 3, '#fff6e6'); }, bay() { } }, [], 2.4),               // Banken
  klinker: facade({                                                 // Ziegel im Verband, helle Fugen
    wall(u) { photo(u, 'brick', 5); for (let i = 0; i < 6; i++) u.grime(rv(0, 900), rv(0, 700), rv(40, 150), rv(80, 260), .12); }, bay(u, x, y, i) { for (let q = 0; q < 12; q++) u.box(x + 142 + q * 19.4, y + 74, 15, 42, ['#8a3d2d', '#a24a35', '#7a3529'][q % 3], 205); u.box(x + 150, y + 116, 212, 252, '#1d1512', 15); u.sash(x + 158, y + 120, 196, 244, '#f3efe6', i % 3, 2); u.box(x + 138, y + 366, 236, 22, '#d9d0c0', 245, 200); u.grime(x + 150, y + 388, 212, 90); } }, two, 2.6),
  sandstein: facade({                                               // große Quader mit tiefen Fugen
    wall(u) { photo(u, 'stone', 3); for (const y of [0, 512]) { u.box(0, y, 1024, 26, '#d8cbb0', 235); u.grime(0, y + 26, 1024, 50, .3); } }, bay(u, x, y, i) { u.box(x + 126, y + 88, 260, 316, '#e6dac0', 225); u.box(x + 108, y + 72, 296, 24, '#efe4cc', 250); u.box(x + 236, y + 60, 40, 60, '#f0e6d0', 255); u.box(x + 152, y + 116, 208, 256, '#1b1712', 15); u.sash(x + 158, y + 120, 196, 248, '#5b4636', i % 2, 1); u.box(x + 112, y + 384, 288, 24, '#ece0c8', 250); u.grime(x + 126, y + 408, 260, 80, .28); } }, two, 2.8),
  putz: facade({                                                    // Kratzputz, Fensterläden; Wandfarbe kommt vom Haus
    wall(u) { photo(u, 'plaster', 3, '', .8); for (let i = 0; i < 12; i++) u.grime(rv(0, 900), rv(0, 700), rv(30, 150), rv(80, 300), .1); for (const y of [496, 1008]) u.box(0, y, 1024, 16, '#ece8dd', 200); }, bay(u, x, y, i) { u.box(x + 142, y + 104, 228, 280, '#fffdf7', 185); u.box(x + 152, y + 116, 208, 256, '#1b1712', 15); u.sash(x + 158, y + 120, 196, 248, '#fbf9f2', (i + 1) % 3, 1); for (const X of [x + 46, x + 374]) { u.box(X, y + 112, 92, 264, '#4d6a58', 205); u.box(X + 9, y + 122, 74, 244, '#40594a', 150); for (let q = 0; q < 15; q++) u.box(X + 10, y + 126 + q * 16, 72, 9, '#5c7b68', 215); } u.box(x + 132, y + 380, 248, 18, '#e4dccd', 245); u.grime(x + 142, y + 398, 228, 100, .15); } }, two, 2.4),
  fachwerk: facade({                                                // helle Felder, dunkle Balken
    wall(u) { photo(u, 'plaster', 3, '#fff0d2', .6); for (const y of [0, 512]) { u.line(20, y + 470, 118, y + 60, 30, '#4a3122', 210); u.line(1004, y + 470, 906, y + 60, 30, '#4a3122', 210); u.line(532, y + 470, 630, y + 60, 30, '#4a3122', 210); u.line(492, y + 470, 394, y + 60, 30, '#4a3122', 210); } },
    bay(u, x, y, i) { const b = '#47301f'; for (const X of [-17, 126, 352, 495]) { u.box(x + X, y, 34, 512, b, 215, 200); for (let q = 0; q < 4; q++) u.box(x + X + 5 + q * 7, y, 2, 512, '#33211a', 180); } for (const Y of [0, 92, 366, 474]) u.box(x, y + Y, 512, Y ? 26 : 38, b, 222, 200); u.sash(x + 163, y + 122, 186, 240, '#f7f2e6', i % 2, 3); u.box(x + 160, y + 392, 192, 44, '#6b4a30', 240); for (let q = 0; q < 16; q++) u.box(x + 163 + q * 12, y + 380 + (q % 3) * 5, 11, 15, ['#c9304c', '#e8596a', '#4b7a35'][q % 3], 250); } }, [[172, 130, 78, 224], [262, 130, 78, 224]], 2.6),
  beton: facade({                                                   // Sichtbeton-Tafeln mit Ankerlöchern, Fensterband
    wall(u) { photo(u, 'beton', 3, '', .6); for (let i = 0; i < 10; i++) u.grime(rv(0, 900), rv(0, 700), rv(20, 120), rv(80, 300), .14); }, bay(u, x, y, i) { u.box(x, y, 512, 7, '#5d5e5c', 30); u.box(x, y, 7, 512, '#5d5e5c', 30); for (const [X, Y] of [[60, 60], [452, 60], [60, 452], [452, 452], [256, 452]]) u.box(x + X - 7, y + Y - 7, 14, 14, '#6b6c69', 20); u.box(x + 20, y + 108, 472, 262, '#23272a', 60); for (const [X, w] of [[28, 292], [330, 154]]) u.glass(x + X, y + 116, w, 246, (i + (X > 99)) % 3 === 0); u.box(x + 14, y + 366, 484, 12, '#8f9290', 235); for (let q = 0; q < 4; q++) u.grime(x + 40 + q * 120, y + 378, 16 + q * 7, 110, .3); } }, [[28, 116, 292, 246], [330, 116, 154, 246]], 2),
  modern: facade({                                                  // weiße Wand, raumhohe Fenster, Holzfelder
    wall(u) { photo(u, 'plaster', 3, '', .4); }, bay(u, x, y, i) { const f = i % 3 ? 0 : 150, wood = 330 - f; for (let q = 0; q < 3; q++) { u.c.drawImage(IMG.wood, x + wood, y + 30 + q * 147, 153, 147); u.h.drawImage(IMG.wood_h, x + wood, y + 30 + q * 147, 153, 147); } u.box(x + 26 + (f ? 180 : 0), y + 60, 280 - (f ? 0 : 0), 400, '#25292c', 70, 110); const X = x + 26 + (f ? 180 : 0); u.glass(X + 10, y + 70, 164, 380, i % 2); u.glass(X + 184, y + 70, 86, 380); u.box(x, y + 490, 512, 22, '#d5d6d3', 225); } }, [[36, 70, 164, 380], [210, 70, 86, 380]], 2),
  raster: facade({                                                  // helles Raster mit tiefen Fenstern, für Hochhäuser
    wall(u) { photo(u, 'beton', 2, '#fff8ea', .4); }, bay(u, x, y, i) { for (const X of [28, 270]) { u.box(x + X, y + 46, 214, 420, '#6d675d', 90); u.box(x + X + 14, y + 60, 200, 406, '#24282b', 40); u.glass(x + X + 20, y + 66, 188, 394, (i + X) % 3 === 0); u.box(x + X + 20, y + 330, 188, 8, '#3b4146', 90); } u.box(x, y, 512, 10, '#a49d90', 90); } }, [[48, 66, 188, 394], [290, 66, 188, 394]], 2.6),
};
const towMap = canvasTex(512, 512, (g, w) => {
  g.fillStyle = '#dfe5ea'; g.fillRect(0, 0, w, w);
  bays((g, x, y, s) => { const k = g.createLinearGradient(x, y, x + s, y + s); k.addColorStop(0, '#8d9ea8'); k.addColorStop(.5, '#43535d'); k.addColorStop(1, '#29353d'); g.fillStyle = k; g.fillRect(x + 5, y + 8, 56, 100); g.fillRect(x + 66, y + 8, 57, 100); g.fillStyle = '#9aa6af'; g.fillRect(x, y + 114, s, 8); })(g, w);
}, true);
const towLit = canvasTex(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); bays((g, x, y, s, l) => { if (l) { g.fillStyle = l; g.fillRect(x + 3, y + 4, 28, 50); if (l < '#f') g.fillRect(x + 33, y + 4, 28, 50); } })(g, w); }, true);
const SHOPS = [['DÖNER HAUS', '#c1121f', '#fff'], ['BÄCKEREI KRUME', '#e9d8a6', '#5b3a1e'], ['APOTHEKE', '#fff', '#c8102e'], ['SPÄTI 24', '#14213d', '#ffd60a'], ['FRISEUR SCHNITT', '#2b2d42', '#fff'], ['BLUMEN LILO', '#386641', '#fff'], ['ELEKTRO WATT', '#0077b6', '#fff'], ['EISCAFÉ ROMA', '#f4acb7', '#6d1a36']];
const shopMap = canvasTex(2048, 1024, g => { g.scale(2, 2); SHOPS.forEach((s, i) => {
  const x = (i % 2) * 512, y = (i >> 1) * 128;
  const b = (a, c, w, h, f) => { g.fillStyle = f; g.fillRect(x + a, y + c, w, h); }, mod = i % 2;
  b(0, 0, 512, 128, mod ? '#3a3d3f' : '#a69780'); if (!mod) for (let r = 0; r < 11; r++) for (let q = 0; q < 17; q++) b(q * 32 - (r % 2) * 16 + 1, 37 + r * 8.6, 30, 7.2, ['#b9a98f', '#ad9c82', '#c2b299', '#a8967a'][(q * 7 + r * 5) % 4]);
  b(6, 4, 500, 32, s[1]); b(6, 34, 500, 3, 'rgba(0,0,0,.35)'); g.fillStyle = s[2]; g.font = '700 25px "Barlow Condensed",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s[0], x + 256, y + 21);
  const C = [['#b5482f', '#d9a441', '#6f8f3c'], ['#c98d4b', '#a8682f', '#e0b878'], ['#ffffff', '#6fb07f', '#7fa9cf'], ['#e23d3d', '#f2c230', '#2d7fc1'], ['#222222', '#b08fb5', '#dddddd'], ['#e2557b', '#f3c13a', '#8a5bc4'], ['#23272b', '#56606a', '#a9b4bd'], ['#f3a9bd', '#fff0c9', '#a5d6b5']][i];
  for (const a of [14, 318]) {
    b(a - 4, 42, 188, 80, '#2a2622'); const k = g.createLinearGradient(0, y + 46, 0, y + 118); k.addColorStop(0, '#fff0cb'); k.addColorStop(.6, '#cdb088'); k.addColorStop(1, '#7c6549'); g.fillStyle = k; g.fillRect(x + a, y + 46, 180, 72);
    for (let r = 0; r < 3; r++) { b(a, 66 + r * 19, 180, 2.5, '#5f4a35'); for (let q = 0; q < 15; q++) { const h = 6 + (q * 5 + r * 7 + i * 3) % 8; if ((q + r * 2 + i) % 6) b(a + 5 + q * 11.6, 66 + r * 19 - h, 8.5, h, C[(q + r + (q >> 2)) % 3]); } }
    g.fillStyle = 'rgba(200,225,240,.2)'; g.beginPath(); g.moveTo(x + a + 20, y + 118); g.lineTo(x + a + 70, y + 46); g.lineTo(x + a + 112, y + 46); g.lineTo(x + a + 62, y + 118); g.fill(); b(a + 88, 46, 4, 72, '#2a2622');
  }
  b(210, 42, 92, 86, '#2a2622'); for (const a of [217, 258]) { const k = g.createLinearGradient(0, y + 48, 0, y + 122); k.addColorStop(0, '#f3dcae'); k.addColorStop(1, '#6d583f'); g.fillStyle = k; g.fillRect(x + a, y + 48, 37, 74); } b(249, 80, 3, 18, '#d8d8d4'); b(261, 80, 3, 18, '#d8d8d4');
}); });
const glowTex = canvasTex(128, 128, g => { const k = g.createRadialGradient(64, 64, 0, 64, 64, 64); k.addColorStop(0, 'rgba(255,214,150,.75)'); k.addColorStop(.5, 'rgba(255,190,110,.22)'); k.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); });
function speckle(S, base, n, spread, size, extra) {                 // Farb-, Höhen- und Glanzbild für Böden
  const [cc, c] = newCanvas(S, S, base), [hc, h] = newCanvas(S, S, grey(128)), [rc, r] = newCanvas(S, S, grey(225));
  for (let i = 0; i < n; i++) { const x = Math.random() * S, y = Math.random() * S, v = Math.random(), q = 1 + Math.random() * size; c.fillStyle = v < .5 ? `rgba(0,0,0,${spread * Math.random()})` : `rgba(255,255,255,${spread * .8 * Math.random()})`; c.fillRect(x, y, q, q); h.fillStyle = grey(70 + Math.random() * 120 | 0); h.fillRect(x, y, q, q); }
  extra?.(c, h, r, S); return { map: wrapTex(cc, true), normalMap: normalTex(hc, 1.3), roughnessMap: wrapTex(rc) };
}
const pht = (n, srgb) => { const t = wrapTex(IMG[n], srgb); return t; }, asphalt = { map: pht('asphalt', true), normalMap: pht('asphalt_n') };
const paving = speckle(1024, '#d6d2ca', 9000, .1, 3, (c, h, r, S) => { const n = 8, q = S / n; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { c.drawImage(IMG.beton, x * S / 2, y * S / 2, S / 2, S / 2); h.globalAlpha = .35; h.drawImage(IMG.beton_h, x * S / 2, y * S / 2, S / 2, S / 2); h.globalAlpha = 1; } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = Math.random(); c.fillStyle = v < .5 ? `rgba(60,50,40,${v * .22})` : `rgba(255,255,255,${(v - .5) * .3})`; c.fillRect(x * q, y * q, q, q); } c.strokeStyle = 'rgba(60,55,48,.75)'; h.strokeStyle = grey(20); c.lineWidth = h.lineWidth = 4; for (let i = 0; i <= n; i++) for (const g of [c, h]) { g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q, S); g.moveTo(0, i * q); g.lineTo(S, i * q); g.stroke(); } });
const lawn = { map: pht('grass', true) };
const tiles = { map: pht('roof', true), normalMap: pht('roof_n') };
const leafTex = pht('leaf', true), tuftTex = pht('tuft', true);
const waves = (() => { const S = 256, [hc, h] = newCanvas(S, S, '#000'), o = h.createImageData(S, S), w = [[1, 3], [3, 1], [-2, 4], [5, -3], [4, 6], [-7, 5], [9, 4], [-6, -11], [13, 7]].map(q => [...q, Math.random() * 7]); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0; for (const [a, b, p] of w) v += Math.sin((a * x + b * y) / S * Math.PI * 2 + p) / Math.hypot(a, b) * 3; const i = (y * S + x) * 4; o.data[i] = 128 + v * 26; o.data[i + 3] = 255; } h.putImageData(o, 0, 0); return normalTex(hc, 5); })();
const signTex = (txt, bg, fg, w = 512, h = 96, size = 66) => canvasTex(w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `800 ${size}px "Barlow Condensed",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 4, w - 24); });

// Bricht sichtbare Kachel-Muster: zweite, gedrehte Lage und große, weiche Flecken nach Weltposition
const macro = (m, amt = .3, mark = '') => { m.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xz;');
  q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vWp;float hq(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float nq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <map_fragment>', `#include <map_fragment>
{vec2 u2=mat2(.8,.6,-.6,.8)*vMapUv*.43;vec3 t2=texture2D(map,u2).rgb;float b=nq(vWp*.21);diffuseColor.rgb=mix(diffuseColor.rgb,t2*diffuse*vCol2,smoothstep(.35,.65,b)*.7);diffuseColor.rgb*=1.-${amt.toFixed(2)}*.5+${amt.toFixed(2)}*(nq(vWp*.07)*.6+nq(vWp*.35)*.4);${mark}}`.replace('*vCol2', '')); }; return m; };
const M = {
  ground: macro(new T.MeshStandardMaterial({ ...asphalt, vertexColors: true, roughness: .93 }), .24, 'float wl=smoothstep(.45,.62,min(vColor.r,vColor.b));float wt=texture2D(map,vMapUv*1.7).g;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74)*mix(.45,1.,smoothstep(.09,.17,wt+nq(vWp*1.3)*.05)),wl);'), bark: std({ map: pht('bark', true), normalMap: pht('bark_n') }),
  plain: std({ roughness: .78 }), ...STYLES, roof: std({ ...tiles, roughness: .82 }), pave: std(paving), grass: macro(std(lawn), .5), leaf: std({ map: leafTex, alphaTest: .35, roughness: .7, emissive: 0xffffff, emissiveMap: leafTex, emissiveIntensity: .05 }),
  tow: std({ map: towMap, emissiveMap: towLit, emissive: 0xffffff, emissiveIntensity: 0, roughness: .14, metalness: .35 }),
  lobby: new T.MeshStandardMaterial({ map: lobbyTex, emissiveMap: lobbyTex, emissive: 0xffffff, emissiveIntensity: 0, roughness: .12, metalness: .2 }),
  shop: new T.MeshStandardMaterial({ map: shopMap, emissiveMap: shopMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: .35 }),
  lamp: new T.MeshBasicMaterial({ color: 0xffe2b0 }),
  glow: new T.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, fog: false }),
};
const B = { ...Object.fromEntries(Object.keys(STYLES).map(k => [k, new Batch])), lobby: new Batch, roof: new Batch, pave: new Batch, grass: new Batch, leaf: new Batch, plain: new Batch, tow: new Batch, shop: new Batch, lamp: new Batch, glow: new Batch, ground: new Batch, bark: new Batch };

B.ground.world = true;                                                 // Bodenflächen bekommen die Textur nach Weltposition
/* ---------- Bausteine ---------- */
const WALLS = [0xf2d6a2, 0xe8b796, 0xd9dcc6, 0xf3ead7, 0xc9d6dc, 0xe6a57e, 0xe9c46a, 0xcfb8a5, 0xb5c7b0], ROOFS = [0xa8452f, 0x8f3b2b, 0x6b4038, 0xb5533a, 0x4d4a50];
const OLD = ['klinker', 'putz', 'sandstein', 'fachwerk', 'putz', 'klinker'], NEW = ['modern', 'beton', 'modern', 'klinker'], UV2 = [3.5, 3.3, 2]; let lastStyle = '';
const tint = { klinker: [0xffffff, 0xf3dccb, 0xd9c4bd, 0xfff0d8], sandstein: [0xffffff, 0xf4e2cc, 0xe3dccf], fachwerk: [0xffffff, 0xfff2d9], beton: [0xffffff, 0xe2e4e6, 0xf2ece0], modern: [0xffffff, 0xf2ede4, 0xdfe4e6], raster: [0xffffff, 0xe9e2d6] };
function house(x0, z0, x1, z1, h, alongX, street) {
  const flat = rnd() < .42; let st; do st = pick(flat ? NEW : OLD, rnd); while (st === lastStyle && st !== 'putz'); lastStyle = st; if (st === 'fachwerk') h = 9.9; if (flat && rnd() < .5) h += 3.3;
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, old = !flat;
  B[st].box(x, 0, z, w, h, d, pick(tint[st] || WALLS, rnd), { uv: UV2, noTop: true });
  if (flat) {
    const dark = st === 'modern' ? 0x33383c : 0xbfc1be; B.plain.box(x, h, z, w + .3, .9, d + .3, dark); B.plain.box(x, h + .9, z, w - .5, .04, d - .5, 0x6f7374);
    if (rnd() < .55) { const pw = w * .62, pd = d * .6, px = x + (rnd() - .5) * 2, pz = z; B.modern.box(px, h + .9, pz, pw, 3.3, pd, 0xffffff, { uv: UV2, noTop: true }); B.plain.box(px, h + 4.2, pz, pw + 1.3, .28, pd + 1.3, 0x33383c, { bottom: true }); }   // Penthouse
    else for (let i = 0; i < 3; i++) { const X = x - w * .3 + i * w * .28, y = h + .95; B.plain.quad([X, y, z + 1.6], [X + 2.6, y, z + 1.6], [X + 2.6, y + 1.1, z - .4], [X, y + 1.1, z - .4], 0x16294a); B.plain.quad([X + 2.6, y, z + 1.55], [X, y, z + 1.55], [X, y + 1.05, z - .45], [X + 2.6, y + 1.05, z - .45], 0x9aa0a5); }              // Solaranlage
    for (let i = 0; i < 2; i++) B.plain.box(x + (rnd() - .5) * w * .7, h + .9, z + (rnd() - .5) * d * .7, .9, .8, .9, 0x9ea4a8);
  } else {
    const rc = pick(ROOFS, rnd), rh = st === 'fachwerk' ? 6 : 4.4, o = .55, a = x0 - o, b = x1 + o, c = z0 - o, e = z1 + o, y = h + .1, t = y + rh, ruv = [0, 0, (alongX ? w : d) / 2.5, 3], rq = pick([0xffffff, 0xe0c0b0, 0xb89a92, 0x8c8684, 0xffe0c8], rnd), gab = (p, q, r2) => B[st].quad(p, q, r2, r2, 0xffffff, [0, 0, 2, .7]);
    B.plain.box(x, h - .3, z, w + .55, .4, d + .55, st === 'fachwerk' ? 0x47301f : 0xe9e1d2);
    if (alongX) {
      B.roof.quad([a, y, e], [b, y, e], [b, t, z], [a, t, z], rq, ruv); B.roof.quad([b, y, c], [a, y, c], [a, t, z], [b, t, z], rq, ruv);
      gab([x1, y, e], [x1, y, c], [x1, t, z]); gab([x0, y, c], [x0, y, e], [x0, t, z]);
      for (const k of [-1, 1]) for (const u of w > 12 ? [-.27, .27] : [0]) {                 // Dachgauben
        const X = x + u * w, zf = z + k * (d / 2 - 1.1), yb = y + rh * .3; B.plain.box(X, yb - .6, zf - k * .9, 1.9, 1.95, 1.9, 0xefe7d8); B.plain.box(X, yb + 1.35, zf - k * .9, 2.3, .16, 2.3, rc);
        const q = zf + k * .06, m = .7; B.plain.quad([X - m * k, yb - .15, q], [X + m * k, yb - .15, q], [X + m * k, yb + 1.05, q], [X - m * k, yb + 1.05, q], 0x2f424e); B.plain.box(X, yb - .15, q, .08, 1.2, .06, 0xf7f3ea);
      }
    } else {
      B.roof.quad([b, y, e], [b, y, c], [x, t, c], [x, t, e], rq, ruv); B.roof.quad([a, y, c], [a, y, e], [x, t, e], [x, t, c], rq, ruv);
      gab([a, y, z1], [b, y, z1], [x, t, z1]); gab([b, y, z0], [a, y, z0], [x, t, z0]);
    }
    B.plain.box(x + (rnd() - .5) * w * .5, h + 2, z + (rnd() - .5) * d * .3, .9, 4, .9, 0x7d4a3a);
    for (const X of [x0 + .12, x1 - .12]) for (const Z of [z0 - .08, z1 + .08]) B.plain.box(X, .1, Z, .12, h, .12, 0x7b8084);   // Fallrohre
  }
  for (const s of street) { shop(s, x0, z0, x1, z1, flat); if (st !== 'fachwerk' && rnd() < (flat ? .75 : .35)) balconies(s, x0, z0, x1, z1, h, flat); }
  solid(x0, z0, x1, z1, h + 3);
}
const dirOf = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] };
function balconies(s, x0, z0, x1, z1, h, mod) {
  const [nx, nz] = dirOf[s], cx = nx > 0 ? x1 : nx < 0 ? x0 : (x0 + x1) / 2, cz = nz > 0 ? z1 : nz < 0 ? z0 : (z0 + z1) / 2, W2 = mod ? (nx ? z1 - z0 : x1 - x0) * .36 : 1.7, ir = 0x23272b;
  const b = (u, o, y, wu, hh, wo, c) => B.plain.box(cx + nx * o + nz * u, y, cz + nz * o + nx * u, nx ? wo : wu, hh, nx ? wu : wo, c, { bottom: true });
  for (let y = 3.75; y < h - 2.5; y += 3.3) { b(0, .6, y - .16, W2 * 2, .16, 1.2, 0xd9d2c4); b(0, 1.15, y + .95, W2 * 2, .06, .06, ir); for (const d of [-1, 1]) b(d * (W2 - .03), .6, y + .95, .06, .06, 1.15, ir); if (mod) { b(0, 1.14, y, W2 * 2, .9, .03, 0x9fb6bd); for (const d of [-1, 1]) b(d * W2, .6, y, .03, .9, 1.1, 0x9fb6bd); continue; } for (let u = -W2 + .04; u <= W2; u += .24) b(u, 1.15, y, .03, .95, .03, ir); if (rnd() < .6) for (let u = -1.2; u < 1.3; u += .6) { b(u, 1.3, y + .62, .5, .2, .2, 0x8c4a32); b(u, 1.3, y + .82, .46, .16, .24, pick([0xd6336c, 0xe8590c, 0x5c940d, 0xf1f3f5], rnd)); } }
}
function shop(s, x0, z0, x1, z1, mod) {
  let i = Math.floor(rnd() * 8); const old = shop.old ||= []; while (old.includes(i)) i = (i + 1) % 8; old.push(i); if (old.length > 5) old.shift(); const u = (i % 2) * .5, v = 1 - (i >> 1) * .25 - .25, uv = [u, v, u + .5, v + .25], h = 3.7, y = .14, q = .12, c = 0xffffff;
  const E = { s: [[x0, z1 + q], [x1, z1 + q]], n: [[x1, z0 - q], [x0, z0 - q]], e: [[x1 + q, z1], [x1 + q, z0]], w: [[x0 - q, z0], [x0 - q, z1]] }[s];
  B.shop.quad([E[0][0], y, E[0][1]], [E[1][0], y, E[1][1]], [E[1][0], h, E[1][1]], [E[0][0], h, E[0][1]], c, uv);
  const mx = (E[0][0] + E[1][0]) / 2, mz = (E[0][1] + E[1][1]) / 2, ns = s === 's' || s === 'n';
  B.plain.box(mx, h, mz, ns ? x1 - x0 : .7, .16, ns ? .7 : z1 - z0, mod ? 0x33383c : 0xe2dacb);
  if (!mod && rnd() < .5) {                                                // Markise
    const [nx, nz] = dirOf[s], L = ns ? x1 - x0 : z1 - z0, n = 10, c1 = pick([0xb3261e, 0x1f5f4a, 0x1d4e89, 0xc77d0a], rnd), w = L * .36, sg = nz - nx;
    for (const m of [-1, 1]) for (let i = 0; i < n; i++) { const p = (u, o, y) => [mx + nx * o + (nx ? 0 : u * sg), y, mz + nz * o + (nx ? u * sg : 0)], a = m * L * .27 - w / 2 + i / n * w, b = a + w / n, k = i % 2 ? 0xf4f1ea : c1; B.plain.quad(p(a, 1.35, 2.45), p(b, 1.35, 2.45), p(b, .05, 2.95), p(a, .05, 2.95), k); B.plain.quad(p(b, 1.35, 2.44), p(a, 1.35, 2.44), p(a, .05, 2.94), p(b, .05, 2.94), k); B.plain.quad(p(a, 1.35, 2.25), p(b, 1.35, 2.25), p(b, 1.35, 2.46), p(a, 1.35, 2.46), k); }
  }
}
function tree(x, z, s = 1) {
  const L = B.leaf, k = Batch.col(pick([0xffffff, 0xe4f0c4, 0xcfe0b4, 0xfff2c4, 0xd8e6c8], rnd)), cy = 4.3 * s, V = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], U = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, R1 = () => rnd() * 2 - 1;
  B.bark.geo(new T.CylinderGeometry(.11 * s, .2 * s, 3.3 * s, 10, 1, true), 0xffffff, x, 1.75 * s, z, 1, 3); B.bark.geo(new T.CylinderGeometry(.2 * s, .32 * s, .4 * s, 10, 1, true), 0xffffff, x, .2 * s, z, 1, .4);
  const blobs = [[0, 1.1 * s, 0, 1.15 * s]]; for (let i = 0; i < 6; i++) { const a = i * 1.05 + rnd() * .6, r = (1 + rnd() * .45) * s; blobs.push([Math.cos(a) * r, (rnd() * 1.3 - .75) * s, Math.sin(a) * r, (.85 + rnd() * .4) * s]); }
  for (const b of blobs) { const d = [b[0], b[1] + 1.7 * s, b[2]], l = Math.hypot(...d), g = new T.CylinderGeometry(.025 * s, .085 * s, l, 6, 1, true); g.translate(0, l / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...U(d)))); B.bark.geo(g, 0xe8e0d8, x, 2.6 * s, z, .5, l); }
  const N = TOUCH ? 56 : 84;
  for (let i = 0; i < N; i++) {                                         // jeder Zweig wächst vom Ast nach außen
    const b = blobs[i % blobs.length], dir = U([R1(), R1() * .8 + .25, R1()]), up = U([dir[0] + R1() * .4, dir[1] + R1() * .35, dir[2] + R1() * .4]), q = (.62 + rnd() * .3) * s, sd = U(X(up, [R1(), R1() + .3, R1()])), o = [b[0] + dir[0] * b[3] * .35, b[1] + dir[1] * b[3] * .35, b[2] + dir[2] * b[3] * .35];
    const P4 = [[-1, 0], [1, 0], [1, 2], [-1, 2]].map(([a, c]) => o.map((v, j) => v + sd[j] * a * q + up[j] * c * q)), mid = P4[2].map((v, j) => (v + P4[0][j]) / 2), dep = clamp(Math.hypot(...mid) / (2.1 * s), 0, 1), sh = (.58 + .42 * dep) * (.8 + .2 * clamp(mid[1] / s + .5, 0, 1));
    for (const t of [[0, 1, 2, 0, 2, 3], [0, 2, 1, 0, 3, 2]]) for (const j of t) { const p = P4[j], n = U([p[0], p[1] + .9 * s, p[2]]); L.p.push(x + p[0], cy + p[1], z + p[2]); L.n.push(...n); L.u.push(j === 1 || j === 2 ? 1 : 0, j > 1 ? 1 : 0); L.c.push(k.r * sh, k.g * sh, k.b * sh); }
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
  if (k === 's') for (let a = 0; a < (TOUCH ? 4500 : 11000); a++) { const u = 13 + rnd() * 54, v = 13 + rnd() * 54; if (Math.abs(u - 40) > 2.3 && Math.abs(v - 40) > 2.3 && Math.hypot(u - 40, v - 40) > 6.8) tufts.push(x + u, z + v); }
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
      const ty = pick(['tow', 'raster', 'tow', 'beton'], rnd); if (ty === 'tow') B.tow.box(X, 4, Z, w, h, w, col, { uv: [3.5, 3.3] }); else B[ty].box(X, 4, Z, w, h, w, pick(tint[ty], rnd), { uv: UV2 }); { const l = w / 2 - .7, q = (a, b) => B.lobby.quad(a, b, [b[0], 4, b[2]], [a[0], 4, a[2]], 0xffffff, [0, 0, 1.5, 1]); q([X - l, 0, Z + l], [X + l, 0, Z + l]); q([X + l, 0, Z + l], [X + l, 0, Z - l]); q([X + l, 0, Z - l], [X - l, 0, Z - l]); q([X - l, 0, Z - l], [X - l, 0, Z + l]); } B.plain.box(X, 3.8, Z, w + .8, .5, w + .8, 0xe9ecee);
      for (const c of [-1, 1]) for (const d of [-1, 1]) B.plain.box(X + c * (w / 2 - .5), 0, Z + d * (w / 2 - .5), .7, 4, .7, 0xd7dadd);
      B.plain.box(X, h + 4, Z, w + .4, .8, w + .4, 0xcfd4d8); B.plain.box(X + 3, h + 4.8, Z - 2, 6, 2.6, 5, 0x8e969c);
      if (rnd() < .5) B.plain.box(X - 5, h + 4.8, Z + 4, .3, 9, .3, 0xb23a3a);
      solid(X - w / 2, Z - w / 2, X + w / 2, Z + w / 2, h);
    }
    tree(x + 40, z + 14, .8); tree(x + 40, z + 66, .8); tree(x + 40, z + 40, 1.1);
  } else if (k === 's') {
    B.ground.flat(x + 40, z + 40, 56, 4, .17, 0xb8a67e); B.ground.flat(x + 40, z + 40, 4, 56, .17, 0xb8a67e);
    B.plain.geo(new T.CylinderGeometry(6, 6.3, .7, 28), 0x9b9486, x + 40, .4, z + 40); B.plain.geo(new T.CylinderGeometry(5.4, 5.4, .1, 28), 0x24596e, x + 40, .76, z + 40);
    B.plain.geo(new T.CylinderGeometry(.5, 1, 2.6, 10), 0x9b9486, x + 40, 1.6, z + 40); B.plain.geo(new T.SphereGeometry(.9, 12, 8), 0x9b9486, x + 40, 3.2, z + 40);
    solid(x + 34.6, z + 34.6, x + 45.4, z + 45.4, 1);
    for (let a = 0; a < 20; a++) { const X = 15 + rnd() * 50, Z = 15 + rnd() * 50; if (Math.abs(X - 40) > 4 && Math.abs(Z - 40) > 4 && Math.hypot(X - 40, Z - 40) > 10) tree(x + X, z + Z, .8 + rnd() * .7); }
    for (const a of [-1, 1]) { B.plain.box(x + 40 + a * 12, .5, z + 43.2, 2.2, .12, .6, 0x8a5a33); B.plain.box(x + 40 + a * 12, .7, z + 43.5, 2.2, .5, .1, 0x8a5a33); }
  } else if (k === 'p') {
    B.quader.box(x + 40, 0, z + 20, 50, 5.5, 15, 0xffffff, { uv: UV2 }); B.plain.box(x + 40, 4.4, z + 27.7, 50, 1.6, .5, 0xd62828); B.plain.box(x + 40, 0, z + 27.6, 30.6, 3.7, .3, 0x30373c); B.lobby.quad([x + 25, 0, z + 27.8], [x + 55, 0, z + 27.8], [x + 55, 3.5, z + 27.8], [x + 25, 3.5, z + 27.8], 0xffffff, [0, 0, 2, 1]);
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
    const w = (X, Z, ww, d, h = H, c = wall) => { c === wall ? B.quader.box(X, 0, Z, ww, h, d, 0xffffff, { uv: UV2 }) : B.plain.box(X, 0, Z, ww, h, d, c); return solid(X - ww / 2, Z - d / 2, X + ww / 2, Z + d / 2, h); };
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
    if (key === 'home' || key === 'scrap') B.mauer.box(cx, 0, z + 24, 44, 8, 24, key === 'home' ? 0xffffff : 0xd8cbb8, { uv: UV2, noTop: true }); else if (key === 'paint') B.quader.box(cx, 0, z + 24, 44, 8, 24, wc, { uv: UV2, noTop: true }); else B.plain.box(cx, 0, z + 24, 44, 8, 24, wc); B.plain.box(cx, 8, z + 24, 45, .5, 25, 0x3a3d42); solid(cx - 22, z + 12, cx + 22, z + 36, 8);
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
  const land = new T.Mesh(new T.PlaneGeometry(W + 40, W + 40), macro(new T.MeshStandardMaterial({ ...asphalt, color: 0x9d9b98, roughness: .93, envMapIntensity: .9 }), .34)); { const u = land.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (W + 40) / 4, u.getY(i) * (W + 40) / 4); }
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
      for (let a = 0; a < 7; a++) q(10, -7 + a * 2.33, 2.6, 1, .02, 0xc4c3bd);                 // Zebrastreifen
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
  add(B.plain, M.plain, true, true); for (const k in STYLES) add(B[k], M[k], true, true); add(B.lobby, M.lobby, false, true); add(B.roof, M.roof, true, true); add(B.pave, M.pave, false, true); add(B.grass, M.grass, false, true); add(B.leaf, M.leaf, true, true); add(B.tow, M.tow, true, true); add(B.shop, M.shop, false, true); add(B.lamp, M.lamp); add(B.ground, M.ground, false, true); add(B.bark, M.bark, true, true); add(B.glow, M.glow).renderOrder = 2;
  for (const g in lights) lights[g] = lights[g].map(b => { const m = new T.MeshBasicMaterial({ color: 0x222222 }); scene.add(new T.Mesh(b.build(), m)); return m; });
})();
window.grassMesh = (() => {                                            // Grashalme im Park
  const p = [], n = [], u = []; for (let i = 0; i < 2; i++) { const a = i * 1.5, x = Math.cos(a) * .34, z = Math.sin(a) * .34, P = [[-x, -.02, -z], [x, -.02, z], [x, .26, z], [-x, .26, -z]], Q = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const j of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) { p.push(...P[j]); n.push(0, 1, 0); u.push(...Q[j]); } }
  const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  const c = tufts.length / 2, m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ map: tuftTex, alphaTest: .4, roughness: 1 }), c), o = new T.Object3D, k = new T.Color; for (let i = 0; i < c; i++) { o.position.set(tufts[i * 2], .15, tufts[i * 2 + 1]); o.rotation.y = i; o.scale.setScalar(.45 + (i % 7) * .08); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, k.setHSL(.22 + (i % 11) * .008, .3, .34 + (i % 5) * .04)); } m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
})();
const wind = [];
for (let i = 0; i < 6; i++) {
  const g = new T.Group(), b = new Batch; b.geo(new T.CylinderGeometry(.7, 1.6, 60, 10), 0xffffff, 0, 27, 0); g.add(new T.Mesh(b.build(), M.plain));
  const r = new Batch; for (let a = 0; a < 3; a++) { const s = new T.BoxGeometry(1.1, 24, .3); s.translate(0, 12, 0); s.rotateZ(a * Math.PI * 2 / 3); r.geo(s, 0xffffff); } const m = new T.Mesh(r.build(), M.plain); m.position.set(0, 57, 1.6); g.add(m);
  g.position.set(40 + i * 95, 0, -120 - (i % 2) * 50); scene.add(g); wind.push(m);
}

/* ---------- Himmel und Tageszeit ---------- */
const skyU = { top: { value: new T.Color }, bot: { value: new T.Color }, sun: { value: new T.Vector3 }, sc: { value: new T.Color }, night: { value: 0 }, time: { value: 0 }, dayT: { value: null }, duskT: { value: null }, wd: { value: 1 }, wp: { value: 1 } };
for (const [k, n] of [['dayT', 'sky_day'], ['duskT', 'sky_dusk']]) { const t = new T.Texture(IMG[n]); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; skyU[k].value = t; }
const sky = new T.Mesh(new T.SphereGeometry(900, 32, 16), new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 top,bot,sun,sc;uniform float night,time,wd,wp;uniform sampler2D dayT,duskT;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(bot,top,pow(y,.55));float s=max(dot(v,normalize(sun)),0.);
c+=sc*(pow(s,900.)*4.+pow(s,14.)*.45);if(v.y>.02){vec2 q=v.xz/(v.y+.18)*2.+time*.01;float f=n(q)*.5+n(q*2.1)*.27+n(q*4.3)*.15+n(q*9.)*.08;
float k=smoothstep(.5,.8,f)*smoothstep(.02,.25,v.y)*.75;c=mix(c,mix(vec3(1.),sc,.45)*mix(1.,.12,night),k);
vec2 g=floor(v.xz/(v.y+.4)*170.);c+=vec3(step(.9965,h(g)))*night*(1.-k)*.8;}
if(wp>.001){float az=(atan(v.z,v.x)-atan(sun.z,sun.x))/6.2831853,el=clamp(asin(clamp(v.y,0.,1.))/1.5707963,.004,.996);
vec3 a=pow(texture2D(dayT,vec2(az+.5977,el)).rgb,vec3(1.12))*1.75,b2=texture2D(duskT,vec2(az+.5669,el)).rgb*1.35;vec3 ph=mix(b2,a,wd);
ph=mix(ph,bot*mix(.8,1.,wd),exp(-y*16.)*.55);ph+=sc*pow(s,1400.)*3.*(1.-wd*.5);c=mix(c,ph,wp);}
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
  skyU.wp.value = e < .05 ? clamp((e + .16) / .21, 0, 1) : 1; skyU.wd.value = e < .05 ? 0 : t; night = clamp((.18 - e) / .3, 0, 1); skyU.night.value = night;
  _d.set(Math.cos(a) * .85, Math.max(e, -.4), .5).normalize(); skyU.sun.value.copy(_d); if (e < 0) _d.set(-.4, .8, .45).normalize(); else _d.y = Math.max(_d.y, .22);
  sunL.position.set(fx + _d.x * 120, _d.y * 120, fz + _d.z * 120); sunL.target.position.set(fx, 0, fz);
  sunL.color.copy(skyU.sc.value); sunL.intensity = e > 0 ? lerp(2, 5.2, clamp(e * 2.2, 0, 1)) : lerp(1.2, .7, clamp(-e * 4, 0, 1));
  hemi.intensity = lerp(.5, .85, night); hemi.color.copy(skyU.top.value).lerp(_a.set(0xfff0dc), .8);
  for (const k in STYLES) M[k].emissiveIntensity = night * 1.25; M.leaf.emissiveIntensity = .07 * (1 - night); M.lobby.emissiveIntensity = .22 + night * .75; M.tow.emissiveIntensity = night * .85; M.shop.emissiveIntensity = night * .7; M.glow.opacity = night * .5; M.lamp.color.set(0x8d8a80).lerp(_a.set(0xffe9c0), night);
}
// Ampelphase: 0 rot, 1 gelb, 2 grün
let lampT = 0; const phase = { ns: 0, ew: 0 };
function stepLights(dt) {
  lampT = (lampT + dt) % 18; const f = t => t < 6.5 ? 2 : t < 8 ? 1 : 0; phase.ns = f(lampT); phase.ew = f((lampT + 9) % 18);
  for (const g of ['ns', 'ew']) lights[g].forEach((m, i) => m.color.set(i === phase[g] ? [0xff3b30, 0xffc400, 0x2fe36b][i] : 0x1f2224));
}
