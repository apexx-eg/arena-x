import * as THREE from 'three';
import { CFG } from './config.js';
import { collideCircle, groundHeightAt, rayWorld } from './world.js';
import { byId, buildViewmodel, SKINS } from './weapons.js';

const _dir = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _tmp = new THREE.Vector3();
const _muz = new THREE.Vector3();

export class Player {
  constructor(ctx) {
    Object.assign(this, ctx); // scene, camera, world, bots, fx, sfx, input, hud, save

    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.eyeHeight = CFG.player.eye;
    this.radius = CFG.player.radius;
    this.height = CFG.player.height;
    this.health = CFG.player.maxHealth;
    this.onGround = false;
    this.coyote = 0;
    this.bobT = 0;
    this.bobAmt = 0;
    this.stepDist = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.recoilVelPitch = 0;
    this.recoilVelYaw = 0;
    this.shake = 0;
    this.spread = 0;
    this.lastShot = -10;
    this.reloading = false;
    this.reloadT = 0;
    this.lastDamage = -100;
    this.sprinting = false;
    this.alive = true;
    this.shots = 0;
    this.hits = 0;
    this.headshots = 0;
    this.dmgFlash = 0;
    this.aiming = false;
    this.aimBlend = 0;
    this.swapT = 0;
    this.slots = [];
    this.slot = 0;
    this.projectiles = [];
    this.deathTime = 0;

    // viewmodel pass
    this.viewScene = new THREE.Scene();
    this.viewCam = new THREE.PerspectiveCamera(52, 1, 0.01, 8);
    this.viewScene.add(new THREE.HemisphereLight(0xcfe0f0, 0x2a3038, 1.7));
    const vDir = new THREE.DirectionalLight(0xffd7ae, 2.6);
    vDir.position.set(1.2, 1.6, 1.0);
    this.viewScene.add(vDir);
    const vRim = new THREE.DirectionalLight(0x6fa8ff, 1.3);
    vRim.position.set(-1.4, 0.6, -0.8);
    this.viewScene.add(vRim);
    this.viewCache = new Map();
    this.viewGun = null;
    this.viewMuzzle = null;
    this.viewBase = new THREE.Vector3(0.235, -0.215, -0.42);
    this.swayX = 0; this.swayY = 0;
    this.kick = 0;
  }

  get weapon() { return byId(this.slots[this.slot].id); }
  get state() { return this.slots[this.slot]; }
  get mag() { return this.slots[this.slot].mag; }
  get reserve() { return this.slots[this.slot].reserve; }

  setLoadout(loadout) {
    const ids = [loadout.primary, loadout.secondary, loadout.melee].filter(Boolean);
    this.slots = ids.map((id) => {
      const w = byId(id);
      return { id: w.id, mag: w.mag, reserve: w.reserve };
    });
    this.slot = 0;
    this.rebuilding = true;
  }

  reset(spawn, yaw = Math.PI, loadout) {
    if (loadout) this.setLoadout(loadout);
    this.pos.copy(spawn);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.health = CFG.player.maxHealth;
    this.alive = true;
    this.reloading = false;
    this.reloadT = 0;
    this.shots = 0;
    this.hits = 0;
    this.headshots = 0;
    this.recoilPitch = this.recoilYaw = 0;
    this.recoilVelPitch = this.recoilVelYaw = 0;
    this.shake = 0;
    this.spread = 0;
    this.lastDamage = -100;
    this.aiming = false;
    this.projectiles.length = 0;
    this.deathTime = 0;
    for (const s of this.slots) {
      const w = byId(s.id);
      s.mag = w.mag;
      s.reserve = w.reserve;
    }
    this.slot = 0;
    this.rebuilding = true;
    this.camera.rotation.set(0, 0, 0);
    this.syncCamera(0);
  }

  // build (or fetch) the viewmodel for the current weapon
  ensureViewmodel() {
    if (!this.rebuilding) return;
    const w = this.weapon;
    const skin = this.save ? this.save.skinFor(w.id) : 'stock';
    const key = w.id + ':' + skin;
    let entry = this.viewCache.get(key);
    if (!entry) {
      entry = buildViewmodel(w, skin);
      entry.group.visible = false;
      this.viewScene.add(entry.group);
      this.viewCache.set(key, entry);
    }
    if (this.viewGun && this.viewGun !== entry.group) this.viewGun.visible = false;
    this.viewGun = entry.group;
    this.viewGun.visible = true;
    this.viewMuzzle = entry.muzzle;
    this.viewGunSpec = entry;
    this.kickScale = entry.kick || 1;
    this.rebuilding = false;
    if (this.aspect) this.layoutViewmodel(this.aspect);
  }

  layoutViewmodel(aspect) {
    this.aspect = aspect;
    const portrait = aspect < 1.0;
    const z = portrait ? -0.5 : -0.44;
    const vH = Math.tan((this.viewCam.fov * Math.PI) / 360) * Math.abs(z);
    const hH = vH * aspect;
    const x = hH * (portrait ? 0.46 : 0.4);
    const y = -vH * (portrait ? 0.36 : 0.4);
    this.viewBase.set(x, y, z);
    const s = (portrait ? 0.24 : 0.28) * (this.viewGunSpec ? this.viewGunSpec.scale || 1 : 1);
    if (this.viewGun) this.viewGun.scale.setScalar(s);
    this.viewPortrait = portrait;
  }

  get speed2D() { return Math.hypot(this.vel.x, this.vel.z); }

  applyLook(look, dt) {
    const sens = (this.input.touchMode ? 0.0034 : 0.0021) * (this.save ? this.save.data.settings.sens : 1) * (this.aiming ? 0.55 : 1);
    this.yaw -= look.lookX * sens;
    this.pitch -= look.lookY * sens * (this.save && this.save.data.settings.invertY ? -1 : 1);
    this.pitch = THREE.MathUtils.clamp(this.pitch, -1.35, 1.25);
    const swayTargetX = THREE.MathUtils.clamp(-look.lookX * 0.00035, -0.03, 0.03);
    const swayTargetY = THREE.MathUtils.clamp(look.lookY * 0.00035, -0.03, 0.03);
    this.swayX += (swayTargetX - this.swayX) * Math.min(1, dt * 9);
    this.swayY += (swayTargetY - this.swayY) * Math.min(1, dt * 9);
  }

  switchWeapon(slot) {
    if (slot === this.slot || !this.slots[slot]) return;
    this.slot = slot;
    this.reloading = false;
    this.reloadT = 0;
    this.hud.setReloadProgress(0, false);
    this.swapT = 0.42;
    this.rebuilding = true;
    this.ensureViewmodel();
    const w = this.weapon;
    this.hud.setAmmo(this.mag, this.reserve, false);
    this.hud.setWeapon(w.name, w.cat);
    this.sfx.play('switch');
  }

  update(dt, look, state) {
    if (!this.alive) { this.deathTime += dt; return; }
    const P = CFG.player;
    const W = this.weapon;
    this.ensureViewmodel();

    this.applyLook(look, dt);
    this.swapT = Math.max(0, this.swapT - dt);

    // weapon switching
    if (look.slot !== undefined && look.slot !== this.slot) this.switchWeapon(look.slot);
    if (look.nextWeapon) this.switchWeapon((this.slot + 1) % this.slots.length);

    // aiming (scope / steady)
    const wantAim = !!look.aim && !this.reloading && !this.sprinting;
    this.aiming = wantAim;
    this.aimBlend += ((this.aiming ? 1 : 0) - this.aimBlend) * Math.min(1, dt * 12);

    // ---------- wish direction ----------
    const mx = this.input.moveX, mz = this.input.moveZ;
    const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);
    let wishX = (-sinY * mz) + (cosY * mx);
    let wishZ = (-cosY * mz) - (sinY * mx);
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 1) { wishX /= wishLen; wishZ /= wishLen; }

    const wantSprint = this.input.sprint && mz > 0.4 && this.onGround && !this.reloading && !this.aiming;
    this.sprinting = wantSprint;
    const maxSpeed = (wantSprint ? P.sprint : P.walk) * (this.aiming ? 0.55 : 1);

    const accel = this.onGround ? P.accelGround : P.accelAir;
    if (wishLen > 0.05) {
      this.vel.x += (wishX * maxSpeed - this.vel.x) * Math.min(1, accel * dt / maxSpeed * 2.2);
      this.vel.z += (wishZ * maxSpeed - this.vel.z) * Math.min(1, accel * dt / maxSpeed * 2.2);
    } else if (this.onGround) {
      const f = Math.max(0, 1 - P.friction * dt);
      this.vel.x *= f;
      this.vel.z *= f;
      if (Math.abs(this.vel.x) < 0.02) this.vel.x = 0;
      if (Math.abs(this.vel.z) < 0.02) this.vel.z = 0;
    }

    if (look.jump && (this.onGround || this.coyote > 0)) {
      this.vel.y = P.jumpVel;
      this.onGround = false;
      this.coyote = 0;
      this.sfx.play('jump');
    }

    this.vel.y -= P.gravity * dt;
    if (this.vel.y < -30) this.vel.y = -30;

    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    this.pos.y += this.vel.y * dt;

    collideCircle(this.world.colliders, this.pos, this.radius, this.pos.y, this.height, P.stepHeight);
    const b = this.world.bounds;
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, b.minX + 1.2, b.maxX - 1.2);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, b.minZ + 1.2, b.maxZ - 1.2);

    const gh = groundHeightAt(this.world.colliders, this.pos.x, this.pos.z, this.radius, this.pos.y + 0.55);
    if (this.pos.y <= gh + 0.001) {
      if (this.vel.y < -8) this.shake = Math.min(1, -this.vel.y / 18);
      this.pos.y = gh;
      this.vel.y = 0;
      this.onGround = true;
      this.coyote = 0.12;
    } else {
      this.onGround = false;
      this.coyote = Math.max(0, this.coyote - dt);
    }

    // keep clear of other bodies
    for (const bot of this.bots.bots) {
      if (bot.dead) continue;
      const dx = this.pos.x - bot.pos.x, dz = this.pos.z - bot.pos.z;
      const d2 = dx * dx + dz * dz;
      const minD = this.radius + 0.42;
      if (d2 < minD * minD && d2 > 1e-6 && Math.abs(this.pos.y - bot.pos.y) < 1.6) {
        const d = Math.sqrt(d2);
        this.pos.x = bot.pos.x + (dx / d) * minD;
        this.pos.z = bot.pos.z + (dz / d) * minD;
      }
    }

    const sp = this.speed2D;
    if (this.onGround && sp > 1.2) {
      this.stepDist += sp * dt;
      const stride = this.sprinting ? 2.6 : 2.1;
      if (this.stepDist > stride) {
        this.stepDist = 0;
        this.sfx.play('step', this.pos, this.sprinting ? 0.9 : 0.6);
      }
    }

    const bobTarget = this.onGround ? Math.min(1, sp / P.walk) : 0;
    this.bobAmt += (bobTarget - this.bobAmt) * Math.min(1, dt * 8);
    this.bobT += dt * (this.sprinting ? 12.5 : 9.5);

    this.recoilVelPitch += -this.recoilPitch * 130 * dt;
    this.recoilVelPitch *= Math.max(0, 1 - 13 * dt);
    this.recoilPitch += this.recoilVelPitch * dt;
    this.recoilVelYaw += -this.recoilYaw * 130 * dt;
    this.recoilVelYaw *= Math.max(0, 1 - 13 * dt);
    this.recoilYaw += this.recoilVelYaw * dt;

    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.dmgFlash = Math.max(0, this.dmgFlash - dt * 2);

    // ---------- spread ----------
    const moveSpread = (sp / P.walk) * W.spread.move + (this.onGround ? 0 : W.spread.air);
    this.spread = Math.max(0, this.spread - W.spread.recover * dt);
    const aimFactor = this.aiming ? 0.35 : 1;
    const totalSpread = (W.spread.base + moveSpread + this.spread) * aimFactor;

    // ---------- reload ----------
    if (look.reload) this.startReload();
    if (this.reloading) {
      this.reloadT += dt;
      const rt = W.reload;
      if (this.reloadT >= rt) {
        const need = W.mag - this.mag;
        const take = Math.min(need, this.reserve);
        this.state.mag += take;
        this.state.reserve -= take;
        this.reloading = false;
        this.hud.setAmmo(this.mag, this.reserve, false);
        this.hud.setReloadProgress(0, false);
      } else {
        this.hud.setReloadProgress(this.reloadT / rt, true);
      }
    }

    // ---------- fire ----------
    const now = state.time;
    const rpmDelay = 60 / W.rpm;
    const wantsFire = W.auto ? this.input.fireHeld : this.input.firePressed;
    if (wantsFire && state.mode === 'playing' && this.swapT <= 0) {
      if (this.reloading) { /* wait for the reload */ }
      else if (W.melee) {
        if (now - this.lastShot >= rpmDelay) this.meleeAttack();
      } else if (this.mag <= 0) {
        if (now - this.lastShot > 0.35) {
          this.lastShot = now;
          this.sfx.play('empty');
          this.startReload();
        }
      } else if (now - this.lastShot >= rpmDelay) {
        this.shoot(totalSpread, now);
      }
    }
    this.input.firePressed = false;

    // ---------- projectiles ----------
    this.updateProjectiles(dt);

    // ---------- health regen ----------
    if (now - this.lastDamage > P.regenDelay && this.health < P.maxHealth) {
      this.health = Math.min(P.maxHealth, this.health + P.regenRate * dt);
      this.hud.setHealth(this.health);
    }

    this.syncCamera(dt, state);
    this.updateViewmodel(dt);
  }

  syncCamera(dt, state) {
    const cam = this.camera;
    const bobX = Math.sin(this.bobT) * 0.022 * this.bobAmt * (1 - this.aimBlend);
    const bobY = Math.abs(Math.cos(this.bobT)) * 0.028 * this.bobAmt * (1 - this.aimBlend);
    const shakeX = (Math.random() - 0.5) * this.shake * 0.06;
    const shakeY = (Math.random() - 0.5) * this.shake * 0.06;
    cam.position.set(this.pos.x + bobX + shakeX, this.pos.y + this.eyeHeight + bobY + shakeY, this.pos.z);
    cam.rotation.set(
      this.pitch + this.recoilPitch,
      this.yaw + this.recoilYaw,
      Math.sin(this.bobT) * 0.006 * this.bobAmt + (this.sprinting ? -0.012 : 0)
    );
    cam.rotation.order = 'YXZ';

    const W = this.weapon;
    const zoom = W.zoom || 1;
    let fovTarget = this.sprinting ? CFG.render.fovSprint : CFG.render.fov;
    if (this.aimBlend > 0.01 && zoom > 1) fovTarget = CFG.render.fov / zoom;
    if (Math.abs(cam.fov - fovTarget) > 0.05) {
      cam.fov += (fovTarget - cam.fov) * Math.min(1, (dt || 0.016) * 9);
      cam.updateProjectionMatrix();
    }
  }

  updateViewmodel(dt) {
    if (!this.viewGun) return;
    const W = this.weapon;
    const g = this.viewGun;
    const bobX = Math.sin(this.bobT) * 0.014 * this.bobAmt;
    const bobY = Math.abs(Math.cos(this.bobT)) * 0.012 * this.bobAmt;
    const rt = W.reload || 1;
    const reloadDip = this.reloading ? Math.sin(Math.min(1, this.reloadT / rt) * Math.PI) * 0.32 : 0;
    const reloadRoll = this.reloading ? Math.sin(Math.min(1, this.reloadT / rt) * Math.PI) * 0.5 : 0;
    const swapDip = this.swapT > 0 ? this.swapT / 0.42 * 0.28 : 0;
    const sprintDip = this.sprinting ? 0.1 : 0;

    this.kick = Math.max(0, this.kick - dt * 9);
    const k = this.kick * (this.kickScale || 1);

    const aimX = this.viewBase.x * (1 - this.aimBlend * 0.82);
    const aimY = this.viewBase.y * (1 - this.aimBlend * 0.5);

    g.position.set(
      aimX + this.swayX * (1 - this.aimBlend) + bobX,
      aimY + this.swayY + bobY - reloadDip - swapDip - sprintDip,
      this.viewBase.z + k * 0.055
    );
    g.rotation.set(
      k * 0.16 + reloadDip * 0.9 - 0.02,
      (0.16 - this.swayX * 1.6) * (1 - this.aimBlend),
      reloadRoll - this.swayX * 0.8 + 0.03
    );
    if (this.viewGunSpec && this.viewGunSpec.mats.skin.animated) {
      const m = this.viewGunSpec.mats.accent;
      const t = performance.now() * 0.001;
      m.emissive.setHSL((t * 0.15) % 1, 0.9, 0.55);
      m.color.setHSL((t * 0.15) % 1, 0.9, 0.6);
    }
  }

  startReload() {
    const W = this.weapon;
    if (W.melee || this.reloading || this.mag >= W.mag || this.reserve <= 0) return;
    this.reloading = true;
    this.reloadT = 0;
    this.sfx.play('reload', null, 1, null, W.cat);
    this.hud.setReloadProgress(0.001, true);
  }

  meleeAttack() {
    const W = this.weapon;
    this.lastShot = this.time || 0;
    this.shots++;
    this.sfx.play('swing', null, 1, null, W.cat);
    this.kick = 1;
    const cam = this.camera;
    cam.getWorldDirection(_dir);
    const origin = cam.position;
    const wallT = rayWorld(this.world.colliders, origin, _dir, W.range);
    const hit = this.bots.raycast(origin, _dir, Math.min(W.range, wallT));
    if (hit.bot) {
      const dmg = W.dmg;
      this.hits++;
      this.fx.impact(_tmp.copy(origin).addScaledVector(_dir, hit.dist), 0xff6040, 0.6);
      const killed = this.bots.damage(hit.bot, dmg, false, this.pos);
      this.hud.hitmarker(killed);
      this.sfx.play('hit');
      if (killed) { this.onKill && this.onKill(hit.bot, false); }
    }
  }

  shoot(spread, now) {
    const W = this.weapon;
    this.lastShot = now;
    this.state.mag--;
    this.shots++;
    this.hud.setAmmo(this.mag, this.reserve, this.reloading);

    const cam = this.camera;
    cam.getWorldDirection(_dir);

    if (W.projectile) {
      this.fireProjectile(W);
      this.applyRecoil(W);
      return;
    }

    // touch aim assist
    if (this.input.touchMode && W.cat !== 'shotgun') {
      let best = null, bestDot = Math.cos(0.05);
      for (const bot of this.bots.bots) {
        if (bot.dead || bot.team === 'blue') continue;
        _tmp.set(bot.pos.x, bot.pos.y + 1.0, bot.pos.z).sub(cam.position);
        const d = _tmp.length();
        if (d > 60) continue;
        _tmp.multiplyScalar(1 / d);
        const dot = _tmp.dot(_dir);
        if (dot > bestDot) { bestDot = dot; best = bot; }
      }
      if (best) {
        _tmp.set(best.pos.x, best.pos.y + 1.0, best.pos.z).sub(cam.position).normalize();
        _dir.lerp(_tmp, 0.45).normalize();
      }
    }

    _right.set(1, 0, 0).applyQuaternion(cam.quaternion);
    _up.set(0, 1, 0).applyQuaternion(cam.quaternion);

    const pellets = W.pellets || 1;
    let anyHit = false, anyKill = false, headHit = false, hitBot = null;
    for (let p = 0; p < pellets; p++) {
      const dir = _dir.clone();
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * spread;
      dir.addScaledVector(_right, Math.cos(a) * r).addScaledVector(_up, Math.sin(a) * r).normalize();

      const origin = cam.position;
      const wallT = rayWorld(this.world.colliders, origin, dir, W.range);
      const hit = this.bots.raycast(origin, dir, Math.min(W.range, wallT), 'blue');
      const end = new THREE.Vector3().copy(origin).addScaledVector(dir, hit.bot ? hit.dist : Math.min(W.range, wallT));
      if (p === 0 || Math.random() > 0.5) this.fx.tracer(origin.clone().addScaledVector(dir, 1.2), end, 0xffe0a0);

      if (hit.bot) {
        const dmg = Math.round(W.dmg * (hit.head ? W.headMult : 1) * (0.85 + Math.random() * 0.3));
        this.hits++;
        anyHit = true;
        if (hit.head) headHit = true;
        this.fx.impact(end, 0xff5040, 0.5);
        hitBot = hit.bot;
        const killed = this.bots.damage(hit.bot, dmg, hit.head, this.pos);
        if (killed) anyKill = true;
      } else if (wallT < W.range) {
        this.fx.impact(end, 0xd8c8a8, 0.35);
      }
    }

    _muz.copy(cam.position).addScaledVector(_right, 0.14).addScaledVector(_up, -0.11).addScaledVector(_dir, 0.6);
    this.fx.muzzle(_muz, W.cat === 'shotgun' ? 0.9 : 0.55, 0xffc070, true);
    this.sfx.play('shot', null, 1, null, W.cat, W.sound && W.sound.pitch);
    if (anyHit) {
      this.hud.hitmarker(anyKill);
      this.sfx.play(anyKill ? 'kill' : 'hit');
      if (anyKill) { this.onKill && this.onKill(hitBot, headHit); }
    }
    this.applyRecoil(W);
    this.shake = Math.min(1, this.shake + 0.1);
  }

  applyRecoil(W) {
    this.recoilVelPitch += W.recoil.pitch * (0.8 + Math.random() * 0.5) * 9;
    this.recoilVelYaw += (Math.random() - 0.5) * W.recoil.kick * 7;
    this.spread = Math.min(W.spread.max, this.spread + W.spread.perShot);
    this.kick = 1;
    this.shake = Math.min(1, this.shake + 0.12);
  }

  fireProjectile(W) {
    const cam = this.camera;
    cam.getWorldDirection(_dir);
    const origin = cam.position.clone().addScaledVector(_dir, 0.6);
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(W.projectile === 'rocket' ? 0.12 : 0.09, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xffb060, emissive: 0xff7030, emissiveIntensity: 1.4 })
    );
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      pos: mesh.position,
      vel: _dir.clone().multiplyScalar(W.projectile === 'rocket' ? 42 : 30).add(new THREE.Vector3(0, W.projectile === 'grenade' ? 3.2 : 0.6, 0)),
      life: 4,
      W,
    });
    this.fx.muzzle(origin, 0.9, 0xffa040, true);
    this.sfx.play('shot', null, 1, null, 'heavy', 0.7);
    this.shake = Math.min(1, this.shake + 0.35);
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.W.projectile === 'grenade') p.vel.y -= 18 * dt;
      p.pos.addScaledVector(p.vel, dt);
      let exploded = p.life <= 0;
      // world hit
      const dir = p.vel.clone().normalize();
      if (rayWorld(this.world.colliders, p.pos, dir, 0.6) < 0.6) exploded = true;
      // bot hit
      for (const bot of this.bots.bots) {
        if (bot.dead || bot.team === 'blue') continue;
        if (p.pos.distanceTo(new THREE.Vector3(bot.pos.x, bot.pos.y + 1, bot.pos.z)) < 1.1) { exploded = true; break; }
      }
      if (exploded) {
        this.explode(p.pos.clone(), p.W);
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  explode(pos, W) {
    this.fx.impact(pos, 0xffa040, 3.2);
    this.fx.muzzle(pos, 3.6, 0xffb060, true);
    this.sfx.play('explode');
    const r = W.splash || 3.5;
    this.shake = Math.min(1, this.shake + 0.8 * Math.max(0, 1 - pos.distanceTo(this.pos) / 20));
    for (const bot of this.bots.bots) {
      if (bot.dead || bot.team === 'blue') continue;
      const d = pos.distanceTo(new THREE.Vector3(bot.pos.x, bot.pos.y + 1, bot.pos.z));
      if (d < r) {
        const dmg = Math.round((W.splashDmg || W.dmg) * (1 - d / r) + 10);
        const killed = this.bots.damage(bot, dmg, false, this.pos);
        if (killed) this.onKill && this.onKill(bot, false);
      }
    }
    // self damage if you fire at your feet
    const selfD = pos.distanceTo(new THREE.Vector3(this.pos.x, this.pos.y + 1, this.pos.z));
    if (selfD < r * 0.75) this.takeDamage(Math.round((W.splashDmg || 60) * (1 - selfD / (r * 0.75)) * 0.5), pos);
  }

  takeDamage(dmg, fromPos) {
    if (!this.alive) return;
    this.health -= dmg;
    this.lastDamage = this.time || 0;
    this.dmgFlash = 1;
    this.shake = Math.min(1, this.shake + 0.35);
    const ang = Math.atan2(fromPos.x - this.pos.x, fromPos.z - this.pos.z);
    this.hud.flashDamage(ang - this.yaw);
    this.hud.setHealth(Math.max(0, this.health));
    this.sfx.play('hurt');
    if (this.health <= 0) {
      this.health = 0;
      this.alive = false;
      this.onDeath && this.onDeath();
    }
  }
}
