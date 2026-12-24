// Keyboard + mouse + touch, all normalised into one small state object.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.fireHeld = false;
    this.firePressed = false;
    this.aimHeld = false;
    this.jumpQueued = false;
    this.reloadQueued = false;
    this.slotRequest = undefined;
    this.nextWeapon = false;
    this.lookX = 0;
    this.lookY = 0;
    this.moveX = 0;
    this.moveZ = 0;
    this.sprint = false;
    this.locked = false;
    this.hadLock = false;
    this.touchMode = false;
    this.enabled = false;
    this.onLockChange = null;

    this.stick = { active: false, id: -1, cx: 0, cy: 0 };
    this.lookTouch = { id: -1, x: 0, y: 0 };

    this._bindKeyboard();
    this._bindMouse();
    this._bindTouch();
  }

  _bindKeyboard() {
    addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'Space') this.jumpQueued = true;
      if (e.code === 'KeyR') this.reloadQueued = true;
      if (e.code === 'KeyQ') this.nextWeapon = true;
      if (e.code === 'Digit1') this.slotRequest = 0;
      if (e.code === 'Digit2') this.slotRequest = 1;
      if (e.code === 'Digit3') this.slotRequest = 2;
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.fireHeld = false; });
  }

  _bindMouse() {
    this.canvas.addEventListener('mousedown', (e) => {
      if (this.touchMode) return;
      if (!this.locked) this.requestLock();
      if (e.button === 0) { this.fireHeld = true; this.firePressed = true; }
      if (e.button === 2) this.aimHeld = true;
    });
    addEventListener('mouseup', (e) => {
      if (e.button === 0) this.fireHeld = false;
      if (e.button === 2) this.aimHeld = false;
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      if (this.locked) this.hadLock = true;
      if (this.onLockChange) this.onLockChange(this.locked);
    });
    addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      if (this.locked || e.target === this.canvas) {
        this.lookX += e.movementX;
        this.lookY += e.movementY;
      }
    });
  }

  _bindTouch() {
    const isCoarse = matchMedia('(pointer: coarse)').matches;
    const hasHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const isSmall = Math.min(innerWidth, innerHeight) < 560;
    this.touchMode = isCoarse || (isSmall && !hasHover);
    if (!this.touchMode) return;
    const layer = document.getElementById('touch');
    if (layer) layer.classList.add('on');
    document.body.classList.add('touch');

    const stickZone = document.getElementById('stickZone');
    const lookZone = document.getElementById('lookZone');
    const stickEl = document.getElementById('stick');
    const knobEl = document.getElementById('knob');
    const btnFire = document.getElementById('btnFire');
    const btnJump = document.getElementById('btnJump');
    const btnReload = document.getElementById('btnReload');
    const btnAim = document.getElementById('btnAim');
    const btnSwap = document.getElementById('btnSwap');
    const R = 56;

    const setStick = (x, y) => {
      const d = Math.hypot(x, y);
      const k = d > R ? R / d : 1;
      const kx = x * k, ky = y * k;
      knobEl.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
      this.moveX = kx / R;
      this.moveZ = -ky / R;
    };

    stickZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (this.stick.id !== -1) return;
      this.stick.id = e.pointerId;
      this.stick.active = true;
      this.stick.cx = e.clientX; this.stick.cy = e.clientY;
      stickEl.style.left = e.clientX + 'px';
      stickEl.style.top = e.clientY + 'px';
      stickEl.classList.add('on');
      setStick(0, 0);
      stickZone.setPointerCapture(e.pointerId);
    });
    stickZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.stick.id) return;
      setStick(e.clientX - this.stick.cx, e.clientY - this.stick.cy);
    });
    const endStick = (e) => {
      if (e.pointerId !== this.stick.id) return;
      this.stick.id = -1;
      this.stick.active = false;
      this.moveX = this.moveZ = 0;
      stickEl.classList.remove('on');
      knobEl.style.transform = 'translate(-50%,-50%)';
    };
    stickZone.addEventListener('pointerup', endStick);
    stickZone.addEventListener('pointercancel', endStick);

    lookZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (this.lookTouch.id !== -1) return;
      this.lookTouch.id = e.pointerId;
      this.lookTouch.x = e.clientX; this.lookTouch.y = e.clientY;
      lookZone.setPointerCapture(e.pointerId);
    });
    lookZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.lookTouch.id) return;
      this.lookX += (e.clientX - this.lookTouch.x) * 1.35;
      this.lookY += (e.clientY - this.lookTouch.y) * 1.35;
      this.lookTouch.x = e.clientX; this.lookTouch.y = e.clientY;
    });
    const endLook = (e) => {
      if (e.pointerId !== this.lookTouch.id) return;
      this.lookTouch.id = -1;
    };
    lookZone.addEventListener('pointerup', endLook);
    lookZone.addEventListener('pointercancel', endLook);

    const hold = (el, onDown, onUp) => {
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        el.classList.add('act');
        el.setPointerCapture(e.pointerId);
        onDown && onDown();
      });
      const up = (e) => {
        e.preventDefault();
        el.classList.remove('act');
        onUp && onUp();
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    };

    hold(btnFire, () => { this.fireHeld = true; this.firePressed = true; }, () => { this.fireHeld = false; });
    hold(btnJump, () => { this.jumpQueued = true; });
    hold(btnReload, () => { this.reloadQueued = true; });
    hold(btnAim, () => { this.aimHeld = true; }, () => { this.aimHeld = false; });
    hold(btnSwap, () => { this.nextWeapon = true; });
  }

  requestLock() {
    if (this.touchMode) return;
    const p = this.canvas.requestPointerLock && this.canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  }

  releaseLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  sample() {
    if (!this.touchMode) {
      const k = this.keys;
      let mx = 0, mz = 0;
      if (k.has('KeyW') || k.has('ArrowUp')) mz += 1;
      if (k.has('KeyS') || k.has('ArrowDown')) mz -= 1;
      if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
      this.moveX = mx; this.moveZ = mz;
      this.sprint = k.has('ShiftLeft') || k.has('ShiftRight');
    } else {
      this.sprint = Math.hypot(this.moveX, this.moveZ) > 0.92;
    }
    const lx = this.lookX, ly = this.lookY;
    this.lookX = 0; this.lookY = 0;
    const j = this.jumpQueued, r = this.reloadQueued;
    const slot = this.slotRequest, next = this.nextWeapon;
    this.jumpQueued = false;
    this.reloadQueued = false;
    this.slotRequest = undefined;
    this.nextWeapon = false;
    return { lookX: lx, lookY: ly, jump: j, reload: r, slot, nextWeapon: next, aim: this.aimHeld };
  }

  reset() {
    this.keys.clear();
    this.fireHeld = false;
    this.firePressed = false;
    this.aimHeld = false;
    this.moveX = this.moveZ = 0;
    this.lookX = this.lookY = 0;
    this.slotRequest = undefined;
    this.nextWeapon = false;
  }
}
