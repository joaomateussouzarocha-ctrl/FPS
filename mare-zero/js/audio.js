// Sons sintetizados com WebAudio, sem arquivos externos.
const Sfx = {
  ctx: null, vol: .6, ear: { x: 0, z: 0, yaw: 0 },
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const c = this.ctx; this.out = c.createGain(); this.out.gain.value = this.vol; const comp = c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination);
    const b = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // mar ao fundo
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = c.createGain(); g.gain.value = .035; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .11; lg.gain.value = .02; l.connect(lg); lg.connect(g.gain); l.start(); s.connect(f); f.connect(g); g.connect(this.out); s.start();
  },
  setVol(v) { this.vol = v; if (this.out) this.out.gain.value = v; },
  bus(pos, gain, reach = 60) {
    if (!this.ctx || this.ctx.state !== 'running') return null;
    const g = this.ctx.createGain(), p = this.ctx.createStereoPanner(); let v = gain;
    if (pos) { const dx = pos.x - this.ear.x, dz = pos.z - this.ear.z, d = Math.hypot(dx, dz); if (d > reach) return null; v *= (1 - d / reach) ** 1.6; if (d > .5) p.pan.value = Math.max(-.85, Math.min(.85, (dx * Math.cos(this.ear.yaw) - dz * Math.sin(this.ear.yaw)) / d)); }
    g.gain.value = v; g.connect(p); p.connect(this.out); return g;
  },
  hiss(pos, gain, dur, freq, type = 'lowpass', reach) {
    const o = this.bus(pos, gain, reach); if (!o) return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(80, freq * .25), t + dur); e.gain.setValueAtTime(1, t); e.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(e); e.connect(o); s.start(t, Math.random()); s.stop(t + dur);
  },
  tone(pos, gain, dur, f0, f1 = f0, type = 'sine', delay = 0, reach) {
    const o = this.bus(pos, gain, reach); if (!o) return; const c = this.ctx, t = c.currentTime + delay, s = c.createOscillator(), e = c.createGain();
    s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + dur); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(1, t + .008); e.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(e); e.connect(o); s.start(t); s.stop(t + dur);
  },
  shot(w, pos) {
    if (w === 'faca') return this.hiss(pos, .25, .12, 3000, 'bandpass', 15);
    const k = { pingo:[.4,.13,3200,190], trovoada:[.65,.24,2300,120], arpeu:[.75,.3,1700,90], siri:[.36,.1,3600,210], ventosul:[.55,.2,2600,140], rajada:[.5,.16,2700,150], albatroz:[.95,.5,1900,75] }[w];
    this.hiss(pos, k[0], k[1], k[2], 'lowpass', 80); this.tone(pos, k[0] * .8, k[1] * .7, k[3], 45, 'triangle', 0, 80);
  },
  step(pos, mine) { this.hiss(mine ? null : pos, mine ? .05 : .3, .07, 700, 'lowpass', 22); },
  hit(head) { this.tone(null, head ? .3 : .16, head ? .16 : .06, head ? 1500 : 900, head ? 2100 : 700, 'triangle'); },
  kill() { [660, 880, 1180].forEach((f, i) => this.tone(null, .16, .16, f, f, 'triangle', i * .06)); },
  click() { this.tone(null, .08, .05, 700, 500, 'square'); }, no() { this.tone(null, .12, .12, 200, 150, 'square'); },
  buy() { this.tone(null, .14, .08, 520, 780, 'triangle'); this.tone(null, .12, .12, 900, 1100, 'triangle', .07); },
  reload(pos, d = 2) { [[.2, 1700, .13], [.56, 1100, .2], [.74, 2600, .14], [.83, 2000, .2]].forEach(([t, f, g]) => setTimeout(() => { this.hiss(pos, g, .055, f, 'bandpass', 14); this.tone(pos, g * .25, .03, f * .5, f * .3, 'square', 0, 14); }, t * d * 1000)); },
  beep(pos, f = 1050) { this.tone(pos, .3, .09, f, f, 'square', 0, 50); },
  cast(pos) { this.tone(pos, .2, .3, 300, 900, 'sine', 0, 40); }, flash(pos) { this.tone(pos, .4, .5, 2400, 1800, 'sine', 0, 60); this.hiss(pos, .4, .25, 6000, 'highpass', 60); },
  boom(pos) { this.hiss(pos, 1.2, 1.5, 1100, 'lowpass', 160); this.tone(pos, 1, 1.1, 90, 28, 'sine', 0, 160); },
  end(win) { (win ? [392, 494, 587, 784] : [392, 349, 294, 220]).forEach((f, i) => this.tone(null, .2, .4, f, f, 'triangle', i * .13)); },
  start() { this.tone(null, .2, .5, 330, 660, 'triangle'); },
};
