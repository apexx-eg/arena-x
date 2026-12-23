export class Hud {
  constructor() {
    const $ = (id) => document.getElementById(id);
    this.el = {
      hud: $('hud'),
      cross: $('cross'),
      hpNum: $('hpNum'),
      hpFill: $('hpFill'),
      ammoMag: $('ammoMag'),
      ammoRes: $('ammoRes'),
      reloadBar: $('reloadBar'),
      reloadFill: $('reloadFill'),
      kills: $('kills'),
      score: $('score'),
      coins: $('coins'),
      timer: $('timer'),
      wave: $('waveTxt'),
      hitmark: $('hitmark'),
      dmg: $('dmg'),
      feed: $('feed'),
      lowhp: $('lowhp'),
      wpnName: $('wpnName'),
      wpnCat: $('wpnCat'),
      slots: $('slots'),
      objective: $('objective'),
      scope: $('scope'),
    };
    this.slotEls = [];
  }

  show(on) {
    this.el.hud.classList.toggle('on', on);
    this.el.cross.classList.toggle('on', on);
    if (!on) this.scope(false);
  }

  scope(on) {
    if (this.el.scope) this.el.scope.classList.toggle('on', !!on);
    if (this.el.cross) this.el.cross.classList.toggle('hide', !!on);
  }

  setHealth(v) {
    const pct = Math.max(0, Math.min(1, v / 100));
    this.el.hpNum.textContent = Math.round(v);
    this.el.hpFill.style.transform = `scaleX(${pct})`;
    this.el.hpFill.classList.toggle('mid', pct <= 0.6 && pct > 0.3);
    this.el.hpFill.classList.toggle('low', pct <= 0.3);
    this.el.lowhp.style.opacity = pct <= 0.3 ? String(0.35 + (1 - pct / 0.3) * 0.4) : '0';
  }

  setAmmo(mag, reserve) {
    this.el.ammoMag.textContent = mag;
    this.el.ammoRes.textContent = reserve;
    this.el.ammoMag.classList.toggle('empty', mag === 0);
  }

  setWeapon(name, cat) {
    if (this.el.wpnName) this.el.wpnName.textContent = name;
    if (this.el.wpnCat) this.el.wpnCat.textContent = cat || '';
  }

  setSlots(names, active) {
    if (!this.el.slots) return;
    if (!this.slotEls.length || this.slotEls.length !== names.length) {
      this.el.slots.innerHTML = '';
      this.slotEls = names.map((n, i) => {
        const d = document.createElement('div');
        d.className = 'slot';
        d.innerHTML = `<b>${i + 1}</b><span>${n}</span>`;
        this.el.slots.appendChild(d);
        return d;
      });
    } else {
      this.slotEls.forEach((d, i) => { d.querySelector('span').textContent = names[i]; });
    }
    this.slotEls.forEach((d, i) => d.classList.toggle('act', i === active));
  }

  setReloadProgress(p, on) {
    this.el.reloadBar.classList.toggle('on', !!on);
    this.el.reloadFill.style.width = (p * 100).toFixed(1) + '%';
  }

  setKills(n) { this.el.kills.textContent = n; }
  setScore(n) { this.el.score.textContent = n; }
  setCoins(n) { if (this.el.coins) this.el.coins.textContent = n; }
  setWave(n) { this.el.wave.textContent = `الموجة ${n}`; }
  setObjective(t) { if (this.el.objective) this.el.objective.textContent = t; }

  setCounter(main, label) {
    this.el.timer.textContent = main;
    this.el.timer.classList.remove('low');
    if (this.el.wave) this.el.wave.textContent = label;
  }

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
    this.el.dmg.style.transform = `rotate(${angle}rad)`;
    clearTimeout(this._dmgT);
    this._dmgT = setTimeout(() => { this.el.dmg.style.opacity = '0'; }, 170);
  }

  feed(text, cls) {
    const d = document.createElement('div');
    d.className = 'fi' + (cls ? ' ' + cls : '');
    d.textContent = text;
    this.el.feed.appendChild(d);
    setTimeout(() => d.remove(), 2000);
  }
}
