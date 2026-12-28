/** Sound made by the browser: wind, birds, night crickets, footsteps. Placeholder until real recordings exist. */
export class GameAudio {
  private ctx: AudioContext | null = null; private out!: GainNode; private wind!: GainNode; private noise!: AudioBuffer; private lastStep = 0; private nextBird = 3; private volume = 0.7;
  /** Must be called from a tap or key press. Browsers block sound before that. */
  start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    try {
      const c = (this.ctx = new AudioContext()); this.out = c.createGain(); this.out.gain.value = this.volume; this.out.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(), f = c.createBiquadFilter(), l = c.createOscillator(), lg = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; this.wind = c.createGain(); this.wind.gain.value = 0.05; l.frequency.value = 0.09; lg.gain.value = 180; l.connect(lg).connect(f.frequency); s.connect(f).connect(this.wind).connect(this.out); s.start(); l.start();
    } catch { this.ctx = null; }
  }
  setVolume(v: number) { this.volume = v; if (this.ctx) this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  pause(p: boolean) { if (!this.ctx) return; void (p ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
  private burst(freq: number, gain: number, length: number) {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq * (0.85 + Math.random() * 0.3); f.Q.value = 0.9; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + length); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 1.5, length + 0.05);
  }
  kick() { if (this.ctx?.state === 'running') { this.burst(190, 0.42, 0.1); this.burst(900, 0.1, 0.04); } }
  /** Small wooden or stone sound for board games. */
  tick(high = 1) { if (this.ctx?.state === 'running') { this.burst(1500 * high, 0.16, 0.035); this.burst(500 * high, 0.12, 0.05); } }
  notes(...f: number[]) { const c = this.ctx; if (c?.state !== 'running') return; f.forEach((q, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.13; o.type = 'triangle'; o.frequency.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.6); }); }
  cheer(good: boolean) { if (good) this.notes(392, 494, 587, 784); else this.notes(330, 294, 247); }
  snort() { if (this.ctx?.state === 'running') { this.burst(300, 0.16, 0.28); this.burst(1500, 0.05, 0.22); } }
  thud() { if (this.ctx?.state === 'running') { this.burst(140, 0.35, 0.14); this.burst(620, 0.06, 0.2); } }
  update(o: { steps: number; speed: number; landed: number; hour: number; high: number; hooves: number }, dt: number) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const stride = o.hooves ? (o.speed < 2.6 ? 0.45 : o.speed < 6 ? 0.95 : 1.25) * o.hooves : o.speed < 3 ? 0.88 : o.speed < 5.6 ? 1.5 : 1.8;
    if (Math.abs(o.steps - this.lastStep) > 30) this.lastStep = o.steps;
    if (o.steps - this.lastStep > stride) { this.lastStep = o.steps; if (o.hooves) { this.burst(620 / o.hooves, 0.1 + Math.min(0.2, o.speed * 0.025), 0.05); this.burst(150, 0.2 * o.hooves, 0.08); } else this.burst(900, 0.05 + Math.min(0.16, o.speed * 0.024), 0.09); if (!o.hooves) this.burst(160, 0.12, 0.07); }
    if (o.landed > 0) { this.burst(220, Math.min(0.5, 0.12 + o.landed * 0.03), 0.16); this.lastStep = o.steps; }
    this.wind.gain.setTargetAtTime(0.045 + Math.min(0.16, Math.max(0, o.high) * 0.006), this.ctx.currentTime, 0.8);
    this.nextBird -= dt;
    if (this.nextBird < 0) {
      const day = o.hour > 5.5 && o.hour < 18.3, n = day ? 2 + Math.floor(Math.random() * 4) : 5, base = day ? 2300 + Math.random() * 1700 : 4300; this.nextBird = day ? 2 + Math.random() * 7 : 0.9 + Math.random() * 0.8; const c = this.ctx, pan = c.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(this.out);
      for (let i = 0; i < n; i++) { const s = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * (day ? 0.13 : 0.055); s.frequency.setValueAtTime(base, t); s.frequency.exponentialRampToValueAtTime(base * (day ? 0.75 + Math.random() * 0.6 : 1.02), t + 0.09); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(day ? 0.028 : 0.009, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + (day ? 0.11 : 0.045)); s.connect(g).connect(pan); s.start(t); s.stop(t + 0.13); }
    }
  }
}
