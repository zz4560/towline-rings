// WebAudio-generated sound: engine hum, wind noise, ring chimes, thuds.
// No audio files, no network. Starts on first user gesture; M mutes.
export class Sound {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    try {
      const c = this.ctx = new AudioContext();
      this.master = c.createGain(); this.master.gain.value = 0.5; this.master.connect(c.destination);
      // Engine: two detuned saws through a lowpass, pitch follows throttle.
      this.eng = c.createOscillator(); this.eng.type = 'sawtooth';
      this.eng2 = c.createOscillator(); this.eng2.type = 'square';
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      this.engGain = c.createGain(); this.engGain.gain.value = 0;
      this.eng.connect(f); this.eng2.connect(f); f.connect(this.engGain); this.engGain.connect(this.master);
      this.eng.start(); this.eng2.start();
      // Wind: filtered noise buffer, level follows airspeed.
      const buf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const bf = c.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 700; bf.Q.value = 0.6;
      this.windGain = c.createGain(); this.windGain.gain.value = 0;
      src.connect(bf); bf.connect(this.windGain); this.windGain.connect(this.master); src.start();
    } catch (e) { this.ctx = null; }
  }
  update(throttle, speed01, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, on = flying && !this.muted;
    this.eng.frequency.setTargetAtTime(55 + throttle * 95, t, 0.1);
    this.eng2.frequency.setTargetAtTime(28 + throttle * 48, t, 0.1);
    this.engGain.gain.setTargetAtTime(on ? 0.05 + throttle * 0.05 : 0, t, 0.15);
    this.windGain.gain.setTargetAtTime(on ? speed01 * 0.09 : 0, t, 0.2);
  }
  tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  chime(combo) { this.tone(660 + combo * 60, 0.35); this.tone(990 + combo * 60, 0.45, 'sine', 0.1); }
  thud() { this.tone(90, 0.3, 'triangle', 0.3, -50); }
  thunder() { this.tone(55, 0.9, 'triangle', 0.22, -25); }
  click() { this.tone(520, 0.07, 'square', 0.05); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.5), i * 140)); }
}
