export class Hud {
  constructor() {
    this.el = {
      hud: document.getElementById('hud'),
      cross: document.getElementById('cross'),
      hpNum: document.getElementById('hpNum'),
      hpFill: document.getElementById('hpFill'),
      ammoMag: document.getElementById('ammoMag'),
      ammoRes: document.getElementById('ammoRes'),
      reloadBar: document.getElementById('reloadBar'),
      reloadFill: document.getElementById('reloadFill'),
      kills: document.getElementById('kills'),
      score: document.getElementById('score'),
      timer: document.getElementById('timer'),
      wave: document.getElementById('waveTxt'),
      hitmark: document.getElementById('hitmark'),
      dmg: document.getElementById('dmg'),
      feed: document.getElementById('feed'),
      lowhp: document.getElementById('lowhp'),
    };
    this._feedTimer = [];
  }

  show(on) {
    this.el.hud.classList.toggle('on', on);
    this.el.cross.classList.toggle('on', on);
  }

  setHealth(v) {
    const pct = Math.max(0, Math.min(1, v / 100));
    this.el.hpNum.textContent = Math.round(v);
    this.el.hpFill.style.transform = `scaleX(${pct})`;
    this.el.hpFill.classList.toggle('mid', pct <= 0.6 && pct > 0.3);
    this.el.hpFill.classList.toggle('low', pct <= 0.3);
    this.el.lowhp.style.opacity = pct <= 0.3 ? String(0.35 + (1 - pct / 0.3) * 0.4) : '0';
  }

  setAmmo(mag, reserve, reloading) {
    this.el.ammoMag.textContent = mag;
    this.el.ammoRes.textContent = reserve;
    this.el.ammoMag.classList.toggle('empty', mag === 0);
  }

  setReloadProgress(p, on) {
    this.el.reloadBar.classList.toggle('on', !!on);
    this.el.reloadFill.style.width = (p * 100).toFixed(1) + '%';
  }

  setKills(n) { this.el.kills.textContent = n; }
  setScore(n) { this.el.score.textContent = n; }
  setWave(n) { this.el.wave.textContent = `الموجة ${n}`; }

  setTimer(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    this.el.timer.textContent = `${m}:${String(r).padStart(2, '0')}`;
    this.el.timer.classList.toggle('low', s <= 30);
  }

  hitmarker(kill) {
    const h = this.el.hitmark;
    h.classList.remove('on');
    h.classList.toggle('kill', !!kill);
    void h.offsetWidth;
    h.classList.add('on');
  }

  flashDamage(angle) {
    this.el.dmg.style.opacity = '1';
    clearTimeout(this._dmgT);
    this._dmgT = setTimeout(() => { this.el.dmg.style.opacity = '0'; }, 160);
  }

  feed(text) {
    const d = document.createElement('div');
    d.className = 'fi';
    d.textContent = text;
    this.el.feed.appendChild(d);
    setTimeout(() => d.remove(), 1800);
  }
}
