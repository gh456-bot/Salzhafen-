// Einstellungen und drei Speicherplätze. Lokal im Browser, dazu Abgleich mit dem Konto, wenn verfügbar.
const Store = {
  slot: 1, slots: {}, hold: {}, cloud: null, changed: () => { }, running: () => false,
  def: { quality: 'auto', vol: 80, look: 100, invert: false, dead: 15, steer: 100, vib: true, vibI: false, map: {} },
  read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  init() {
    this.set = { ...this.def, ...this.read('fluchtwagen.settings') }; this.set.map = { ...this.set.map };
    for (const n of [1, 2, 3]) this.slots[n] = this.read('fluchtwagen.slot' + n);
    const old = this.read('fluchtwagen1'); if (old && !this.slots[1]) this.write(1, { ...old, t: 1 });     // Stand aus der ersten Version
    this.sync();
  },
  settings() { this.put('fluchtwagen.settings', this.set); },
  ok(n) { const s = this.slots[n]; return s && !s.del ? s : null; },
  newest() { return [1, 2, 3].filter(n => this.ok(n)).sort((a, b) => this.slots[b].t - this.slots[a].t)[0]; },
  free() { return [1, 2, 3].find(n => !this.ok(n)); },
  write(n, d) { d = JSON.parse(JSON.stringify({ t: Date.now(), ...d })); this.slots[n] = d; const ok = this.put('fluchtwagen.slot' + n, d); this.push(n); return ok || !!this.cloud; },
  remove(n) { this.write(n, { del: true }); },
  busy: {}, again: {},
  async push(n) {
    if (!this.cloud || this.hold[n]) return; if (this.busy[n]) { this.again[n] = true; return; } this.busy[n] = true;
    try { await this.cloud.doc(this.path + '/slot' + n).set(this.slots[n]); } catch (e) { console.warn('Cloud-Speichern fehlgeschlagen', e); }
    this.busy[n] = false; if (this.again[n]) { this.again[n] = false; this.push(n); }
  },
  async sync() {
    try {
      if (!window.claude?.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; this.path = 'data/users/' + id;
      for (const n of [1, 2, 3]) {
        const s = await db.doc(this.path + '/slot' + n).get(); if (s.metadata?.fromCache && !s.exists) { this.hold[n] = true; continue; }
        const c = s.exists ? s.data() : null, l = this.slots[n]; if (!c || l && l.t >= c.t) continue;
        if (this.running() && this.slot === n) { const f = this.free(); if (f) this.slots[f] = JSON.parse(JSON.stringify(c)); else this.hold[n] = true; }   // laufendes Spiel nie überschreiben
        else { this.slots[n] = JSON.parse(JSON.stringify(c)); this.put('fluchtwagen.slot' + n, c); }
      }
      this.cloud = db; for (const n of [1, 2, 3]) if (this.slots[n]) this.push(n); this.changed();
    } catch (e) { console.warn('Kein Cloud-Speicher', e); }
  },
};
Store.init();
