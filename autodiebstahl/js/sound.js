// Alle Klänge werden live erzeugt, es gibt keine Audiodateien.
const Snd = {
  station: 0, names: ['Radio aus', 'Neon FM', 'Block 91'],
  init() {
    if (this.c) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.c = new AC, m = this.m = c.createGain(); m.gain.value = this.level(); const comp = c.createDynamicsCompressor(); m.connect(comp).connect(c.destination);
    const nb = this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(m); s.start(); return { g, fl }; };
    this.skid = loop('bandpass', 1500, 5); this.wind = loop('lowpass', 500, 1);
    const g = this.eg = c.createGain(); g.gain.value = 0; const lp = this.elp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.connect(g).connect(m);
    this.eo = [['sawtooth', 1, .5], ['square', .5, .35], ['sawtooth', 1.51, .18]].map(([t, k, v]) => { const o = c.createOscillator(), a = c.createGain(); o.type = t; a.gain.value = v; o.connect(a).connect(lp); o.start(); return { o, k }; });
    const tone = t => { const o = c.createOscillator(), a = c.createGain(); o.type = t; a.gain.value = 0; o.connect(a).connect(m); o.start(); return { o, g: a }; };
    this.siren = tone('triangle'); this.horn = tone('sawtooth'); this.horn.o.frequency.value = 370; this.bell = tone('square'); this.bell.o.frequency.value = 1250;
    this.next = 0; this.step = 0; setInterval(() => this.music(), 60);
  },
  set(p, v, t = .05) { if (this.c) p.setTargetAtTime(v, this.c.currentTime, t); },
  engine(rpm, load, kmh, skid) {
    if (!this.c) return; const off = rpm < 0; rpm = Math.max(0, rpm); const f = 34 + rpm * 105; for (const e of this.eo) this.set(e.o.frequency, f * e.k, .03);
    this.set(this.elp.frequency, 260 + rpm * 900 + load * 700); this.set(this.eg.gain, off ? 0 : .09 + load * .1); this.set(this.skid.g.gain, skid * .3); this.set(this.wind.g.gain, Math.min(.16, kmh / 1500));
  },
  sirenAt(v, t) { if (!this.c) return; this.siren.o.frequency.value = t % 1.5 < .75 ? 440 : 585; this.set(this.siren.g.gain, v * .22); },
  noise(len, f, v) { if (!this.c) return; const c = this.c, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = this.nb; fl.type = 'lowpass'; fl.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(fl).connect(g).connect(this.m); s.start(t, Math.random() * .4, len); },
  note(f, t, len, v, type = 'triangle', lp = 9000) { const c = this.c, o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); l.frequency.value = lp; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(l).connect(g).connect(this.m); o.start(t); o.stop(t + len); return o; },
  tune(a, gap = .09, v = .2) { if (this.c) a.forEach((f, i) => this.note(f, this.c.currentTime + i * gap, .3, v)); },
  crash(p) { this.noise(.12 + p * .4, 700 + p * 2400, .25 + p * .6); }, door() { this.noise(.1, 420, .7); },
  music() {
    const c = this.c; if (!this.station || !this.play || c.state !== 'running') { this.next = 0; return; }
    if (this.next < c.currentTime) this.next = c.currentTime + .05; const A = this.station === 1, beat = 60 / (A ? 112 : 88) / 4;
    while (this.next < c.currentTime + .2) {
      const s = this.step++ % 64, q = s % 16, t = this.next, bar = s >> 4, root = (A ? [55, 43.65, 65.4, 49] : [49, 49, 58.27, 43.65])[bar];
      if (A ? q % 4 === 0 : [0, 7, 10].includes(q)) { const o = this.note(130, t, .22, .5, 'sine'); o.frequency.exponentialRampToValueAtTime(40, t + .12); }
      if (q === 4 || q === 12) this.hit(t, .13, 2500, .2); if (A ? q % 2 : q % 2 === 0) this.hit(t, .035, 9000, .07);
      if (A ? q % 2 === 0 : [0, 3, 7, 10, 14].includes(q)) this.note(root * (q % 8 === 6 ? 2 : 1), t, beat * 2.2, .22, 'sawtooth', A ? 520 : 300);
      const ar = A ? [4, 6, 8, 4.76, 6, 8, 9.5, 8] : [8, 0, 0, 9.51, 0, 8, 0, 6]; if (q % 2 === 0 && ar[q / 2]) this.note(root * ar[q / 2], t, .25, .07, A ? 'square' : 'triangle', 2600);
      this.next += beat;
    }
  },
  hit(t, len, f, v) { const c = this.c, s = c.createBufferSource(), h = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; h.type = 'highpass'; h.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(h).connect(g).connect(this.m); s.start(t, Math.random() * .5, len); },
  level() { return Store.set.vol / 100 * .62; }, mute(m) { if (this.c) this.m.gain.value = m ? 0 : this.level(); },
};
