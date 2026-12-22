{
const $ = q => document.querySelector(q), eur = n => Math.round(n).toLocaleString('de-DE') + ' €', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv = $('#view'), R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const cam = new T.PerspectiveCamera(62, 1, .3, 1600);
const gfx = new Gfx(R, scene, cam), resize = () => gfx.apply(); addEventListener('resize', resize); resize();
// Spiegelungen im Lack: der Himmel als Umgebung
const envCity = new T.MeshBasicMaterial({ vertexColors: true });
const pm = new T.PMREMGenerator(R), envS = new T.Scene; envS.add(new T.Mesh(sky.geometry, sky.material)); { const f = new T.Mesh(new T.CircleGeometry(800, 24), new T.MeshBasicMaterial({ color: 0x3b3a38 })); f.rotation.x = -Math.PI / 2; f.position.y = -6; envS.add(f);
  const b = new Batch; for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, h = 60 + (i * 37 % 11) * 14, r = 640; b.box(Math.cos(a) * r, -6, Math.sin(a) * r, 74, h, 74, [0x4c4843, 0x6b5f54, 0x3c4348, 0x7a6a58][i % 4]); } envS.add(new T.Mesh(b.build(), envCity)); }   // Häuserzeile, damit sich im Lack etwas spiegelt
let envT = null, envH = -9;
function env(h) { if (Math.abs(h - envH) < .4) return; envH = h; envCity.color.setScalar(lerp(1, .12, night)); const n = pm.fromScene(envS, 0, .1, 1500); scene.environment = n.texture; envT?.dispose(); envT = n; }

/* ---------- Spielstand ---------- */
const FRESH = { cash: 250, loot: 0, stars: 0, unseen: 0, hour: 16.4, goal: 0, sold: 0, robbed: 0, set: [], garage: null, bust: 0, order: 'zuffen', play: 0 }, KEEP = ['cash', 'loot', 'hour', 'goal', 'sold', 'robbed', 'set', 'garage', 'order', 'play'];
const G = { on: false, paused: false, t: 0, ...FRESH, set: [] };
Store.running = () => G.on;
let saveT = 30, titleOpen = true;
function stand() {
  const d = {}; for (const k of KEEP) d[k] = G[k]; const b = inBank(), c = me.car; d.x = b ? b.x : me.x; d.z = b ? b.z + 2 : me.z; d.h = c ? c.h : me.h; d.hp = me.hp;
  d.car = c ? { type: c.type, color: c.color, up: c.up, hp: c.hp, nitro: c.nitro, keep: !!c.keep } : null; return d;
}
// Auf der Flucht wird nie gespeichert, sonst ließe sich die Polizei durch Neuladen abschütteln
function save() { if (!G.on || G.stars || out) return false; saveT = 30; return Store.write(Store.slot, stand()); }
const me = { x: 120, z: 137, y: 0, h: 0, vy: 0, v: 0, hp: 100, car: null, m: pedModel({ kind: 'me', shirt: 0x22262b, pants: 0x2f3e55, skin: 0xe0ac86, hair: 0x20150f }), down: 0, kx: 0, kz: 0 };
scene.add(me.m.g);
const pos = () => me.car || me;

/* ---------- Eingabe ---------- */
const K = {}, J = { x: 0, y: 0 }, look = { yaw: Math.PI, pitch: .3, idle: 9 };
const MAP = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD', ShiftRight: 'ShiftLeft' };
addEventListener('keydown', e => {
  const k = MAP[e.code] || e.code; if (/^(Key[WASD]|Space)$/.test(k) && G.on && !G.paused) e.preventDefault(); if (e.repeat || !G.on) return; K[k] = 1; press(k);
});
addEventListener('keydown', e => { Pad.used = false; if (!menuOpen && !titleOpen) return; if (Pad.listen) { if (e.code === 'Escape') { Pad.listen = null; padMenu(); } return; } const d = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.code]; if (d) { e.preventDefault(); nav(d); } else if (e.code === 'Escape' && !G.on) nav('back'); });
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { Snd.init(); Snd.c?.resume?.(); if (!IOS) try { window.focus(); } catch { } });
addEventListener('keyup', e => { K[MAP[e.code] || e.code] = 0; }); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
function press(k) {
  if (k === 'KeyP' || k === 'Escape') { if (dial) return dialEnd(); return menuOpen ? (backFn || closeMenu)() : pause(); }
  if (G.paused || out) return;
  if (dial) { if (k === 'KeyE' || k === 'Space') dialHit(); return; }
  if (k === 'KeyF') me.car ? leaveCar() : tryCar(); if (k === 'KeyE') act?.fn?.();
  if (k === 'KeyR' && me.car) { Snd.station = (Snd.station + 1) % 3; toast(Snd.names[Snd.station], 1.2); }
  if (k === 'Space' && !me.car && me.y <= groundY(me.x, me.z) + .02 && !me.down) me.vy = 5;
}
let drag = null;
cv.addEventListener('pointerdown', e => { if (!G.on) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch { } if (e.pointerType === 'mouse' && !document.pointerLockElement) { try { cv.requestPointerLock()?.catch?.(() => { }); } catch { } } });
cv.addEventListener('pointermove', e => { let dx, dy; if (document.pointerLockElement === cv) { dx = e.movementX; dy = e.movementY; } else if (drag?.id === e.pointerId) { dx = (e.clientX - drag.x) * 1.6; dy = (e.clientY - drag.y) * 1.6; drag.x = e.clientX; drag.y = e.clientY; } else return; if (!dx && !dy) return; Pad.used = false; const q = Store.set.look / 100; look.yaw -= dx * .0032 * q; look.pitch = clamp(look.pitch + dy * .0026 * q * (Store.set.invert ? -1 : 1), -.12, 1.15); look.idle = 0; });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => drag = null);
if (TOUCH) {
  document.body.classList.add('touch'); const st = $('#stick'), nub = $('#stick i');
  const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.max(1, Math.hypot(x, y)); J.x = x / l; J.y = y / l; nub.style.transform = `translate(${J.x * 40}px,${J.y * 40}px)`; };
  st.onpointerdown = e => { st.setPointerCapture(e.pointerId); mv(e); }; st.onpointermove = e => { if (st.hasPointerCapture(e.pointerId)) mv(e); }; st.onpointerup = st.onpointercancel = () => { J.x = J.y = 0; nub.style.transform = ''; };
  $('#pause').onclick = () => pause();
}
const BT = { foot: [['Rennen', 'ShiftLeft'], ['Sprung', 'Space'], ['Auto', 'KeyF'], ['Aktion', 'KeyE']], car: [['Hupe', 'KeyH'], ['Radio', 'KeyR'], ['Raus', 'KeyF'], ['Nitro', 'ShiftLeft'], ['Drift', 'Space'], ['Aktion', 'KeyE'], ['Gas', 'KeyW'], ['Bremse', 'KeyS']] };
let btMode = '';
function buttons() {
  const m = me.car ? 'car' : 'foot'; if (!TOUCH || m === btMode) return; btMode = m; for (const k in K) K[k] = 0; const b = $('#btns'); b.textContent = '';
  for (const [t, k] of BT[m]) { const e = document.createElement('button'); e.textContent = t; e.onpointerdown = v => { v.preventDefault(); e.setPointerCapture(v.pointerId); e.classList.add('held'); K[k] = 1; press(k); }; e.onpointerup = e.onpointercancel = () => { K[k] = 0; e.classList.remove('held'); }; b.append(e); }
}

/* ---------- Anzeige-Helfer ---------- */
let toastT = 0; function toast(t, s = 3) { const e = $('#toast'); e.textContent = t; e.style.opacity = 1; toastT = s; }
let menuOpen = false, backFn = null;
// Zeile: [Text, Wert, Aktion, gesperrt, Verstellen(±1)]
function rowsInto(p, rows, focus) {
  rows.forEach(([a, b, fn, dis, adj], i) => { const r = document.createElement('button'); r.className = 'row' + (adj ? ' adj' : ''); for (const t of [a, b]) { const s = document.createElement('span'); s.textContent = t; r.append(s); } r.disabled = !!dis; r.onclick = fn || (() => adj(1, true)); r._adj = adj; p.append(r); });
  const l = [...p.querySelectorAll('.row')]; (l[focus] && !l[focus].disabled ? l[focus] : l.find(x => !x.disabled))?.focus({ preventScroll: focus === undefined });
}
function menu(title, rows, note, back, focus) {
  const p = $('#menu .panel'); p.textContent = ''; const h = document.createElement('h2'); h.textContent = title; p.append(h);
  if (note) { const n = document.createElement('p'); n.style.margin = 0; n.textContent = note; p.append(n); }
  $('#menu').hidden = false; if (!G.on) $('#title').classList.add('sub'); menuOpen = G.paused = true; backFn = back || null; document.exitPointerLock?.(); if (G.on) Snd.mute(true); rowsInto(p, rows, focus);
}
function closeMenu() { $('#menu').hidden = true; $('#title').classList.remove('sub'); menuOpen = G.paused = false; backFn = null; Pad.listen = null; padLive = null; Snd.mute(false); for (const k in K) K[k] = 0; if (G.on) cv.focus({ preventScroll: true }); else mainMenu(); }
function nav(d) {
  const p = menuOpen ? $('#menu .panel') : $('#title nav'), l = [...p.querySelectorAll('.row:not(:disabled)')]; if (!l.length) return; const i = l.indexOf(document.activeElement);
  if (d === 'back') { if (menuOpen) (backFn || closeMenu)(); } else if (d === 'ok') (i < 0 ? l[0] : l[i]).click(); else if (d === 'left' || d === 'right') l[i]?._adj?.(d === 'left' ? -1 : 1); else l[i < 0 ? 0 : (i + (d === 'up' ? -1 : 1) + l.length) % l.length].focus();
}
const back = (fn, t = 'Zurück') => [t, '', fn];
function info(d) { return `${eur(d.cash || 0)}, Auftrag ${Math.min((d.goal || 0) + 1, GOALS.length)} von ${GOALS.length}, ` + (d.t > 1e6 ? new Date(d.t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'älterer Stand'); }
const padState = () => Pad.blocked ? 'gesperrt' : Pad.gp ? 'verbunden' : 'kein Signal';
function mainMenu() {
  titleOpen = true; const n = $('#title nav'), last = Store.newest(); n.textContent = '';
  rowsInto(n, [...(last ? [['Weiterspielen', `Stand ${last}, ${eur(Store.slots[last].cash || 0)}`, () => load(last)]] : []), ['Neues Spiel', '', () => { const f = Store.free(); f ? fresh(f) : slots('new'); }], ...(last ? [['Spielstand laden', '', () => slots('load')]] : []), ['Einstellungen', '', () => settings()], ['Controller', padState(), () => padMenu()], ['Steuerung', '', () => help()]]);
}
function pause(focus) {
  menu('Pause', [['Weiterspielen', '', closeMenu], ['Speichern', G.stars ? 'nicht auf der Flucht' : '', () => slots('save'), !!G.stars], ['Spielstand laden', '', () => slots('load'), !Store.newest()], ['Einstellungen', '', () => settings()], ['Controller', padState(), () => padMenu()], ['Steuerung', '', () => help()], ['Zum Hauptmenü', '', () => toTitle()]], null, closeMenu, focus);
}
const home = () => G.on ? pause() : closeMenu();
function slots(mode, sure) {
  const T1 = { save: 'Speichern', load: 'Spielstand laden', new: 'Neues Spiel', del: 'Spielstand löschen' }[mode];
  const r = [1, 2, 3].map(n => { const d = Store.ok(n), risky = mode === 'del' || d && (mode === 'new' || mode === 'save' && n !== Store.slot);
    return [sure === n ? (mode === 'del' ? `Stand ${n} wirklich löschen?` : `Stand ${n} wirklich überschreiben?`) : `Stand ${n}`, d ? info(d) : 'leer', () => {
      if (risky && sure !== n) return slots(mode, n);
      if (mode === 'save') { Store.slot = n; const ok = save(); closeMenu(); toast(ok ? `Gespeichert auf Stand ${n}.` : 'Speichern hat nicht geklappt. Dein Browser blockiert den Speicher.'); } else if (mode === 'load') load(n); else if (mode === 'new') fresh(n); else { Store.remove(n); Store.newest() ? slots('del') : home(); }
    }, !d && (mode === 'load' || mode === 'del') || mode === 'del' && G.on && n === Store.slot]; });
  menu(T1, [...r, ...(mode === 'load' ? [['Spielstand löschen', '', () => slots('del')]] : []), back(home)], { save: 'Das Spiel speichert auch von selbst, solange dich keiner verfolgt.', new: 'Alle Plätze sind belegt. Welchen willst du überschreiben?', load: G.on ? 'Was du seit dem letzten Speichern gemacht hast, geht dabei verloren.' : '' }[mode], home, sure ? sure - 1 : undefined);
}
function settings(f) {
  const S = Store.set, up = i => { Store.settings(); settings(i); }, num = (i, t, k, a, b, st) => [t, S[k] + ' %', null, false, (d, wrapIt) => { S[k] += d * st; if (S[k] > b) S[k] = wrapIt ? a : b; if (S[k] < a) S[k] = a; up(i); }], qs = ['auto', ...QL];
  menu('Einstellungen', [
    ['Grafik', S.quality === 'auto' ? `Automatisch (${QN[QL[gfx.q]]})` : QN[S.quality], null, false, d => { S.quality = qs[(qs.indexOf(S.quality) + d + qs.length) % qs.length]; gfx.drop = 0; gfx.scale = 1; sunL.castShadow = true; gfx.apply(); up(0); }],
    num(1, 'Lautstärke', 'vol', 0, 100, 10), num(2, 'Kamera-Tempo', 'look', 40, 200, 20), ['Kamera hoch und runter', S.invert ? 'umgekehrt' : 'normal', null, false, () => { S.invert = !S.invert; up(3); }], ['Controller', '', () => padMenu(0, () => settings(4))], back(home)], 'Ändern: antippen oder links und rechts. „Automatisch“ senkt die Grafik, wenn es ruckelt.', home, f);
}
let padLive = null;
function padMenu(f, from = home) {
  const S = Store.set, on = Pad.gp, up = i => { Store.settings(); padMenu(i, from); }, num = (i, t, k, a, b, st) => [t, S[k] + ' %', null, false, (d, w) => { S[k] += d * st; if (S[k] > b) S[k] = w ? a : b; if (S[k] < a) S[k] = a; up(i); }];
  menu('Controller', [...ACTS.map(([k, t], i) => [t, Pad.name(Pad.btn(k)), () => { padMenu(i, from); const r = document.querySelectorAll('#menu .row')[i].lastChild; r.textContent = 'Jetzt Knopf drücken …'; Pad.listen = b => { Pad.assign(k, b); padMenu(i, from); }; }, !on]),
    num(ACTS.length, 'Lenkung', 'steer', 40, 160, 20), num(ACTS.length + 1, 'Totzone der Sticks', 'dead', 5, 40, 5), ['Vibration', S[VIB] ? 'an' : 'aus', null, false, () => { S[VIB] = !S[VIB]; up(ACTS.length + 2); if (S[VIB]) Pad.rumble(.7, 200); }], ['Alles auf Standard', '', () => { S.map = {}; S.dead = 15; S.steer = 100; S.vib = true; S.vibI = false; up(ACTS.length + 3); }], back(from)],
    Pad.why(), from, f);
  const c = document.createElement('canvas'); c.width = 920; c.height = 380; c.className = 'pad'; $('#menu .panel').insertBefore(c, $('#menu .row')); padLive = { c, on: !!on, f, from };
}
function help() {
  const r = padUI ? [['Linker Stick', 'Laufen, lenken'], ['Rechter Stick', 'Umsehen'], ...ACTS.map(([k, t]) => [Pad.name(Pad.btn(k)), t])] : TOUCH ? [['Linker Kreis', 'Laufen, lenken'], ['Wischen', 'Umsehen'], ['Knöpfe rechts', 'Gas, Bremse und mehr']] : [['WASD', 'Laufen, fahren'], ['Maus', 'Umsehen'], ['F', 'Ein- und aussteigen'], ['E', 'Aktion'], ['Leertaste', 'Springen, Handbremse'], ['Shift', 'Rennen, Nitro'], ['H', 'Hupe'], ['R', 'Radio'], ['P', 'Pause']];
  menu('Steuerung', [back(home)], null, home); const d = document.createElement('dl'); d.className = 'keys'; for (const [a, b] of r) { const t = document.createElement('dt'), k = document.createElement('kbd'), e = document.createElement('dd'); k.textContent = a; t.append(k); e.textContent = b; d.append(t, e); } $('#menu .panel').insertBefore(d, $('#menu .row'));
}

/* ---------- Controller im Spiel ---------- */
let padSeen = false, padUI = false;                                 // mit Controller: Bildschirmtasten weg, Anzeige wie am Computer
function touchUI() {
  if (!Pad.gp || Pad.frozen) padSeen = false; else if (Pad.used) padSeen = true; if (padSeen === padUI) return; padUI = padSeen;
  if (!TOUCH) return; document.body.classList.toggle('touch', !padUI); document.body.classList.toggle('padplay', padUI); J.x = J.y = 0; $('#stick i').style.transform = ''; for (const k in K) K[k] = 0; for (const b of document.querySelectorAll('#btns .held')) b.classList.remove('held');
}
let navT = 0, navD = '', froze = false, hung = false;
// Bildschirm wach halten: ohne Berührung würde sich das Handy sonst sperren und den Controller abhängen
let wake = null, wakeBusy = false;
setInterval(async () => { const on = G.on && !G.paused && !document.hidden; if (wakeBusy || !navigator.wakeLock || on === !!wake) return; wakeBusy = true; try { if (on) { const w = await navigator.wakeLock.request('screen'); w.addEventListener('release', () => { if (wake === w) wake = null; }); wake = w; } else { const w = wake; wake = null; await w.release(); } } catch { } wakeBusy = false; }, 2000);
function padFrame(dt) {
  const was = !!Pad.gp, wasB = Pad.blocked, down = Pad.poll(), S = Store.set; touchUI(); if (wasB !== Pad.blocked && was === !!Pad.gp) { if (padLive) padMenu(padLive.f, padLive.from); else if (!G.on && !menuOpen) mainMenu(); }
  if (was !== !!Pad.gp) { if (!Pad.gp && G.on && !G.paused && was) { pause(); toast('Controller getrennt', 2); } else if (padLive) padMenu(padLive.f, padLive.from); else if (!G.on && !menuOpen) mainMenu(); if (Pad.gp && G.on && !G.paused) toast('Controller verbunden', 2); }
  if (Pad.frozen !== froze) { froze = Pad.frozen; if (padLive) padMenu(padLive.f, padLive.from); else if (froze) toast('Controller hängt. Tippe auf den Bildschirm!', 4); else { toast('Controller ist wieder da.', 2); if (hung && menuOpen) closeMenu(); } if (froze) for (const k in Pad.own) { K[k] = 0; Pad.own[k] = 0; } hung = false; }
  if (froze && G.on && !G.paused && !hung && performance.now() - Pad.frozenT > 1200) { hung = true; menu('Controller hängt', [['Weiterspielen', '', () => { Pad.sigT = performance.now(); closeMenu(); }], ['Zum Hauptmenü', '', () => toTitle()]], 'Dein Handy gibt keine neuen Signale weiter. Tippe auf den Bildschirm und beweg dann den Stick. Hilft das nicht: Controller aus- und wieder einschalten. Bis dahin kannst du mit den Tasten auf dem Bildschirm spielen.', closeMenu); }
  if (padLive && menuOpen) Pad.draw(padLive.c); if (!Pad.gp || Pad.frozen) return;
  if (menuOpen || !G.on) {
    const d = down.includes(12) ? 'up' : down.includes(13) ? 'down' : down.includes(14) ? 'left' : down.includes(15) ? 'right' : '', a = Pad.listen ? '' : Pad.y < -.55 ? 'up' : Pad.y > .55 ? 'down' : Pad.x < -.6 ? 'left' : Pad.x > .6 ? 'right' : ''; navT -= dt; if (a !== navD) { navD = a; navT = 0; }
    if (d) nav(d); else if (a && navT <= 0) { navT = .22; nav(a); } else if (down.includes(0)) nav('ok'); else if (down.includes(1) || down.includes(9) && menuOpen) nav('back'); return;
  }
  for (const [k] of ACTS) { if (k === 'gas' || k === 'brk') continue; const b = Pad.btn(k); if (down.includes(b)) { K[k] = 1; Pad.own[k] = 1; press(k); } else if (Pad.own[k] && !Pad.held[b]) { K[k] = 0; Pad.own[k] = 0; } if (G.paused) return; }
  if (Pad.rx || Pad.ry) { const q = S.look / 100 * dt; look.yaw -= Pad.rx * Math.abs(Pad.rx) ** .6 * 3.1 * q; look.pitch = clamp(look.pitch + Pad.ry * Math.abs(Pad.ry) ** .6 * 1.9 * q * (S.invert ? -1 : 1), -.12, 1.15); look.idle = 0; }
}
Pad.own = {};

/* ---------- Partikel und Reifenspuren ---------- */
const puffT = canvasTex(64, 64, g => { const k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, '#fff'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); });
const puffs = []; for (let i = 0; i < 70; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); puffs.push({ s, l: 0 }); } let pi = 0;
function puff(x, y, z, c, size, life, vy = .8, sp = .6) { const p = puffs[pi++ % puffs.length]; Object.assign(p, { l: life, L: life, size, vx: (Math.random() - .5) * sp, vz: (Math.random() - .5) * sp, vy }); p.s.position.set(x, y, z); p.s.material.color.set(c); p.s.visible = true; }
const SK = 500, skidM = new T.InstancedMesh(blobGeo, new T.MeshBasicMaterial({ color: 0x0c0c0d, transparent: true, opacity: .42, depthWrite: false }), SK), _o = new T.Object3D; _o.scale.setScalar(0); _o.updateMatrix(); for (let i = 0; i < SK; i++) skidM.setMatrixAt(i, _o.matrix); skidM.frustumCulled = false; skidM.renderOrder = 1; scene.add(skidM); let ski = 0;
function skidAt(x, z, h, l) { _o.position.set(x, groundY(x, z) + .035, z); _o.rotation.set(0, h, 0); _o.scale.set(.2, 1, l); _o.updateMatrix(); skidM.setMatrixAt(ski++ % SK, _o.matrix); skidM.instanceMatrix.needsUpdate = true; }

/* ---------- Autos ---------- */
const cars = [];
function addCar(type, x, z, h, o = {}) {
  const s = SPECS[type], color = o.color ?? pick(s.cols), c = { type, s, color, x, z, h, vx: 0, vz: 0, steer: 0, hp: 100, nitro: 1, up: { m: 0, g: 0, a: 0 }, role: null, stuck: 0, rev: 0, roll: 0, dive: 0, mv: carModel(type, color), ...o };
  scene.add(c.mv.g); cars.push(c); place(c, 0); return c;
}
function dropCar(c) { scene.remove(c.mv.g); cars.splice(cars.indexOf(c), 1); if (c.spot) c.spot.car = null; }
const fwd = c => c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h), spd = c => Math.hypot(c.vx, c.vz);
function drive(c, dt, thr, st, hand, nitro) {
  const s = c.s, maxV = s.top * (1 + c.up.m * .09) * (nitro ? 1.3 : 1), acc = s.acc * (1 + c.up.m * .2) * (nitro ? 1.9 : 1) * (c.hp < 30 ? .7 : 1);
  let vf = fwd(c); const mine = c === me.car, av = Math.abs(vf), sr = !mine ? 5.5 : Math.abs(st) < Math.abs(c.steer) || st * c.steer < 0 ? 16 : lerp(11, 8, clamp(av / 35, 0, 1));   // zurück zur Mitte geht schneller als einschlagen
  c.steer += clamp(st - c.steer, -dt * sr, dt * sr);
  const grip = 15 * s.grip * (1 + c.up.g * .18) * (hand ? 1.35 : 1);
  let yaw = vf / s.wb * Math.tan(c.steer * .62 / (1 + Math.abs(vf) * .035)); const lim = grip / Math.max(Math.abs(vf), 3); yaw = clamp(yaw, -lim, lim);
  if (mine) {                                                          // Stick teilt den ganzen Bereich bis zur Haftgrenze auf, statt bei Tempo sofort anzuschlagen
    const full = Math.min(av / s.wb * Math.tan(.62 / (1 + av * .012)), lim * (hand ? 1.3 : 1.2)); yaw = Math.sign(vf) * full * c.steer;
    c.str = Math.abs(st) < .04 ? (c.str || 0) + dt : 0; if (c.str > .35 && vf > 7 && !hand) { const q = Math.PI / 2, d = Math.round(c.h / q) * q - c.h; if (Math.abs(d) < .1) yaw += d * .9; }   // kleine Hilfe: ohne Lenken parallel zur Straße ausrichten
    c.yr = (c.yr || 0) + (yaw - (c.yr || 0)) * (1 - Math.exp(-(hand ? 14 : 22) * dt)); yaw = c.yr;
  } else c.yr = yaw;
  c.h += yaw * dt; const fx = Math.sin(c.h), fz = Math.cos(c.h); vf = c.vx * fx + c.vz * fz; let vr = c.vx * -fz + c.vz * fx;
  if (thr > 0) vf += vf < -.5 ? 26 * dt : Math.max(0, acc * (1 - vf / maxV)) * thr * dt; else if (thr < 0) vf = vf > .6 ? Math.max(0, vf + thr * 27 * dt) : Math.max(vf + thr * 9 * dt, -11);
  if (!thr) vf -= clamp(vf, -1, 1) * 2.2 * dt; vf -= vf * (.05 + (vf > maxV ? .6 : 0)) * dt; if (hand) vf -= clamp(vf, -1, 1) * 7 * dt;
  c.slip = Math.abs(vr); vr *= Math.exp(-(hand ? 1.5 : 8 * s.grip) * dt); c.vx = vf * fx - vr * fz; c.vz = vf * fz + vr * fx;
  c.x += c.vx * dt; c.z += c.vz * dt; c.braking = thr < 0 && vf > .5 || hand; c.lat = yaw * vf; c.lon = thr * (vf > .5 || thr > 0 ? 1 : 0);
  walls(c);
}
function hurt(c, p) { if (p <= 0) return; c.hp = Math.max(0, c.hp - p * (1 - c.up.a * .28) / (c.s.heavy || 1)); }
function walls(c) {
  const r = c.s.W / 2, L = c.s.L / 2 - r;
  for (const o of [L, 0, -L]) {
    const fx = Math.sin(c.h) * o, fz = Math.cos(c.h) * o, p = { x: c.x + fx, z: c.z + fz }, n = pushOut(p, r); if (!n) continue;
    c.x = p.x - fx; c.z = p.z - fz; const vn = c.vx * n.x + c.vz * n.z;
    if (vn < 0) { c.vx -= n.x * vn * 1.25; c.vz -= n.z * vn * 1.25; c.h += clamp((fz * n.x - fx * n.z) * -vn * .006, -.07, .07); if (vn < -5) { hurt(c, (-vn - 4) * 1.1); bang(c.x + fx, c.z + fz, -vn, c === me.car); } }
  }
}
let shake = 0;
function bang(x, z, v, mine) { const d = Math.hypot(x - pos().x, z - pos().z); if (d < 60) Snd.crash(clamp(v / 30, 0, 1) * (1 - d / 70)); if (mine) { shake = Math.min(.6, v / 45); Pad.rumble(v / 22, 120 + v * 9); } for (let i = 0; i < 4; i++) puff(x, .7, z, i % 2 ? 0xffc36b : 0xbbbbbb, .5, .5, 1.5, 5); }
function carHits() {
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j], dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 36) continue;
    const ra = a.s.W / 2, rb = b.s.W / 2, La = a.s.L / 2 - ra, Lb = b.s.L / 2 - rb; let best = null;
    for (const p of [La, 0, -La]) for (const q of [Lb, 0, -Lb]) { const x = dx + Math.sin(b.h) * q - Math.sin(a.h) * p, z = dz + Math.cos(b.h) * q - Math.cos(a.h) * p, d = Math.hypot(x, z), o = ra + rb - d; if (o > 0 && (!best || o > best.o)) best = { o, x: x / (d || 1), z: z / (d || 1), p, q }; }
    if (!best) continue; const { x, z, o, p, q } = best, ma = a.s.heavy || 1, mb = b.s.heavy || 1, k = mb / (ma + mb);
    a.x -= x * o * k; a.z -= z * o * k; b.x += x * o * (1 - k); b.z += z * o * (1 - k);
    const v = (a.vx - b.vx) * x + (a.vz - b.vz) * z; if (v <= 0) continue; const J = v * 1.25;
    a.vx -= x * J * k; a.vz -= z * J * k; b.vx += x * J * (1 - k); b.vz += z * J * (1 - k);
    a.h += clamp((Math.cos(a.h) * p * -x + Math.sin(a.h) * p * z) * J * k * .014, -.16, .16); b.h += clamp((Math.cos(b.h) * q * x - Math.sin(b.h) * q * z) * J * (1 - k) * .014, -.16, .16);
    if (v > 4) {
      const mine = a === me.car || b === me.car; hurt(a, (v - 3) * (a === me.car ? .8 : 1.5)); hurt(b, (v - 3) * (b === me.car ? .8 : 1.5)); bang((a.x + b.x) / 2, (a.z + b.z) / 2, v, mine);
      if (mine) { const o2 = a === me.car ? b : a; o2.shy = 2; if (o2.role === 'cop' && v > 7) crime(1, 0); else if (o2.role === 'npc' && v > 9) crime(1, 0, true); }
    }
  }
}
function place(c, dt) {
  const m = c.mv, vf = fwd(c); m.g.position.set(c.x, lerp(m.g.position.y, groundY(c.x, c.z), dt ? .35 : 1), c.z); m.g.rotation.y = c.h;
  c.roll = lerp(c.roll, clamp((c.lat || 0) * -.0045, -.075, .075), .12); c.dive = lerp(c.dive, clamp((c.lon || 0) * -.022, -.03, .03), .1); m.body.rotation.set(c.dive, 0, c.roll);
  c.spin = (c.spin || 0) + vf * dt / c.s.r; m.wheels.forEach((w, i) => { w.rotation.x = c.spin; if (i < 2) w.rotation.y = c.steer * .55 / (1 + Math.abs(vf) * .02); });
  m.tail.material = c.braking && c.role ? CM.brake : CM.tail; m.beam.visible = night > .3 && !!c.role && c.hp > 0; m.man.visible = !!c.role;
  if (m.ba) { m.ba.material = c.alarm ? CM.blueA : CM.off; m.bb.material = c.alarm ? CM.blueB : CM.off; }
  if (c.hp < 45 && Math.random() < dt * (c.hp < 1 ? 16 : 7)) puff(c.x + Math.sin(c.h) * c.s.L * .36, 1.1, c.z + Math.cos(c.h) * c.s.L * .36, c.hp < 15 ? 0x222222 : 0x999999, 1.5, 1.6, 1.8);
}

/* ---------- Fahrer im Verkehr ---------- */
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], inG = (i, j) => i >= 0 && j >= 0 && i <= N && j <= N;
function snapNav(x, z, tx, tz) {
  const i = Math.round(x / P), j = Math.round(z / P);
  if (Math.abs(x - i * P) < Math.abs(z - j * P)) { let d = Math.sign(tz - z) || 1, n = d > 0 ? Math.ceil(z / P) : Math.floor(z / P); if (n < 0 || n > N) { d = -d; n = clamp(n, 0, N); } return { i: clamp(i, 0, N), j: n, dx: 0, dz: d }; }
  let d = Math.sign(tx - x) || 1, n = d > 0 ? Math.ceil(x / P) : Math.floor(x / P); if (n < 0 || n > N) { d = -d; n = clamp(n, 0, N); } return { i: n, j: clamp(j, 0, N), dx: d, dz: 0 };
}
function steerTo(c, dt, tx, tz, vt) {
  const v = fwd(c); let e = wrap(Math.atan2(tx - c.x, tz - c.z) - c.h);
  if (c.rev > 0) { c.rev -= dt; drive(c, dt, -.9, clamp(-e * 2, -1, 1)); return; }
  if (Math.abs(v) < .8 && vt > 2) { c.stuck += dt; if (c.stuck > (c.role === 'cop' ? 1.1 : 3)) { c.stuck = 0; c.rev = 1.1; } } else c.stuck = Math.max(0, c.stuck - dt * 2);
  if (Math.abs(e) > 1.2) vt = Math.min(vt, 8); drive(c, dt, clamp((vt - v) * .45, -1, 1), clamp(e * 2.3, -1, 1));
}
function route(c, dt, v0, vTurn, choose, rules) {
  let n = c.nav ||= snapNav(c.x, c.z, c.x + Math.sin(c.h) * 50, c.z + Math.cos(c.h) * 50), rx = c.x - n.i * P, rz = c.z - n.j * P;
  const al = rx * n.dx + rz * n.dz, side = rx * -n.dz + rz * n.dx, v = fwd(c); let vt = v0, tx, tz;
  if (Math.abs(side) > 14 && !n.t || al > 20 || al < -P - 25) { c.nav = snapNav(c.x, c.z, c.x + Math.sin(c.h) * 50, c.z + Math.cos(c.h) * 50); return steerTo(c, dt, c.x + Math.sin(c.h) * 9, c.z + Math.cos(c.h) * 9, 5); }
  const go = (a, l, dx = n.dx, dz = n.dz) => { tx = n.i * P + dx * a - dz * l; tz = n.j * P + dz * a + dx * l; };
  if (!n.t) {
    if (al > -12) { n.t = choose(n); if (n.t[0] === -n.dx && n.t[1] === -n.dz) { c.nav = n = { i: n.i + n.t[0], j: n.j + n.t[1], dx: n.t[0], dz: n.t[1] }; return steerTo(c, dt, c.x - Math.sin(c.h), c.z - Math.cos(c.h), 7); } }
    go(Math.min(al + 8 + v * .35, -1), 4);
    if (al > -38 && n.next) vt = Math.min(vt, vTurn + Math.max(0, -13 - al) * .55);
    if (rules) { if (al > -34) vt = Math.min(vt, vTurn + 4 + Math.max(0, -13 - al) * .4); if (phase[n.dx ? 'ew' : 'ns'] !== 2 && al < -13 && al > -45) vt = Math.min(vt, Math.max(0, (-15.5 - al) * .75)); }
  }
  if (n.t) {
    const [dx, dz] = n.t, str = dx === n.dx && dz === n.dz; if (str) go(Math.min(al + 9 + v * .3, 16), 4); else { go(13, 4, dx, dz); vt = Math.min(vt, vTurn); }
    if (rx * dx + rz * dz > (str ? 6 : 9)) c.nav = { i: n.i + dx, j: n.j + dz, dx, dz };
  }
  if (rules) {                                                      // Abstand halten
    const fx = Math.sin(c.h), fz = Math.cos(c.h), chk = (x, z, l) => { const a = (x - c.x) * fx + (z - c.z) * fz, s = Math.abs((x - c.x) * -fz + (z - c.z) * fx); if (a > 0 && a < 8 + v * 1.2 + l && s < 1.9) vt = Math.min(vt, Math.max(0, (a - c.s.L / 2 - l - 1.6) * .8)); };
    if (c.wait < 7) for (const o of cars) if (o !== c) chk(o.x, o.z, o.s.L / 2); if (!me.car) chk(me.x, me.z, .8); for (const p of peds) if (!p.down) chk(p.x, p.z, .8);
    c.wait = v < .5 && phase[c.nav.dx ? 'ew' : 'ns'] === 2 ? (c.wait || 0) + dt : v > 3 ? 0 : c.wait || 0; if (c.wait > 10) c.wait = 0;
  }
  steerTo(c, dt, tx, tz, vt);
}
const wander = n => { const o = DIRS.filter(d => inG(n.i + d[0], n.j + d[1]) && !(d[0] === -n.dx && d[1] === -n.dz)); return Math.random() < .55 && o.find(d => d[0] === n.dx && d[1] === n.dz) || pick(o); };
const chase = (tx, tz) => n => DIRS.filter(d => inG(n.i + d[0], n.j + d[1])).map(d => [Math.hypot((n.i + d[0] * .7) * P - tx, (n.j + d[1] * .7) * P - tz) + (d[0] === -n.dx && d[1] === -n.dz ? 25 : 0), d]).sort((a, b) => a[0] - b[0])[0][1];
function roadSpot(min, max) {
  const p = pos(); for (let q = 0; q < 40; q++) {
    const a = Math.floor(Math.random() * (N + 1)), b = 1 + Math.floor(Math.random() * N), t = 20 + Math.random() * 40, ax = Math.random() < .5, s = Math.random() < .5 ? 1 : -1, dx = ax ? s : 0, dz = ax ? 0 : s;
    const i = ax ? (s > 0 ? b : b - 1) : a, j = ax ? a : (s > 0 ? b : b - 1), x = i * P - dx * t - dz * 4, z = j * P - dz * t + dx * 4, d = Math.hypot(x - p.x, z - p.z);
    if (d > min && d < max && !cars.some(c => Math.hypot(c.x - x, c.z - z) < 11)) return { x, z, h: Math.atan2(dx, dz), nav: { i, j, dx, dz } };
  } return null;
}
const MAXT = TOUCH ? 13 : 22, MAXP = TOUCH ? 14 : 28;
function traffic(first) {
  const p = pos(); let n = 0, pat = 0; for (const c of [...cars]) { const d = Math.hypot(c.x - p.x, c.z - p.z); if (c.role === 'npc' || c.role === 'cop' && !c.alarm) { if (d > 230) { dropCar(c); continue; } n++; if (c.s.police) pat++; } else if (c !== me.car && !c.keep && d > (c.spot ? 175 : 130) && (c.role !== 'cop' || !G.stars)) dropCar(c); }
  for (; n < MAXT; n++) { const s = roadSpot(first ? 18 : 95, 210); if (!s) break; const cop = pat < 2; if (cop) pat++; const c = addCar(cop ? 'polizei' : pick(TRAFFIC), s.x, s.z, s.h, { nav: s.nav, role: cop ? 'cop' : 'npc', wait: 0 }); c.vx = Math.sin(c.h) * 8; c.vz = Math.cos(c.h) * 8; }
  for (const s of spots) if (!s.car && Math.hypot(s.x - p.x, s.z - p.z) < (first ? 150 : 145) && (first || Math.hypot(s.x - p.x, s.z - p.z) > 85) && !(s.gone > G.t) && !cars.some(c => Math.hypot(c.x - s.x, c.z - s.z) < 5)) s.car = addCar(pick(TRAFFIC.filter(t => t !== 'taxi')), s.x, s.z, s.h, { spot: s, locked: true });
  while (peds.length < MAXP) { const a = pedSpot(first ? 8 : 50, 130); if (!a) break; peds.push(a); }
}

/* ---------- Fußgänger ---------- */
const peds = [], RING = 9.9;
function ringPos(p) { const L = P - 2 * RING, t = ((p.t % 4) + 4) % 4, s = Math.floor(t), f = (t - s) * L, x = p.i * P + RING, z = p.j * P + RING; return s === 0 ? [x + f, z] : s === 1 ? [x + L, z + f] : s === 2 ? [x + L - f, z + L] : [x, z + L - f]; }
function pedSpot(min, max) { const q = pos(); for (let a = 0; a < 25; a++) { const p = { i: Math.floor(Math.random() * N), j: Math.floor(Math.random() * N), t: Math.random() * 4, dir: Math.random() < .5 ? 1 : -1, v: 1.2 + Math.random() * .7, y: .14, h: 0, down: 0, fear: 0 }; const [x, z] = ringPos(p), d = Math.hypot(x - q.x, z - q.z); if (d > min && d < max) { p.x = x; p.z = z; p.m = pedModel(); scene.add(p.m.g); return p; } } return null; }
function freePed(x, z, fear, o) { const p = { i: clamp(Math.floor(x / P), 0, N - 1), j: clamp(Math.floor(z / P), 0, N - 1), t: Math.random() * 4, dir: 1, v: 1.4, x, z, y: 0, h: 0, down: 0, fear, m: pedModel(o) }; scene.add(p.m.g); return p; }
function knock(p, c) { p.down = 3.5; p.kx = c.vx * .75; p.kz = c.vz * .75; p.ky = Math.min(6, 1.5 + spd(c) * .16); Snd.noise(.12, 260, .7); }
function tumble(p, dt) {                                             // gemeinsam für alle Figuren
  p.down -= dt; p.ky = (p.ky || 0) - 14 * dt; p.y += p.ky * dt; const g = groundY(p.x, p.z); if (p.y < g) { p.y = g; p.ky = 0; p.kx *= Math.exp(-5 * dt); p.kz *= Math.exp(-5 * dt); }
  p.x += p.kx * dt; p.z += p.kz * dt; pushOut(p, .35); const up = clamp(p.down * 2, 0, 1); p.m.rig.rotation.x = -1.5 * up; p.m.rig.position.y = .2 * up; p.m.al.rotation.z = 1.2 * up; p.m.ar.rotation.z = -1.2 * up;
}
function carVsPed(p, cb) { for (const c of cars) { const dx = p.x - c.x, dz = p.z - c.z; if (dx * dx + dz * dz > 14 || p.y > 1.4) continue; const fx = Math.sin(c.h), fz = Math.cos(c.h), a = dx * fx + dz * fz, s = dx * -fz + dz * fx, A = c.s.L / 2 + .3, S = c.s.W / 2 + .3; if (Math.abs(a) > A || Math.abs(s) > S) continue; if (spd(c) > 4.5 && a * fwd(c) > 0) { cb(c); return; } if (S - Math.abs(s) < A - Math.abs(a)) { const k = Math.sign(s) * (S - Math.abs(s)); p.x += -fz * k; p.z += fx * k; } else { const k = Math.sign(a) * (A - Math.abs(a)); p.x += fx * k; p.z += fz * k; } } }
function stepPeds(dt) {
  const q = pos();
  for (const p of [...peds]) {
    if (Math.hypot(p.x - q.x, p.z - q.z) > 150) { scene.remove(p.m.g); peds.splice(peds.indexOf(p), 1); continue; }
    if (p.down > 0) { tumble(p, dt); if (p.down <= 0) p.fear = 8; }
    else {
      const c = me.car; if (c && spd(c) > 9) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d < 20 && (dx * c.vx + dz * c.vz) / d / spd(c) > .75) p.fear = Math.max(p.fear, 2.5); }
      p.fear = Math.max(0, p.fear - dt); let v = p.v; const [tx, tz] = ringPos(p); let dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      if (d < 1.6) p.t += p.dir * v * (p.fear ? 3.4 : 1) * dt / (P - 2 * RING); if (d > 12) { const m = [0, 1, 2, 3].flatMap(s => [s + .2, s + .5, s + .8]).map(t => [Math.hypot(ringPos({ ...p, t })[0] - p.x, ringPos({ ...p, t })[1] - p.z), t]).sort((a, b) => a[0] - b[0])[0]; if (m[0] < d - 2) p.t = m[1]; }
      if (p.fear) { v = 5.2; const ex = p.x - q.x, ez = p.z - q.z, e = Math.hypot(ex, ez) || 1; if (e < 9) { dx = dx / (d || 1) + ex / e * 2; dz = dz / (d || 1) + ez / e * 2; d = Math.hypot(dx, dz); } }
      if (d > .15) { p.h += wrap(Math.atan2(dx, dz) - p.h) * Math.min(1, dt * 9); const s = Math.min(v, d / dt); p.x += dx / d * s * dt; p.z += dz / d * s * dt; } p.y = groundY(p.x, p.z); pushOut(p, .3); walkAnim(p.m, v, dt); if (p.fear > .1 && v > 5) { p.m.al.rotation.z = 2.4; p.m.ar.rotation.z = -2.4; }
      carVsPed(p, c => { knock(p, c); if (c === me.car) { crime(1, 0, true); hurt(c, 1); } });
    }
    p.m.g.position.set(p.x, p.y, p.z); p.m.g.rotation.y = p.h;
  }
}

/* ---------- Polizei ---------- */
const cops = []; let copT = 0, heli = null, visible = false;
function crime(min, add, witness) {                                   // Zeugen nötig? Dann muss eine Streife in der Nähe sein oder Pech
  if (witness && !G.stars && Math.random() > .45 && !cars.some(c => c.role === 'cop' && Math.hypot(c.x - pos().x, c.z - pos().z) < 45)) return;
  const n = clamp(Math.max(min, G.stars + add), 0, 5); if (n > G.stars) { G.stars = n; copT = Math.min(copT, 1); Snd.tune([330, 440, 330], .12, .15); } G.unseen = 0;
}
const inBank = (o = pos()) => banks.find(b => o.x > b.cx - 14 && o.x < b.cx + 14 && o.z > b.z0 && o.z < b.z1 + .4);
function police(dt) {
  const p = pos(), bk = inBank(), T0 = bk ? { x: bk.cx, z: bk.z1 + 14, vx: 0, vz: 0 } : { x: p.x, z: p.z, vx: me.car?.vx || 0, vz: me.car?.vz || 0 }; visible = false; let sir = 0, near = false;
  if (G.stars) {
    copT -= dt; const want = Math.min([0, 2, 3, 5, 6, 8][G.stars], TOUCH ? 5 : 8), have = cars.filter(c => c.role === 'cop' && c.alarm).length;
    if (copT <= 0 && have + cops.length / 2 < want) { copT = 2.2; const s = roadSpot(75, 150); if (s) addCar(G.stars > 3 && Math.random() < .5 ? 'sek' : 'polizei', s.x, s.z, s.h, { nav: s.nav, role: 'cop', alarm: true }); }
  }
  for (const c of cars) {
    if (c.role !== 'cop') continue; const d = Math.hypot(c.x - T0.x, c.z - T0.z);
    if (!G.stars) { c.alarm = false; route(c, dt, 11, 5.5, wander, true); continue; }
    if (!c.alarm) { if (d < 110) c.alarm = true; else { route(c, dt, 11, 5.5, wander, true); continue; } }
    if (c.hp <= 0) { c.role = null; c.alarm = false; continue; }
    const los = d < 85 && sees(c.x, c.z, T0.x, T0.z); if (los) visible = true; sir = Math.max(sir, 1 - d / 130);
    const slow = !me.car || spd(me.car) < 2.5; if (me.car && d < 7.5 && slow) near = true;
    if (slow && d < (bk ? 24 : 15) && los && spd(c) < 7) { spawnCop(c); c.role = null; c.alarm = true; c.empty = true; c.vx *= .3; c.vz *= .3; continue; }
    if (los && d < 60) { c.nav = null; const lead = clamp(d / 30, 0, 1); steerTo(c, dt, T0.x + T0.vx * lead, T0.z + T0.vz * lead, slow ? clamp(d * .9 - 5, 0, 26) : Math.min(c.s.top * (.72 + G.stars * .06), Math.hypot(T0.vx, T0.vz) + 6 + d * .35)); }
    else { c.nav ||= snapNav(c.x, c.z, T0.x, T0.z); route(c, dt, 24 + G.stars * 2.4, 10.5, chase(T0.x, T0.z)); }
  }
  for (const k of [...cops]) {
    const d = Math.hypot(k.x - p.x, k.z - p.z); if (d > 110 || !G.stars && (k.out -= dt) < 0) { scene.remove(k.m.g); cops.splice(cops.indexOf(k), 1); continue; }
    if (k.down > 0) tumble(k, dt);
    else {
      let tx = p.x, tz = p.z, v = G.stars ? 5.7 + G.stars * .17 : 0; const kb = inBank(k); if (G.stars && d < 70 && sees(k.x, k.z, p.x, p.z)) visible = true;
      if (bk && !kb) { tx = bk.cx; tz = Math.abs(k.x - bk.cx) > 1.6 ? bk.z1 + 3 : bk.z1 - 3; } else if (bk && Math.sign(k.z - bk.z0 - 9) !== Math.sign(p.z - bk.z0 - 9) && Math.abs(k.x - bk.cx) > 1.2) { tx = bk.cx; tz = bk.z0 + 11.5; } else if (kb && !bk) { tx = kb.cx; tz = Math.abs(k.x - kb.cx) > 1.6 ? kb.z1 - 2 : kb.z1 + 4; }
      const dx = tx - k.x, dz = tz - k.z, l = Math.hypot(dx, dz) || 1; if (l < 1) v = 0; k.h += wrap(Math.atan2(dx, dz) - k.h) * Math.min(1, dt * 10); k.x += dx / l * v * dt; k.z += dz / l * v * dt; k.y = groundY(k.x, k.z); pushOut(k, .35); walkAnim(k.m, v, dt);
      if (G.stars && d < (me.car ? 3.4 : 1.7) && (!me.car || spd(me.car) < 3)) near = true; carVsPed(k, c => { knock(k, c); if (c === me.car) crime(2, 1); });
    }
    k.m.g.position.set(k.x, k.y, k.z); k.m.g.rotation.y = k.h;
  }
  helicopter(dt); Snd.sirenAt(G.on ? sir : 0, G.t);
  if (G.stars) { G.unseen = visible ? 0 : G.unseen + dt; if (G.unseen > 9 + G.stars * 3) { G.stars = 0; G.unseen = 0; toast('Abgehängt! Die Polizei hat dich verloren.'); Snd.tune([392, 523, 659]); } }
  G.bust = clamp(G.bust + (near && G.stars ? dt / (me.car ? 2.6 : 1.1) : -dt * .8), 0, 1); if (G.bust >= 1) lose('Erwischt!', G.loot ? 'Die Beute ist weg, und du zahlst eine Strafe.' : 'Du zahlst eine Strafe und darfst gehen.');
}
function spawnCop(c) { if (cops.length > 7) return; const k = { x: c.x + Math.cos(c.h) * 1.7, z: c.z - Math.sin(c.h) * 1.7, y: 0, h: c.h, down: 0, out: 6, m: pedModel({ kind: 'cop', shirt: 0x1d2f52, pants: 0x14213d }) }; pushOut(k, .35); scene.add(k.m.g); cops.push(k); Snd.door(); }
function helicopter(dt) {
  const p = pos(); if (!heli) {
    const b = new Batch, e = new T.SphereGeometry(1.3, 16, 12); e.scale(1, 1, 1.75); b.geo(e, 0x0a4da3); b.box(0, .1, -3.8, .35, .45, 4.4, 0xf1f3f4); b.box(0, .2, -5.8, .12, 1.4, .8, 0x0a4da3); const w = new T.SphereGeometry(1.15, 14, 10); w.scale(1, .85, 1.3); b.geo(w, 0x1c2a36, 0, .16, 1); for (const d of [-1, 1]) b.box(d, -1.75, 0, .1, .1, 3.6, 0x333333); b.box(0, 1.2, 0, .2, .6, .2, 0x333333);
    const g = new T.Group; g.add(new T.Mesh(b.build(), M.plain)); const r = new T.Mesh(new T.BoxGeometry(10, .05, .3), new T.MeshBasicMaterial({ color: 0x222222 })); r.position.y = 1.8; g.add(r); const s = new T.Mesh(blobGeo, new T.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); s.scale.setScalar(16); scene.add(g, s); heli = { g, r, s, x: 0, z: 0, y: 90, vx: 0, vz: 0, on: false };
  }
  const h = heli, act = G.stars >= 4; if (act && !h.on) { h.on = true; h.x = p.x - 150; h.z = p.z - 120; h.y = 90; } if (!act && h.on && h.y > 88) h.on = false; h.g.visible = h.on; h.s.visible = h.on && act; if (!h.on) return;
  const dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz) || 1, v = act ? Math.min(29, d * 1.3) : 12; h.vx = lerp(h.vx, dx / d * v, dt * 1.2); h.vz = lerp(h.vz, dz / d * v, dt * 1.2); h.x += h.vx * dt; h.z += h.vz * dt; h.y = lerp(h.y, act ? 46 : 100, dt * .5);
  if (d < 24 && act && !inBank()) visible = true; h.g.position.set(h.x, h.y, h.z); h.g.rotation.set(.12, Math.atan2(h.vx, h.vz), 0); h.r.rotation.y += dt * 32; const k = clamp(20 / d, 0, 1); h.s.position.set(h.x + dx * k, .25, h.z + dz * k);
}

/* ---------- Spieler ---------- */
let hot = null, act = null, out = false;
function nearCar() { let b = null, bd = 4.2; for (const c of cars) { const d = Math.hypot(c.x - me.x, c.z - me.z); if (d < bd) { bd = d; b = c; } } return b; }
function tryCar() { const c = nearCar(); if (!c || me.down || out) return; if (c.locked) { if (!hot) { hot = { c, t: 0 }; toast('Du schließt den Wagen kurz …', 1.5); } return; } enter(c); }
function enter(c) {
  if (c.role) { const s = { x: c.x + Math.cos(c.h) * 1.9, z: c.z - Math.sin(c.h) * 1.9 }; if (c.role === 'cop') { spawnCop(c); crime(2, 1); } else { const p = freePed(s.x, s.z, 9); p.down = 1.6; p.kx = Math.cos(c.h) * 3; p.kz = -Math.sin(c.h) * 3; p.ky = 2; peds.push(p); for (const o of peds) if (Math.hypot(o.x - c.x, o.z - c.z) < 16) o.fear = Math.max(o.fear, 6); crime(1, 0, true); } }
  else if (c.locked && Math.random() < .3) { crime(1, 0); toast('Die Alarmanlage geht los!', 2); }
  if (c.empty) crime(2, 0); if (c.spot) { c.spot.gone = G.t + 240; c.spot.car = null; c.spot = null; } c.locked = false; c.alarm = false; c.empty = false; c.role = 'me'; me.car = c; me.m.g.visible = false; Snd.door(); hot = null; look.idle = 9; look.yaw = c.h; buttons();
}
function leaveCar() {
  const c = me.car; if (!c) return; if (spd(c) > 9) return toast('Zu schnell zum Aussteigen', 1.2);
  for (const s of [1, -1]) { const o = { x: c.x + Math.cos(c.h) * 1.75 * s, z: c.z - Math.sin(c.h) * 1.75 * s }, q = { ...o }; if (!pushOut(o, .4) || s < 0) { me.x = o.x; me.z = o.z; break; } me.x = q.x; me.z = q.z; }
  me.h = c.h; me.y = groundY(me.x, me.z); me.vy = 0; me.car = null; c.role = null; c.braking = false; me.m.g.visible = true; Snd.door(); Snd.engine(-1, 0, 0, 0); look.yaw = c.h; buttons();
}
function lose(t, s) {
  if (out) return; out = true; dialEnd(); hot = null; const f = $('#fade'); f.children[0].textContent = t; f.children[1].textContent = s; f.style.opacity = 1; Snd.tune([330, 277, 220, 165], .2);
  setTimeout(() => {
    if (me.car) { const c = me.car; me.car = null; dropCar(c); } G.cash -= Math.min(G.cash * .12, 8000); G.loot = 0; G.stars = 0; G.bust = 0; G.unseen = 0; me.hp = 100; me.down = 0; me.x = 128; me.z = 137; me.y = .14; me.h = 0; me.m.g.visible = true; me.m.rig.rotation.x = 0; look.yaw = 0;
    for (const k of cops) scene.remove(k.m.g); cops.length = 0; for (const c of [...cars]) if (c.s.police) dropCar(c); homeCar(); traffic(true); buttons(); save(); f.style.opacity = 0; out = false;
  }, 2600);
}
function homeCar() { if (cars.some(c => c.keep)) return; const g = G.garage; if (g && SPECS[g.type]) { const c = addCar(g.type, 112, 139, 0, { color: g.color, up: g.up, keep: true }); void c; } }
function stepMe(dt) {
  const c = me.car;
  if (c) {
    const kx = (K.KeyA ? 1 : 0) - (K.KeyD ? 1 : 0), st = clamp(kx - J.x * 1.15 - Pad.x * Math.abs(Pad.x) ** .35 * Store.set.steer / 100, -1, 1), dead = c.hp <= 0 || out, thr = dead ? 0 : clamp((K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0) + Pad.gas - Pad.brk, -1, 1), hand = !!K.Space, nit = K.ShiftLeft && c.nitro > .02 && thr > 0; c.nitro = clamp(c.nitro + (nit ? -dt * .3 : dt * .045), 0, 1);
    for (let i = 0; i < 2; i++) drive(c, dt / 2, thr, st, hand, nit); me.x = c.x; me.z = c.z; me.y = 0; me.h = c.h; const v = Math.abs(fwd(c));
    const sk = c.slip > 4.5 || hand && v > 5 || thr > 0 && v < 6 && c.s.acc > 16; if (sk && v > 1) for (const d of [-1, 1]) { const x = c.x - Math.sin(c.h) * c.s.wb / 2 + Math.cos(c.h) * d * .75, z = c.z - Math.cos(c.h) * c.s.wb / 2 - Math.sin(c.h) * d * .75; skidAt(x, z, Math.atan2(c.vx, c.vz), Math.max(.4, spd(c) * dt * 1.4)); if (Math.random() < .35) puff(x, .3, z, 0xdddddd, 1.1, .8, .6); }
    if (nit) for (const d of [-1, 1]) puff(c.x - Math.sin(c.h) * c.s.L / 2 + Math.cos(c.h) * d * .5, .4, c.z - Math.cos(c.h) * c.s.L / 2 - Math.sin(c.h) * d * .5, 0x4cc9f0, .5, .18, 0, 0);
    const gear = [0, 9, 18, 28, 40, 55, 99], gi = gear.findIndex((g, i) => v < gear[i + 1]), rpm = .25 + .75 * clamp((v - gear[gi]) / (gear[gi + 1] - gear[gi]), 0, 1); Snd.engine(dead ? -1 : v < 1 && !thr ? .12 : rpm, thr > 0 ? 1 : 0, v * 3.6, sk && v > 3 ? 1 : 0); if (Snd.c) Snd.set(Snd.horn.g.gain, K.KeyH ? .16 : 0, .01); if (K.KeyH) for (const p of peds) if (Math.hypot(p.x - c.x, p.z - c.z) < 14) p.fear = Math.max(p.fear, 2);
    if (c.hp <= 0 && !c.dead) { c.dead = true; toast('Motor kaputt! Such dir einen neuen Wagen.'); } Snd.play = true; return;
  }
  Snd.play = false; if (me.hp < 100 && !me.down) me.hp = Math.min(100, me.hp + dt * 2);
  if (me.down > 0) { tumble(me, dt); hot = null; if (me.down <= 0) me.m.rig.rotation.x = 0; }
  else if (!out) {
    let f = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0) - J.y - Pad.y, s = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + J.x + Pad.x; const l = Math.hypot(f, s), mv = l > .15 && !dial; let v = 0;
    if (mv) { const a = camYaw + Math.atan2(-s, f); v = (K.ShiftLeft ? 7.4 : 4.4) * Math.min(1, l); me.h += wrap(a - me.h) * Math.min(1, dt * 12); me.x += Math.sin(a) * v * dt; me.z += Math.cos(a) * v * dt; if (hot) { hot = null; } }
    me.v = v; const g = groundY(me.x, me.z); me.vy -= 14 * dt; me.y += me.vy * dt; if (me.y <= g) { me.y = g; me.vy = 0; } pushOut(me, .35); walkAnim(me.m, v, dt); if (me.y > g + .1) { me.m.ll.rotation.x = .5; me.m.lr.rotation.x = -.5; }
    if (hot) { hot.t += dt; me.m.al.rotation.x = me.m.ar.rotation.x = -1.2; if (hot.t > 1.6) enter(hot.c); }
    carVsPed(me, c => { if (me.down > 0) return; me.hp -= spd(c) * 2; knock(me, c); if (me.hp <= 0) lose('Krankenhaus', 'Das hat wehgetan. Die Behandlung kostet Geld.'); });
  }
  if (!me.car) { me.m.g.position.set(me.x, me.y, me.z); me.m.g.rotation.y = me.h; }
}

/* ---------- Banküberfall ---------- */
let dial = null;
for (const b of banks) { b.clerks = [[-8, 0], [8, 0], [-4, 6.5]].map(([x, z], i) => { const m = pedModel({ shirt: i < 2 ? 0x1d3557 : 0xe9c46a }); m.g.position.set(b.cx + x, .18, b.z0 + 13 + z); m.g.rotation.y = i < 2 ? 0 : 2; scene.add(m.g); return m; }); }
function dialStart(b) { dial = { b, a: 0, dir: 1, sp: 2.5, n: 0, need: 3 + (b.id > 0 ? 1 : 0) + (b.id > 1 ? 1 : 0), w: .42 - b.id * .06, t: 1 + Math.random() * 4, bad: 0 }; $('#safe').hidden = false; document.exitPointerLock?.(); }
function dialEnd() { dial = null; $('#safe').hidden = true; }
function dialHit() {
  const d = dial, e = Math.abs(wrap(d.a - d.t)); if (e < d.w) { d.n++; d.dir *= -1; d.sp += .45; d.t = d.a + d.dir * (1.8 + Math.random() * 2.6); Snd.tune([700 + d.n * 160], 0, .25); Pad.rumble(.5, 90); if (d.n >= d.need) { const b = d.b; dialEnd(); b.open = true; b.wall.off = true; b.alarm = 60; crime(b.stars - 1, 0); toast('Der Tresor ist offen! Stopf den Rucksack voll.'); Snd.tune([523, 659, 784, 1047]); } }
  else { d.bad = .35; Snd.tune([140, 110], .08, .3); if (d.n) d.n--; if (Math.random() < .5) { d.b.alarm = 60; crime(1, 1); toast('Stiller Alarm ausgelöst!', 1.6); } }
}
$('#dial').onpointerdown = () => dial && dialHit(); $('#nosafe').onclick = dialEnd;
function dialDraw(dt) {
  txt($('#safe kbd'), Pad.used && Pad.gp ? Pad.name(Pad.btn('KeyE')) : 'E');
  const d = dial; d.a += d.dir * d.sp * dt; d.bad -= dt; const g = $('#dial').getContext('2d'), A = a => a - Math.PI / 2; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 330, 330); g.translate(165, 165);
  const c = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); }; c(162, '#5b646b'); c(154, '#c3ccd3'); c(142, d.bad > 0 ? '#c1121f' : '#1b2025');
  g.strokeStyle = '#f6c500'; g.lineWidth = 34; g.beginPath(); g.arc(0, 0, 122, A(d.t - d.w), A(d.t + d.w)); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = i % 5 ? 132 : 122; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * 140, Math.sin(a) * 140); g.stroke(); }
  g.save(); g.rotate(d.a); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-7, 0); g.lineTo(0, -138); g.lineTo(7, 0); g.fill(); g.restore(); c(62, '#c3ccd3'); c(54, '#8f9aa3');
  for (let i = 0; i < d.need; i++) { g.fillStyle = i < d.n ? '#f6c500' : '#2b3238'; g.beginPath(); g.arc((i - (d.need - 1) / 2) * 19, 0, 7, 0, 7); g.fill(); }
}
function stepBanks(dt) {
  const q = pos(), ins = inBank(); let bell = 0;
  for (const b of banks) {
    b.roof.visible = b !== ins; b.door.rotation.y = lerp(b.door.rotation.y, b.open ? 1.9 : 0, dt * 2.5); if (b.alarm > 0) { b.alarm -= dt; bell = Math.max(bell, 1 - Math.hypot(q.x - b.cx, q.z - b.z1) / 90); }
    const hot = b.open || dial?.b === b || b.alarm > 0; if (b === ins || hot) for (const m of b.clerks) if (hot) handsUp(m); else walkAnim(m, 0, dt);
    if (b.open) {
      if (ins === b && !me.car && b.left > 0 && Math.hypot(me.x - b.mx, me.z - b.mz) < 3.1) { const n = Math.min(b.left, b.max * dt / 9); b.left -= n; G.loot += n; b.took = 1; if (G.t % .12 < dt) Snd.tune([1400], 0, .06); if (b.left <= 0) toast('Alles leer! Raus hier und zum Versteck!'); else if (b.left < b.max / 2) crime(b.stars, 0); }
      b.cash.children.forEach((m, i) => m.visible = i < b.left / b.max * 26);
      if (b.took && !b.count && ins !== b) { b.count = 1; G.robbed++; if (!G.set.includes(b.id)) G.set.push(b.id); b.cool = G.t + 200; save(); }
      if (b.count && G.t > b.cool && Math.hypot(q.x - b.cx, q.z - b.z1) > 70) { b.open = false; b.wall.off = false; b.left = b.max; b.count = b.took = 0; b.cash.children.forEach(m => m.visible = true); }
    }
  }
  if (Snd.c) Snd.set(Snd.bell.g.gain, bell > 0 && G.t % .14 < .07 ? bell * .07 : 0, .004);
}

/* ---------- Orte, Aufträge ---------- */
const GOALS = [
  ['Besorg dir einen Wagen', TOUCH ? 'Geh zum gelben Pfeil und tippe auf „Auto“.' : 'Geh zum gelben Pfeil und steig mit F ein.', () => cars.includes(show) ? show : null, () => me.car],
  ['Verkauf ein Auto', 'Fahr es zum Schrottplatz. Auf der Karte: €.', () => places.scrap, () => G.sold > 0],
  ['Überfall die Sparbank Nord', 'Geh rein, knack den Tresor, pack das Geld ein.', () => banks[0], () => G.loot > 0 || G.robbed > 0],
  ['Bring die Beute ins Versteck', 'Häng erst die Polizei ab. Neuer Lack hilft auch.', () => places.home, () => G.robbed > 0 && !G.loot],
  ['Tune deinen Wagen', 'Bei Tuning Krause gibt es Motor, Reifen und Panzerung.', () => places.tune, () => cars.some(c => c.up.m + c.up.g + c.up.a > 0)],
  ['Überfall alle drei Banken', 'Jede hat einen schwereren Tresor.', () => banks.find(b => !G.set.includes(b.id)), () => G.set.length > 2 && !G.loot],
  ['Werde der Boss von Blechstadt', 'Sammle 500.000 € auf dem Konto.', () => null, () => G.cash >= 5e5],
];
const marks = Object.values(places).map(p => { const m = new T.Mesh(new T.CylinderGeometry(3.6, 3.6, 2.4, 32, 1, true), new T.MeshBasicMaterial({ color: { home: 0xf6c500, tune: 0xf72585, scrap: 0xff7b00, paint: 0x2ec4b6 }[p.key], transparent: true, opacity: .38, side: T.DoubleSide, depthWrite: false, fog: false })); m.position.set(p.x, 1.3, p.z); scene.add(m); return m; });
const arrow = new T.Mesh(new T.ConeGeometry(.9, 2, 4), new T.MeshBasicMaterial({ color: 0xf6c500, fog: false })); arrow.rotation.x = Math.PI; scene.add(arrow);
const target = () => G.loot > 0 ? places.home : G.goal < GOALS.length ? GOALS[G.goal][2]() : null;
function value(c) { return Math.round((c.s.val * (.35 + c.hp / 154) * (c.type === G.order ? 2 : 1) + (c.up.m + c.up.g + c.up.a) * 1200) / 50) * 50; }
function stepPlaces() {
  act = null; const p = pos(), c = me.car, at = k => Math.hypot(p.x - places[k].x, p.z - places[k].z) < 4.4, b = inBank();
  if (at('home')) {
    if (G.loot > 0) { if (G.stars) act = { t: 'Erst die Polizei abhängen, dann abliefern' }; else { G.cash += G.loot; toast(`${eur(G.loot)} in Sicherheit gebracht!`, 4); G.loot = 0; Snd.tune([523, 659, 784, 1047, 1319]); save(); } }
    else if (!G.stars) act = c ? { t: 'Wagen in die Garage stellen', fn() { for (const o of cars) o.keep = false; c.keep = true; G.garage = { type: c.type, color: c.color, up: { ...c.up } }; save(); toast('Gespeichert. Der Wagen steht ab jetzt immer hier.'); Snd.tune([523, 784]); } } : { t: 'Ausruhen (6 Stunden)', fn() { G.hour = (G.hour + 6) % 24; me.hp = 100; toast('Gut geschlafen.', 1.5); } };
  } else if (at('scrap')) act = !c ? { t: `Gesucht: ${SPECS[G.order].name}, doppelter Preis` } : G.stars ? { t: 'Mit Polizei im Nacken kauft hier keiner' } : { t: `${c.s.name} verkaufen: ${eur(value(c))}${c.type === G.order ? ' (gesucht!)' : ''}`, fn() { const v = value(c); if (c.keep) G.garage = null; leaveCar(); if (me.car) return; dropCar(c); G.cash += v; G.sold++; G.order = pick(['wolf', 'bayro', 'zuffen', 'toro', 'kasten', 'pritsche', 'bulli'].filter(t => t !== G.order)); toast(`${eur(v)} bar auf die Hand. Als Nächstes gesucht: ${SPECS[G.order].name}`, 4); Snd.tune([784, 1047]); save(); } };
  else if (at('paint') && c) act = c.s.police ? { t: 'Einen Streifenwagen lackieren wir nicht' } : { t: 'Neu lackieren und reparieren: 400 €', fn() { if (G.cash < 400) return toast('Dafür fehlt dir das Geld.', 1.5); if (G.stars && cars.some(o => o.alarm && o.role === 'cop' && Math.hypot(o.x - c.x, o.z - c.z) < 45 && sees(o.x, o.z, c.x, c.z))) return toast('Die Polizei schaut zu! Häng sie erst ab.'); G.cash -= 400; const l = c.s.cols.filter(k => k !== c.color); c.color = pick(l.length ? l : [0x2a9d8f, 0x3a3f45]); c.mv.paint.material = paintMat(c.color); c.hp = 100; c.dead = false; if (G.stars) toast('Neue Farbe, keiner erkennt dich!'); else toast('Wie neu!', 1.5); G.stars = 0; if (c.keep && G.garage) G.garage.color = c.color; Snd.noise(.8, 5000, .3); save(); } };
  else if (at('tune') && c) act = { t: 'Tuning ansehen', fn: tuneMenu };
  else if (b && !me.car && !b.open && !dial && Math.hypot(me.x - b.vx, me.z - b.vz) < 3) act = { t: 'Tresor knacken', fn: () => dialStart(b) };
  if (dial && Math.hypot(me.x - dial.b.vx, me.z - dial.b.vz) > 4) dialEnd();
  if (G.goal < GOALS.length && GOALS[G.goal][3]()) { G.goal++; Snd.tune([659, 784, 988]); save(); if (G.goal >= GOALS.length) toast('Du bist der Boss von Blechstadt!', 6); }
}
function tuneMenu() {
  const c = me.car; if (!c) return; const r = (k, n, base) => { const l = c.up[k], p = base * (l + 1); return [`${n}, Stufe ${l} von 3`, l > 2 ? 'voll' : eur(p), () => { G.cash -= p; c.up[k]++; if (c.keep && G.garage) G.garage.up = { ...c.up }; Snd.tune([440, 660]); save(); tuneMenu(); }, l > 2 || G.cash < p]; };
  menu('Tuning Krause', [r('m', 'Motor', 3000), r('g', 'Sportreifen', 2000), r('a', 'Panzerung', 2500), ['Zurück auf die Straße', '', closeMenu]], `${c.s.name}. Du hast ${eur(G.cash)}.`, closeMenu);
}

/* ---------- Karte ---------- */
const MS = 1.1, mapImg = document.createElement('canvas'); mapImg.width = mapImg.height = (W + 80) * MS;
{ const g = mapImg.getContext('2d'); g.scale(MS, MS); g.translate(40, 40); g.fillStyle = '#3f86a8'; g.fillRect(-40, -40, W + 80, W + 80); g.fillStyle = '#cfcabd'; g.fillRect(-17, -17, W + 34, W + 34); g.fillStyle = '#6a6d72'; for (let i = 0; i <= N; i++) { g.fillRect(i * P - 8, -8, 16, W + 16); g.fillRect(-8, i * P - 8, W + 16, 16); } for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (PLAN[j][i] === 's') { g.fillStyle = '#7fae55'; g.fillRect(i * P + 12, j * P + 12, 56, 56); } g.fillStyle = '#a79f90'; for (const l of Object.values(cells)) for (const c of l) if (c.h > 5.2) g.fillRect(c.x0, c.z0, c.x1 - c.x0, c.z1 - c.z0); }
const mg = $('#map').getContext('2d');
function drawMap() {
  const p = pos(), S = 352, a = camYaw + Math.PI, z = me.car ? 1.35 : 1.8, co = Math.cos(a), si = Math.sin(a); mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = '#3f86a8'; mg.fillRect(0, 0, S, S); mg.translate(S / 2, S / 2); mg.scale(z, z); mg.rotate(a); mg.translate(-p.x, -p.z); mg.drawImage(mapImg, -40, -40, W + 80, W + 80); mg.setTransform(1, 0, 0, 1, 0, 0);
  const at = (x, y, edge) => { const dx = (x - p.x) * z, dz = (y - p.z) * z; let u = dx * co - dz * si, v = dx * si + dz * co; const l = Math.hypot(u, v), m = S / 2 - 24; if (l > m) { if (!edge) return null; u *= m / l; v *= m / l; } return [S / 2 + u, S / 2 + v]; };
  const dot = (q, r, f) => { if (!q) return; mg.fillStyle = f; mg.beginPath(); mg.arc(q[0], q[1], r, 0, 7); mg.fill(); }, tag = (o, t, f, ink = '#fff') => { const q = at(o.x, o.z, true); dot(q, 17, '#fff'); dot(q, 15, f); mg.fillStyle = ink; mg.font = '800 21px "Barlow Condensed",Arial'; mg.textAlign = 'center'; mg.textBaseline = 'middle'; mg.fillText(t, q[0], q[1] + 1); };
  for (const c of cars) if (c.role === 'cop' && c.alarm) dot(at(c.x, c.z, true), 8, G.t % .5 < .25 ? '#e63946' : '#1d6ff2'); for (const c of cops) dot(at(c.x, c.z), 5, '#1d6ff2');
  tag(places.paint, 'L', '#1b998b'); tag(places.tune, 'T', '#b5179e'); tag(places.scrap, '€', '#c4581b'); for (const b of banks) tag(b, 'B', b.count ? '#777' : '#0a4da3'); tag(places.home, 'V', '#f6c500', '#111');
  const t = target(); if (t) { const q = at(t.x, t.z, true); mg.strokeStyle = '#f6c500'; mg.lineWidth = 5; mg.beginPath(); mg.arc(q[0], q[1], 20 + Math.sin(G.t * 6) * 2.5, 0, 7); mg.stroke(); }
  mg.translate(S / 2, S / 2); mg.rotate(a - (me.car ? me.car.h : me.h) + Math.PI); mg.fillStyle = '#fff'; mg.strokeStyle = '#111'; mg.lineWidth = 3; mg.beginPath(); mg.moveTo(0, -16); mg.lineTo(11, 12); mg.lineTo(0, 6); mg.lineTo(-11, 12); mg.closePath(); mg.fill(); mg.stroke();
}
const txt = (e, t) => { if (e._t !== t) e.textContent = e._t = t; }, starE = [...document.querySelectorAll('#stars i')], speedB = $('#speed b'), kb = (k, t) => (!k ? '' : Pad.used && Pad.gp ? Pad.name(Pad.btn(k === 'E' ? 'KeyE' : 'KeyF')) : TOUCH ? '' : k) + '|' + t;
let promptS = '';
function hud(dt) {
  toastT -= dt; if (toastT < 0) $('#toast').style.opacity = 0; const c = me.car, g = GOALS[G.goal]; $('#goal').hidden = !g; if (g) { const l = G.loot > 0 && G.goal !== 2 ? GOALS[3] : g; txt($('#goal b'), l[0]); txt($('#goal span'), padUI && l === GOALS[0] ? `Geh zum gelben Pfeil und drück ${Pad.name(Pad.btn('KeyF'))}.` : l[1]); }
  starE.forEach((e, i) => e.classList.toggle('on', i < G.stars)); $('#stars').classList.toggle('lost', G.stars > 0 && G.unseen > .8); txt($('#cash'), eur(G.cash)); $('#loot').hidden = !G.loot; if (G.loot) txt($('#loot'), 'Beute ' + eur(G.loot)); $('#hp i').style.width = me.hp + '%'; $('#bust').hidden = G.bust < .15;
  $('#speed').hidden = $('#car').hidden = !c; if (c) { txt(speedB, String(Math.round(Math.abs(fwd(c)) * 4.2))); txt($('#car b'), c.s.name); txt($('#radio'), Snd.names[Snd.station]); const b = document.querySelectorAll('#car .bar i'); b[0].style.width = c.hp + '%'; b[1].style.width = c.nitro * 100 + '%'; }
  const L = []; if (act && !dial) L.push(kb(act.fn ? 'E' : '', act.t)); if (!c && !dial && !hot && !me.down) { const n = nearCar(); if (n) L.push(kb('F', `${n.s.name} ${n.locked ? 'knacken' : n.role ? 'klauen' : 'einsteigen'}`)); } if (hot) L.push('HOLD');
  const s = L.join('#'); if (s !== promptS) { promptS = s; const p = $('#prompt'); p.textContent = ''; for (const l of L) { const d = document.createElement('div'); if (l === 'HOLD') { d.id = 'hold'; d.append(document.createElement('i')); } else { const [k, t] = l.split('|'); if (k) { const b = document.createElement('kbd'); b.textContent = k; d.append(b); } d.append(t); } p.append(d); } } if (hot) $('#hold i').style.width = hot.t / 1.6 * 100 + '%';
  drawMap();
}

/* ---------- Kamera ---------- */
let camYaw = 0; const cp = new T.Vector3, ct = new T.Vector3, v3 = new T.Vector3;
function camera(dt, snap) {
  look.idle += dt; const c = me.car, b = !c && inBank(); let dist, tx = me.x, ty = me.y + 1.55, tz = me.z, pitch = look.pitch;
  if (c) { const s = spd(c); if (look.idle > 1.4) { const back = fwd(c) < -3; look.yaw += wrap(c.h + (back ? Math.PI : 0) - look.yaw) * Math.min(1, dt * 3.4); look.pitch = lerp(look.pitch, .24, dt * 2); } dist = 5.1 + c.s.L * .42 + s * .05; ty = 1.25 + c.s.H * .25; }
  else { dist = 4.6; if (me.v > 1 && look.idle > 1.5 && Math.abs(wrap(me.h - look.yaw)) < 2.2) look.yaw += wrap(me.h - look.yaw) * dt * (TOUCH ? 1.5 : .8); }
  camYaw = look.yaw; if (b) { look.yaw += wrap(Math.PI - look.yaw) * Math.min(1, dt * 5); pitch = .98; dist = 14; }
  const cy = Math.cos(pitch), dx = -Math.sin(look.yaw) * cy, dz = -Math.cos(look.yaw) * cy, dy = Math.sin(pitch); let d = dist;
  if (!b) for (let a = .6; a < dist + .4; a += .35) if (blocked(tx + dx * a, tz + dz * a, ty + dy * a)) { d = Math.max(.9, a - .5); break; }
  v3.set(tx + dx * d, Math.max(.45, ty + dy * d), tz + dz * d); ct.set(tx, ty, tz); const q = snap ? 1 : 1 - Math.exp(-dt * (b ? 6 : 22)); cp.lerp(v3, q); if (shake > 0 && !calm) { shake = Math.max(0, shake - dt * 1.6); cp.x += (Math.random() - .5) * shake * .5; cp.y += (Math.random() - .5) * shake * .5; }
  cam.position.copy(cp); cam.lookAt(ct); const fov = 62 + (c ? clamp(spd(c) * .32, 0, 20) : 0); if (Math.abs(cam.fov - fov) > .1) { cam.fov = lerp(cam.fov, fov, .08); cam.updateProjectionMatrix(); }
}

/* ---------- Hauptschleife ---------- */
const spot = new T.SpotLight(0xfff0d0, 0, 55, .5, .6, 1.1); scene.add(spot, spot.target);
let last = 0, spawnT = 0, fpsT = 0, fpsN = 0;
function tick(dt) {
  G.t += dt; G.play += dt; G.hour = (G.hour + dt / 26) % 24; if ((saveT -= dt) < 0) { saveT = 30; save(); } stepLights(dt); stepMe(dt);
  for (const c of [...cars]) { if (c === me.car || c.role === 'cop') continue; if (c.role === 'npc') { if (c.hp <= 0) { c.role = null; continue; } c.shy = Math.max(0, (c.shy || 0) - dt); route(c, dt, c.shy ? 17 : 11.5, 5.5, wander, !c.shy); } else if (spd(c) > .05) drive(c, dt, 0, 0, true); }
  police(dt); carHits(); stepPeds(dt); for (const c of cars) place(c, dt); stepBanks(dt); stepPlaces(); if ((spawnT -= dt) < 0) { spawnT = .7; traffic(); }
  for (const p of puffs) if (p.l > 0) { p.l -= dt; const k = 1 - p.l / p.L; p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; p.s.scale.setScalar(p.size * (.5 + k * 1.3)); p.s.material.opacity = (1 - k) * .6; if (p.l <= 0) p.s.visible = false; }
}
function looks(dt) {
  const p = pos(); setTime(G.hour, p.x, p.z); env(G.hour); sky.position.set(cam.position.x, 0, cam.position.z); skyU.time.value += dt; waves.offset.set(skyU.time.value * .012, skyU.time.value * .008); beamMat.opacity = night * .7; CM.head.emissiveIntensity = .3 + night * 2.2; CM.tail.emissiveIntensity = .3 + night; const f = G.t % .4 < .2; CM.blueA.color.set(f ? 0x5aa0ff : 0x0b1e66); CM.blueB.color.set(f ? 0x0b1e66 : 0x5aa0ff);
  const t = target(); arrow.visible = !!t && G.on; if (t) { arrow.position.set(t.x, 7.2 + Math.sin(G.t * 3) * .5, t.z); arrow.rotation.y = G.t * 2; } marks.forEach((m, i) => { m.visible = Math.hypot(m.position.x - cam.position.x, m.position.z - cam.position.z) > 11; m.scale.y = 1 + Math.sin(G.t * 2.4 + i) * .12; }); for (const w of wind) w.rotation.z += dt * .8;
  const c = me.car; spot.intensity = c && c.hp > 0 ? night * 160 : 0; if (c) { const fx = Math.sin(c.h), fz = Math.cos(c.h); spot.position.set(c.x + fx * 1.6, 1.1, c.z + fz * 1.6); spot.target.position.set(c.x + fx * 18, 0, c.z + fz * 18); }
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(raw, .05); last = now; padFrame(dt);
  if (G.on && !G.paused) { tick(dt); if (dial) dialDraw(dt); camera(dt); hud(dt); fpsT += raw; fpsN++; if (fpsT > 3) { const f = fpsN / fpsT; if (f < 40 && raw < .5 && Store.set.quality === 'auto') gfx.slower(); fpsT = fpsN = 0; } }
  else if (!G.on) { G.t += dt; stepLights(dt); const a = calm ? .55 : .55 + Math.sin(G.t * .12) * .5, k = show; const r = innerWidth < 700 ? 9 : 6.6; cam.position.set(k.x + Math.sin(a) * r, 1.9, k.z + Math.cos(a) * r); cam.lookAt(k.x, innerWidth < 700 ? -.6 : .8, k.z); if (innerWidth >= 700) cam.rotateY(.3); if (cam.fov !== 55) { cam.fov = 55; cam.updateProjectionMatrix(); } }
  looks(dt); const c = me.car; gfx.render(dt, G.on && c && !calm ? clamp((spd(c) - 22) / 45, 0, 1) * .11 : 0);
}
/* ---------- Start, Laden, Hauptmenü ---------- */
let show = null;
function showCar() { if (cars.includes(show) && Math.hypot(show.x - 122, show.z - 163) < 2) return; for (const c of [...cars]) if (c !== me.car && Math.hypot(c.x - 122, c.z - 163) < 7) dropCar(c); show = addCar('zuffen', 122, 163, .35, { color: 0xe4572e, locked: true }); }
function world(d) {                                                 // Stadt frisch aufsetzen, dann den Stand d einspielen
  dialEnd(); hot = null; out = false; $('#fade').style.opacity = 0; me.car = null; for (const c of [...cars]) dropCar(c); for (const l of [cops, peds]) { for (const p of l) scene.remove(p.m.g); l.length = 0; } for (const p of spots) p.gone = 0;
  for (const k in FRESH) G[k] = FRESH[k]; G.set = []; for (const k of KEEP) if (d[k] != null) G[k] = d[k]; G.set = [...G.set]; if (!SPECS[G.order]) G.order = 'zuffen';
  for (const b of banks) { b.open = b.wall.off = false; b.left = b.max; b.count = b.took = b.alarm = b.cool = 0; b.door.rotation.y = 0; for (const m of b.cash.children) m.visible = true; }
  Object.assign(me, { x: d.x ?? 128, z: d.z ?? 141, y: .14, h: d.h ?? 0, vy: 0, v: 0, hp: d.hp ?? 100, down: 0 }); me.m.g.visible = true; me.m.rig.rotation.x = 0; me.m.g.position.set(me.x, me.y, me.z);
  const c = d.car; if (c && SPECS[c.type]) { me.car = addCar(c.type, me.x, me.z, me.h, { color: c.color, up: { m: 0, g: 0, a: 0, ...c.up }, hp: Math.max(c.hp ?? 100, 1), nitro: c.nitro ?? 1, keep: c.keep, role: 'me' }); me.m.g.visible = false; } else pushOut(me, .4);
  homeCar(); if (!G.goal && !me.car) showCar(); traffic(true); look.yaw = me.h; look.pitch = .28; look.idle = 9; btMode = '';
}
function begin(n, d) {
  Store.slot = n; world(d); G.on = true; titleOpen = false; $('#title').hidden = true; $('#hud').hidden = false; if (TOUCH) $('#touch').hidden = false; closeMenu(); buttons(); Snd.init(); Snd.c?.resume?.(); camera(0, true);
}
function load(n) { const d = Store.ok(n); if (!d) return; begin(n, d); toast('Willkommen zurück in Blechstadt!'); }
function fresh(n) { begin(n, {}); save(); toast('Da vorne steht ein Zuffen 9X. Der gehört gleich dir.', 4); }
function toTitle() {
  if (G.stars && toTitle.sure !== G.t) { toTitle.sure = G.t; return menu('Zum Hauptmenü?', [['Ja, aufhören', '', () => toTitle()], ['Weiterspielen', '', closeMenu]], 'Auf der Flucht wird nicht gespeichert. Es zählt dein letzter gespeicherter Stand.', closeMenu); }
  save(); G.on = false; Snd.engine(-1, 0, 0, 0); if (Snd.c) for (const x of ['siren', 'horn', 'bell']) Snd.set(Snd[x].g.gain, 0); Snd.play = false; const h = G.hour; world({}); G.hour = h; me.m.g.visible = false; showCar(); $('#hud').hidden = $('#touch').hidden = true; $('#title').hidden = false; closeMenu();
}
world({}); me.m.g.visible = false; showCar(); setTime(G.hour, 120, 140); mainMenu();
Store.changed = () => { if (!G.on && !menuOpen) mainMenu(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && G.on) { save(); if (!G.paused) pause(); } });
requestAnimationFrame(t => { last = t; frame(t); });
window.spiel = { gfx, save, load, fresh, toTitle, stand, G, me, cars, cops, peds, banks, places, K, enter, addCar, tick, look, crime, dialHit, get dial() { return dial; }, get act() { return act; } };   // zum Ausprobieren in der Konsole
}
