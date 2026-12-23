// Tiny WebAudio synth: no files to download, still gives every gun its own voice.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ready = false;
    this.volume = 1;
  }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5 * this.volume;
    this.master.connect(this.ctx.destination);
    this.ready = true;
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5 * this.volume;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master && !this.muted) this.master.gain.value = 0.5 * this.volume;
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
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
    node.connect(g);
    return g;
  }

  gunshot(t, v, kind, pitch = 1) {
    // each family gets its own noise band, body thump and tail
    const spec = {
      pistol:  { lo: 2600, hi: 520, body: 190, bodyEnd: 70, tail: 0.14, gain: 0.8 },
      rifle:   { lo: 3400, hi: 420, body: 150, bodyEnd: 52, tail: 0.18, gain: 0.95 },
      smg:     { lo: 4200, hi: 900, body: 220, bodyEnd: 90, tail: 0.1, gain: 0.7 },
      sniper:  { lo: 2600, hi: 260, body: 110, bodyEnd: 38, tail: 0.34, gain: 1.15 },
      shotgun: { lo: 2200, hi: 320, body: 120, bodyEnd: 40, tail: 0.26, gain: 1.1 },
      lmg:     { lo: 3000, hi: 380, body: 130, bodyEnd: 46, tail: 0.2, gain: 1.0 },
      heavy:   { lo: 1600, hi: 200, body: 90, bodyEnd: 30, tail: 0.4, gain: 1.2 },
      melee:   { lo: 1200, hi: 600, body: 200, bodyEnd: 80, tail: 0.06, gain: 0.4 },
    }[kind] || { lo: 3400, hi: 420, body: 150, bodyEnd: 52, tail: 0.18, gain: 0.95 };

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.24 + spec.tail);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(spec.lo * pitch, t);
    f.frequency.exponentialRampToValueAtTime(spec.hi * pitch, t + 0.16);
    src.connect(f);
    const g = this.env(f, t, 0.004, 0.17 + spec.tail * 0.5, spec.gain * v);
    g.connect(this.master);
    src.start(t); src.stop(t + 0.26 + spec.tail);

    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(spec.body * pitch, t);
    o.frequency.exponentialRampToValueAtTime(spec.bodyEnd * pitch, t + 0.14);
    const g2 = this.env(o, t, 0.003, 0.14 + spec.tail * 0.4, 0.55 * v);
    g2.connect(this.master);
    o.start(t); o.stop(t + 0.22 + spec.tail);

    if (kind === 'sniper' || kind === 'heavy') {
      // a bit of crack
      const c = this.ctx.createBufferSource();
      c.buffer = this.noiseBuffer(0.08);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 3000;
      c.connect(hp);
      const g3 = this.env(hp, t, 0.001, 0.05, 0.35 * v);
      g3.connect(this.master);
      c.start(t); c.stop(t + 0.1);
    }
  }

  play(name, pos, vol = 1, listener = null, cat = null, pitch = 1) {
    if (!this.ready || this.muted) return;
    const t = this.ctx.currentTime;
    let v = vol;
    if (pos && listener) {
      const d = Math.hypot(pos.x - listener.x, pos.y - listener.y, pos.z - listener.z);
      v *= Math.max(0, 1 - d / 60);
      if (v < 0.02) return;
    }
    switch (name) {
      case 'shot':
        this.gunshot(t, v, cat || 'rifle', pitch || 1);
        break;
      case 'enemyShot': {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer(0.18);
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 1500;
        f.Q.value = 0.9;
        src.connect(f);
        const g = this.env(f, t, 0.004, 0.13, 0.45 * v);
        g.connect(this.master);
        src.start(t); src.stop(t + 0.2);
        break;
      }
      case 'explode': {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer(0.9);
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.setValueAtTime(1200, t);
        f.frequency.exponentialRampToValueAtTime(90, t + 0.8);
        src.connect(f);
        const g = this.env(f, t, 0.01, 0.85, 1.0 * v);
        g.connect(this.master);
        src.start(t); src.stop(t + 1.0);
        const o = this.ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(90, t);
        o.frequency.exponentialRampToValueAtTime(28, t + 0.6);
        const g2 = this.env(o, t, 0.01, 0.6, 0.7 * v);
        g2.connect(this.master);
        o.start(t); o.stop(t + 0.8);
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
          const g = this.env(o, t + i * 0.06, 0.004, 0.16, 0.16 * v);
          g.connect(this.master);
          o.start(t + i * 0.06); o.stop(t + i * 0.06 + 0.2);
        });
        break;
      }
      case 'reload': {
        const times = cat === 'shotgun' ? [0, 0.18, 0.36, 0.9, 1.1] : [0, 0.13, 0.5, 0.62];
        times.forEach((delay, i) => {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer(0.05);
          const f = this.ctx.createBiquadFilter();
          f.type = 'highpass';
          f.frequency.value = 1400 + i * 400;
          src.connect(f);
          const g = this.env(f, t + delay, 0.002, 0.045, (i === times.length - 1 ? 0.3 : 0.18) * v);
          g.connect(this.master);
          src.start(t + delay); src.stop(t + delay + 0.08);
        });
        break;
      }
      case 'switch': {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer(0.06);
        const f = this.ctx.createBiquadFilter();
        f.type = 'highpass';
        f.frequency.value = 2200;
        src.connect(f);
        const g = this.env(f, t, 0.002, 0.05, 0.14 * v);
        g.connect(this.master);
        src.start(t); src.stop(t + 0.08);
        break;
      }
      case 'swing': {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer(0.16);
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(600, t);
        f.frequency.exponentialRampToValueAtTime(2400, t + 0.14);
        f.Q.value = 1.4;
        src.connect(f);
        const g = this.env(f, t, 0.01, 0.13, 0.22 * v);
        g.connect(this.master);
        src.start(t); src.stop(t + 0.18);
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
        const g = this.env(o, t, 0.006, 0.24, 0.45 * v);
        g.connect(this.master);
        o.start(t); o.stop(t + 0.3);
        break;
      }
      case 'jump': {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer(0.12);
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = 900;
        src.connect(f);
        const g = this.env(f, t, 0.004, 0.1, 0.1 * v);
        g.connect(this.master);
        src.start(t); src.stop(t + 0.14);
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
        const g = this.env(f, t, 0.05, 0.4, 0.13 * v);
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
        const g = this.env(f, t, 0.003, 0.08, 0.1 * v);
        g.connect(this.master);
        src.start(t); src.stop(t + 0.12);
        break;
      }
      case 'buy': {
        [660, 990].forEach((freq, i) => {
          const o = this.ctx.createOscillator();
          o.type = 'triangle';
          o.frequency.value = freq;
          const g = this.env(o, t + i * 0.07, 0.005, 0.16, 0.16 * v);
          g.connect(this.master);
          o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.2);
        });
        break;
      }
      case 'win': {
        [523, 659, 784, 1046].forEach((freq, i) => {
          const o = this.ctx.createOscillator();
          o.type = 'triangle';
          o.frequency.value = freq;
          const g = this.env(o, t + i * 0.11, 0.01, 0.3, 0.18 * v);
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
          const g = this.env(o, t + i * 0.16, 0.01, 0.4, 0.18 * v);
          g.connect(this.master);
          o.start(t + i * 0.16); o.stop(t + i * 0.16 + 0.5);
        });
        break;
      }
    }
  }
}
