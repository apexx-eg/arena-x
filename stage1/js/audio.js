// Tiny WebAudio synth: no files to download, still gives the gun real punch.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ready = false;
  }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);
    // small room reverb-ish tail
    this.ready = true;
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.55;
  }

  noiseBuffer(dur) {
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  env(node, t0, attack, decay, peak) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
    node.connect(g);
    return g;
  }

  play(name, pos, vol = 1, listener = null) {
    if (!this.ready || this.muted) return;
    const t = this.ctx.currentTime;
    let v = vol;
    if (pos && listener) {
      const d = Math.hypot(pos.x - listener.x, pos.y - listener.y, pos.z - listener.z);
      v *= Math.max(0, 1 - d / 60);
      if (v < 0.02) return;
    }
    switch (name) {
      case 'shot': {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer(0.22);
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.setValueAtTime(3400, t);
        f.frequency.exponentialRampToValueAtTime(420, t + 0.16);
        src.connect(f);
        const g = this.env(f, t, 0.004, 0.17, 0.9 * v);
        g.connect(this.master);
        src.start(t); src.stop(t + 0.25);
        // body thump
        const o = this.ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(150, t);
        o.frequency.exponentialRampToValueAtTime(48, t + 0.13);
        const g2 = this.env(o, t, 0.003, 0.14, 0.55 * v);
        g2.connect(this.master);
        o.start(t); o.stop(t + 0.2);
        break;
      }
      case 'enemyShot': {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer(0.18);
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 1500;
        f.Q.value = 0.9;
        src.connect(f);
        const g = this.env(f, t, 0.004, 0.13, 0.5 * v);
        g.connect(this.master);
        src.start(t); src.stop(t + 0.2);
        break;
      }
      case 'hit': {
        const o = this.ctx.createOscillator();
        o.type = 'square';
        o.frequency.setValueAtTime(1750, t);
        o.frequency.exponentialRampToValueAtTime(1150, t + 0.05);
        const g = this.env(o, t, 0.002, 0.055, 0.16 * v);
        g.connect(this.master);
        o.start(t); o.stop(t + 0.1);
        break;
      }
      case 'kill': {
        [880, 1320].forEach((freq, i) => {
          const o = this.ctx.createOscillator();
          o.type = 'triangle';
          o.frequency.setValueAtTime(freq, t + i * 0.06);
          const g = this.env(o, t + i * 0.06, 0.004, 0.16, 0.18 * v);
          g.connect(this.master);
          o.start(t + i * 0.06); o.stop(t + i * 0.06 + 0.2);
        });
        break;
      }
      case 'reload': {
        [0, 0.13, 0.5, 0.62].forEach((delay, i) => {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer(0.05);
          const f = this.ctx.createBiquadFilter();
          f.type = 'highpass';
          f.frequency.value = 1400 + i * 400;
          src.connect(f);
          const g = this.env(f, t + delay, 0.002, 0.045, (i === 3 ? 0.32 : 0.2) * v);
          g.connect(this.master);
          src.start(t + delay); src.stop(t + delay + 0.08);
        });
        break;
      }
      case 'empty': {
        const o = this.ctx.createOscillator();
        o.type = 'square';
        o.frequency.setValueAtTime(320, t);
        const g = this.env(o, t, 0.002, 0.04, 0.1 * v);
        g.connect(this.master);
        o.start(t); o.stop(t + 0.08);
        break;
      }
      case 'hurt': {
        const o = this.ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(180, t);
        o.frequency.exponentialRampToValueAtTime(70, t + 0.22);
        const g = this.env(o, t, 0.006, 0.24, 0.5 * v);
        g.connect(this.master);
        o.start(t); o.stop(t + 0.3);
        break;
      }
      case 'spawn': {
        const o = this.ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(120, t);
        o.frequency.exponentialRampToValueAtTime(760, t + 0.4);
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = 1600;
        o.connect(f);
        const g = this.env(f, t, 0.05, 0.4, 0.14 * v);
        g.connect(this.master);
        o.start(t); o.stop(t + 0.5);
        break;
      }
      case 'step': {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer(0.09);
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = 700;
        src.connect(f);
        const g = this.env(f, t, 0.003, 0.08, 0.12 * v);
        g.connect(this.master);
        src.start(t); src.stop(t + 0.12);
        break;
      }
      case 'win': {
        [523, 659, 784, 1046].forEach((freq, i) => {
          const o = this.ctx.createOscillator();
          o.type = 'triangle';
          o.frequency.value = freq;
          const g = this.env(o, t + i * 0.11, 0.01, 0.3, 0.2 * v);
          g.connect(this.master);
          o.start(t + i * 0.11); o.stop(t + i * 0.11 + 0.4);
        });
        break;
      }
      case 'lose': {
        [392, 330, 262].forEach((freq, i) => {
          const o = this.ctx.createOscillator();
          o.type = 'triangle';
          o.frequency.value = freq;
          const g = this.env(o, t + i * 0.16, 0.01, 0.4, 0.2 * v);
          g.connect(this.master);
          o.start(t + i * 0.16); o.stop(t + i * 0.16 + 0.5);
        });
        break;
      }
    }
  }
}
