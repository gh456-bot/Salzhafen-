// Controller: Xbox, PlayStation, Switch und andere über die Gamepad-Schnittstelle des Browsers
const ACTS = [['gas', 'Gas', 7], ['brk', 'Bremse, rückwärts', 6], ['KeyF', 'Ein- und aussteigen', 3], ['KeyE', 'Aktion', 2], ['Space', 'Springen, Handbremse', 0], ['ShiftLeft', 'Rennen, Nitro', 5], ['KeyH', 'Hupe', 4], ['KeyR', 'Radio', 12], ['KeyP', 'Pause', 9]];
const IOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || /mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1, VIB = IOS ? 'vibI' : 'vib';
const Pad = {
  gp: null, used: false, blocked: false, x: 0, y: 0, rx: 0, ry: 0, gas: 0, brk: 0, prev: [], held: [], down: [], listen: null,
  btn(a) { return Store.set.map[a] ?? ACTS.find(x => x[0] === a)[2]; },
  assign(a, b) { const o = ACTS.find(x => x[0] !== a && this.btn(x[0]) === b), old = this.btn(a); Store.set.map[a] = b; if (o) Store.set.map[o[0]] = old; Store.settings(); },   // doppelt belegt: tauschen
  kind() { const i = this.gp?.id || ''; return /054c|dualsense|dualshock|playstation|^wireless controller/i.test(i) ? 1 : /057e|nintendo|joy-con|switch/i.test(i) ? 2 : 0; },
  name(b) {
    const k = this.kind(), T = [['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Ansicht', 'Menü'], ['Kreuz', 'Kreis', 'Quadrat', 'Dreieck', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options'], ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', 'Minus', 'Plus']][k];
    return T[b] || { 10: 'Linker Stick', 11: 'Rechter Stick', 12: 'Kreuz hoch', 13: 'Kreuz runter', 14: 'Kreuz links', 15: 'Kreuz rechts', 16: 'Home' }[b] || 'Knopf ' + (b + 1);
  },
  seen: {}, retry: 0, frozen: false, sig: '', sigT: 0, frozenT: 0,
  // Safari hört manchmal auf, neue Werte zu liefern, und meldet die letzte Stickstellung endlos weiter.
  // Ein echter, halb gedrückter Stick zittert immer etwas: völlig starre Werte heißen „hängt“.
  stuck(g, now) {
    const s = g.index + '|' + [...g.axes].join() + '|' + g.buttons.map(b => b.value + (b.pressed ? 'p' : '')).join(); if (s !== this.sig) { this.sig = s; this.sigT = now; }
    const D = Store.set.dead / 100, v = [...g.axes].slice(0, 4).map(Math.abs).filter(a => a > D).concat(g.buttons.map(b => Math.max(b.value, b.pressed ? 1 : 0)).filter(a => a > .06)), part = v.some(a => a < .97), lim = !v.length ? Infinity : part ? (IOS ? 2000 : 5000) : IOS ? 8000 : Infinity;
    const f = now - this.sigT > lim; if (f && !this.frozen) this.frozenT = now; return this.frozen = f;
  },
  // PlayStation-Controller ohne Standard-Belegung in die übliche Reihenfolge bringen
  normal(g) {
    if (g.mapping === 'standard') return g; const A = g.axes, B = [...g.buttons], O = { pressed: false, value: 0 }, b = i => B[i] || O, tr = (i, k) => { const v = A[i], u = b(k); if (v === undefined || v === 0) return u; const p = Math.max(u.value, (v + 1) / 2); return { pressed: p > .5, value: p }; };
    if (!/054c|dualsense|dualshock|playstation|wireless controller/i.test(g.id) || A.length < 6) return { index: g.index, id: g.id, raw: true, axes: [...A].slice(0, 4), buttons: B, vibrationActuator: g.vibrationActuator };
    const hx = A.length > 7 ? A[A.length - 2] : 0, hy = A.length > 7 ? A[A.length - 1] : 0, hat = A.length > 9 ? A[9] : 9, d = (v, i) => ({ pressed: v || b(i).pressed, value: v || b(i).pressed ? 1 : 0 }), n = hat <= 1 ? Math.round((hat + 1) * 3.5) : -1, lin = /android|linux/i.test(navigator.userAgent);
    const main = lin ? [b(0), b(1), b(3), b(2), b(4), b(5), tr(2, 6), tr(5, 7)] : [b(1), b(2), b(0), b(3), b(4), b(5), tr(3, 6), tr(4, 7)], dir = lin ? [hy < -.5, hy > .5, hx < -.5, hx > .5] : [[7, 0, 1].includes(n), [3, 4, 5].includes(n), [5, 6, 7].includes(n), [1, 2, 3].includes(n)];
    return { index: g.index, id: g.id, raw: true, axes: lin ? [A[0], A[1], A[3], A[4]] : [A[0], A[1], A[2], A[5]], buttons: [...main, b(8), b(9), b(lin ? 11 : 10), b(lin ? 12 : 11), ...dir.map((v, i) => d(v, lin ? 13 + i : 14 + i)), b(lin ? 10 : 12)], vibrationActuator: g.vibrationActuator };
  },
  why() {                                                           // Klartext, warum nichts ankommt
    const ios = IOS;
    if (this.blocked) return ios ? 'Gesperrt: Dein iPhone oder iPad lässt Controller in eingebetteten Seiten wie dieser nicht zu. Der Controller ist nicht kaputt. Am Computer mit Chrome oder Edge klappt es.' : 'Gesperrt: Diese App oder dieser Browser lässt hier keinen Controller zu. Öffne das Spiel in Chrome.';
    if (!this.gp) return 'Es kommt noch kein Signal an. Verbinde den Controller per Bluetooth oder USB, tippe einmal ins Bild und drück dann Kreuz oder A.';
    if (this.frozen) return 'Der Controller hängt: Es kommen keine neuen Werte an. Tippe einmal auf den Bildschirm und beweg dann den Stick.';
    return `Verbunden: ${this.gp.id.replace(/\(.*|extended gamepad/gi, '').trim() || 'Controller'}. Drück Knöpfe: Im Bild müssen sie gelb aufleuchten. Zum Umbelegen eine Zeile wählen.`;
  },
  poll() {
    let l = []; const now = performance.now(); if (this.blocked && now < this.retry) return this.down = [];
    try { if (!navigator.getGamepads) throw new Error('keine Schnittstelle'); l = [...navigator.getGamepads()].filter(g => g && g.connected !== false); this.blocked = false; } catch { this.blocked = true; this.retry = now + 2000; }
    // Ein Controller kann als mehrere Geräte erscheinen (z. B. Bewegungssensor): das nehmen, an dem sich Knöpfe oder Sticks wirklich ändern
    let g = l.find(x => x.index === this.gp?.index), act = null;
    for (const x of l) { const n = x.buttons.filter(b => b.pressed).length, q = this.seen[x.index], a = [...x.axes].map(v => Math.round(v * 2)).join(); if (n && (!q || q.n !== n)) act = x; else if (q && q.a !== a && x.buttons.length >= 10 && !act) act = x; this.seen[x.index] = { n, a }; }
    if (act && (act.buttons.some(b => b.pressed) || !g)) g = act; g ||= l.find(x => x.buttons.length >= 10) || l[0] || null; if (g) g = this.normal(g);
    if (g?.index !== this.gp?.index) this.prev = []; this.gp = g; if (!g) { this.x = this.y = this.rx = this.ry = this.gas = this.brk = 0; this.down = []; this.held = []; this.frozen = false; return []; }
    if (this.stuck(g, now)) { this.x = this.y = this.rx = this.ry = this.gas = this.brk = 0; this.prev = g.buttons.map(b => b.pressed || b.value > .5); this.held = []; return this.down = []; }
    const D = Store.set.dead / 100, st = (a, b) => { const x = g.axes[a] || 0, y = g.axes[b] || 0, l = Math.hypot(x, y); if (l < D) return [0, 0]; const k = Math.min(1, (l - D) / (1 - D)) / l; return [x * k, y * k]; };
    [this.x, this.y] = st(0, 1); [this.rx, this.ry] = st(2, 3); const val = b => { const q = g.buttons[b]; return q ? Math.max(q.value > .06 ? q.value : 0, q.pressed && !q.value ? 1 : 0) : 0; };
    this.gas = val(this.btn('gas')); this.brk = val(this.btn('brk')); const held = g.buttons.map(b => b.pressed || b.value > .5), down = held.map((h, i) => h && !this.prev[i] ? i : -1).filter(i => i >= 0); this.prev = this.held = held;
    if (down.length || Math.hypot(this.x, this.y) > .3 || Math.hypot(this.rx, this.ry) > .3) this.used = true;
    if (this.listen && down.length) { const f = this.listen; this.listen = null; f(down[0]); return this.down = []; }
    return this.down = this.listen ? [] : down;
  },
  rumble(s, ms) { if (!Store.set[VIB] || this.frozen || !this.used || !this.gp) return; try { this.gp.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, s), weakMagnitude: Math.min(1, s * .7) })?.catch?.(() => { }); } catch { } },
  draw(cv) {                                                        // Live-Anzeige zum Testen
    const g = cv.getContext('2d'), h = i => this.held?.[i], W = cv.width, k = W / 460; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, 460, 190);
    g.fillStyle = '#e9ecef'; g.beginPath(); g.roundRect(80, 40, 300, 100, 48); g.fill(); for (const s of [-1, 1]) { g.save(); g.translate(230 + s * 128, 112); g.rotate(-s * .3); g.beginPath(); g.roundRect(-30, -40, 60, 110, 30); g.fill(); g.restore(); }
    const dot = (x, y, r, on, c = '#2b3238') => { g.fillStyle = on ? '#f6c500' : c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const P = [[340, 104], [362, 82], [318, 82], [340, 60]]; P.forEach((p, i) => dot(p[0], p[1], 10, h(i))); [[120, 66], [120, 98], [104, 82], [136, 82]].forEach((p, i) => { g.fillStyle = h(12 + i) ? '#f6c500' : '#2b3238'; g.fillRect(p[0] - 8, p[1] - 8, 16, 16); });
    [[4, 95, 24], [5, 305, 24], [6, 95, 4], [7, 305, 4]].forEach(([i, x, y]) => { g.fillStyle = '#ffffff55'; g.beginPath(); g.roundRect(x, y, 62, 15, 6); g.fill(); const v = this.gp?.buttons[i]?.value || (h(i) ? 1 : 0); if (v > .03) { g.fillStyle = '#f6c500'; g.beginPath(); g.roundRect(x, y, 62 * v, 15, 6); g.fill(); } });
    dot(212, 64, 6, h(8)); dot(248, 64, 6, h(9)); for (const [x, a, b, i] of [[186, this.x, this.y, 10], [274, this.rx, this.ry, 11]]) { dot(x, 112, 23, false, '#8f989f'); dot(x + a * 10, 112 + b * 10, 15, h(i)); }
  },
};
