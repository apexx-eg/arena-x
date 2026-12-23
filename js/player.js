import * as THREE from 'three';
import { CFG } from './config.js?v=3';
import { collideCircle, groundHeightAt, rayWorld } from './world.js?v=3';

const _dir = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _tmp = new THREE.Vector3();
const _muz = new THREE.Vector3();

function makeViewGun() {
  const g = new THREE.Group();
  const matDark = new THREE.MeshStandardMaterial({ color: 0x26313c, roughness: 0.46, metalness: 0.35 });
  const matBody = new THREE.MeshStandardMaterial({ color: 0x44596d, roughness: 0.34, metalness: 0.45 });
  const matMetal = new THREE.MeshStandardMaterial({ color: 0xb4c6d4, roughness: 0.22, metalness: 0.85 });
  const matGlow = new THREE.MeshStandardMaterial({ color: 0x4fe3d0, emissive: 0x2fd8c4, emissiveIntensity: 1.6, toneMapped: false });
  const matSkin = new THREE.MeshStandardMaterial({ color: 0x3a4a58, roughness: 0.88, metalness: 0.05 });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.115, 0.34), matBody);
  g.add(receiver);
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.028, 0.3), matDark);
  topRail.position.set(0, 0.072, 0.0);
  g.add(topRail);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.07, 0.24), matDark);
  guard.position.set(0, 0.012, 0.28);
  g.add(guard);
  for (let i = 0; i < 4; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.014, 0.028), matMetal);
    vent.position.set(0, 0.012, 0.2 + i * 0.055);
    g.add(vent);
  }
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.3, 10), matMetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.022, 0.44);
  g.add(barrel);
  const brake = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.06, 8), matDark);
  brake.rotation.x = Math.PI / 2;
  brake.position.set(0, 0.022, 0.57);
  g.add(brake);

  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.19, 0.075), matDark);
  mag.position.set(0, -0.135, 0.03);
  mag.rotation.x = 0.2;
  g.add(mag);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.15, 0.07), matDark);
  grip.position.set(0, -0.11, -0.11);
  grip.rotation.x = -0.35;
  g.add(grip);

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.085, 0.17), matBody);
  stock.position.set(0, 0.005, -0.25);
  g.add(stock);

  const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.08, 12), matDark);
  optic.rotation.x = Math.PI / 2;
  optic.position.set(0, 0.108, -0.02);
  g.add(optic);
  const lensFront = new THREE.Mesh(new THREE.CircleGeometry(0.015, 14), matGlow);
  lensFront.position.set(0, 0.108, 0.022);
  lensFront.rotation.y = Math.PI;
  g.add(lensFront);
  const lensBack = new THREE.Mesh(new THREE.CircleGeometry(0.015, 14), matGlow);
  lensBack.position.set(0, 0.108, -0.062);
  g.add(lensBack);
  const opticMount = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.04, 0.06), matMetal);
  opticMount.position.set(0, 0.085, -0.02);
  g.add(opticMount);

  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.018, 0.11), matGlow);
  strip.position.set(0.038, -0.01, -0.02);
  g.add(strip);

  const handR = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.09, 0.085), matSkin);
  handR.position.set(0, -0.13, -0.11);
  g.add(handR);
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.16, 3, 8), matSkin);
  armR.rotation.set(1.05, 0.1, 0.1);
  armR.position.set(0.02, -0.2, -0.01);
  g.add(armR);

  const handL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.09), matSkin);
  handL.position.set(0, -0.05, 0.27);
  g.add(handL);
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.16, 3, 8), matSkin);
  armL.rotation.set(0.72, 0.0, -0.95);
  armL.position.set(-0.11, -0.15, 0.24);
  g.add(armL);

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.022, 0.6);
  g.add(muzzle);

  // the gun is modelled barrel-towards +z; the view camera looks down -z,
  // so flip it: the muzzle then points away from the player.
  g.rotation.y = Math.PI;
  const holder = new THREE.Group();
  holder.add(g);

  return { group: holder, muzzle, materials: { matGlow } };
}

export class Player {
  constructor(ctx) {
    Object.assign(this, ctx); // scene, camera, world, bots, fx, sfx, input, hud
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
    this.mag = CFG.weapon.magSize;
    this.reserve = CFG.weapon.reserve;
    this.reloading = false;
    this.reloadT = 0;
    this.lastDamage = -100;
    this.sprinting = false;
    this.alive = true;
    this.kills = 0;
    this.shots = 0;
    this.hits = 0;
    this.dmgFlash = 0;

    // viewmodel pass
    this.viewScene = new THREE.Scene();
    this.viewCam = new THREE.PerspectiveCamera(50, 1, 0.01, 6);
    const vHemi = new THREE.HemisphereLight(0xbcd6ee, 0x2a3038, 1.6);
    this.viewScene.add(vHemi);
    const vDir = new THREE.DirectionalLight(0xffd7ae, 2.4);
    vDir.position.set(1.2, 1.6, 1.0);
    this.viewScene.add(vDir);
    const vRim = new THREE.DirectionalLight(0x6fa8ff, 1.1);
    vRim.position.set(-1.4, 0.6, -0.8);
    this.viewScene.add(vRim);

    const vg = makeViewGun();
    this.viewGun = vg.group;
    this.viewMuzzle = vg.muzzle;
    this.viewScene.add(this.viewGun);
    this.viewBase = new THREE.Vector3(0.235, -0.215, -0.42);
    this.viewGun.position.copy(this.viewBase);
    this.swayX = 0; this.swayY = 0;
    this.kick = 0;
  }

  reset(spawn, yaw = Math.PI) {
    this.pos.copy(spawn);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.health = CFG.player.maxHealth;
    this.mag = CFG.weapon.magSize;
    this.reserve = CFG.weapon.reserve;
    this.reloading = false;
    this.reloadT = 0;
    this.kills = 0;
    this.shots = 0;
    this.hits = 0;
    this.alive = true;
    this.recoilPitch = this.recoilYaw = 0;
    this.recoilVelPitch = this.recoilVelYaw = 0;
    this.shake = 0;
    this.spread = 0;
    this.lastDamage = -100;
    this.camera.rotation.set(0, 0, 0);
    this.syncCamera(0);
  }

  // keep the weapon readable in both portrait and landscape
  layoutViewmodel(aspect) {
    const portrait = aspect < 1.0;
    const narrow = aspect < 1.15;
    const z = portrait ? -0.62 : -0.54;
    const vH = Math.tan((this.viewCam.fov * Math.PI) / 360) * Math.abs(z);
    const hH = vH * aspect;
    // sit the gun in the lower-right corner; pull it in when the frame is narrow
    const x = hH * (portrait ? 0.70 : 0.56);
    const y = -vH * (portrait ? 0.42 : 0.48);
    this.viewBase.set(x, y, z);
    const s = portrait ? 0.40 : 0.46;
    this.viewGun.scale.setScalar(s);
    this.viewPortrait = portrait;
    this.viewNarrow = narrow;
  }

  get speed2D() { return Math.hypot(this.vel.x, this.vel.z); }

  applyLook(look, dt) {
    const sens = this.input.touchMode ? 0.0034 : 0.0021;
    this.yaw -= look.lookX * sens;
    this.pitch -= look.lookY * sens;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -1.35, 1.25);
    // viewmodel sway from look movement
    const swayTargetX = THREE.MathUtils.clamp(-look.lookX * 0.00035, -0.03, 0.03);
    const swayTargetY = THREE.MathUtils.clamp(look.lookY * 0.00035, -0.03, 0.03);
    this.swayX += (swayTargetX - this.swayX) * Math.min(1, dt * 9);
    this.swayY += (swayTargetY - this.swayY) * Math.min(1, dt * 9);
  }

  update(dt, look, state) {
    const P = CFG.player;
    if (!this.alive) return;

    this.applyLook(look, dt);

    // ---------- wish direction ----------
    const mx = this.input.moveX, mz = this.input.moveZ;
    const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);
    // forward is -z in camera space
    let wishX = (-sinY * mz) + (cosY * mx);
    let wishZ = (-cosY * mz) - (sinY * mx);
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 1) { wishX /= wishLen; wishZ /= wishLen; }

    const wantSprint = this.input.sprint && mz > 0.4 && this.onGround && !this.reloading;
    this.sprinting = wantSprint;
    const maxSpeed = wantSprint ? P.sprint : P.walk;

    const accel = this.onGround ? P.accelGround : P.accelAir;
    const targetVx = wishX * maxSpeed;
    const targetVz = wishZ * maxSpeed;

    if (wishLen > 0.05) {
      this.vel.x += (targetVx - this.vel.x) * Math.min(1, accel * dt / maxSpeed * 2.2);
      this.vel.z += (targetVz - this.vel.z) * Math.min(1, accel * dt / maxSpeed * 2.2);
    } else if (this.onGround) {
      const f = Math.max(0, 1 - P.friction * dt);
      this.vel.x *= f;
      this.vel.z *= f;
      if (Math.abs(this.vel.x) < 0.02) this.vel.x = 0;
      if (Math.abs(this.vel.z) < 0.02) this.vel.z = 0;
    }

    // ---------- jump ----------
    if (look.jump && (this.onGround || this.coyote > 0)) {
      this.vel.y = P.jumpVel;
      this.onGround = false;
      this.coyote = 0;
    }

    // ---------- gravity ----------
    this.vel.y -= P.gravity * dt;
    if (this.vel.y < -30) this.vel.y = -30;

    // ---------- integrate ----------
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    this.pos.y += this.vel.y * dt;

    collideCircle(this.world.colliders, this.pos, this.radius, this.pos.y, this.height, P.stepHeight);
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, -34.5, 34.5);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, -34.5, 34.5);

    const gh = groundHeightAt(this.world.colliders, this.pos.x, this.pos.z, this.radius, this.pos.y + 0.55);
    if (this.pos.y <= gh + 0.001) {
      if (this.vel.y < -8) { this.shake = Math.min(1, -this.vel.y / 18); }
      this.pos.y = gh;
      this.vel.y = 0;
      this.onGround = true;
      this.coyote = 0.12;
    } else {
      this.onGround = false;
      this.coyote = Math.max(0, this.coyote - dt);
    }

    // push away from bots so you can't stand inside them
    for (const b of this.bots.bots) {
      if (b.dead) continue;
      const dx = this.pos.x - b.pos.x, dz = this.pos.z - b.pos.z;
      const d2 = dx * dx + dz * dz;
      const minD = this.radius + 0.42;
      if (d2 < minD * minD && d2 > 1e-6 && Math.abs(this.pos.y - b.pos.y) < 1.6) {
        const d = Math.sqrt(d2);
        this.pos.x = b.pos.x + (dx / d) * minD;
        this.pos.z = b.pos.z + (dz / d) * minD;
      }
    }

    // ---------- footsteps ----------
    const sp = this.speed2D;
    if (this.onGround && sp > 1.2) {
      this.stepDist += sp * dt;
      const stride = this.sprinting ? 2.6 : 2.1;
      if (this.stepDist > stride) {
        this.stepDist = 0;
        this.sfx.play('step', null, this.sprinting ? 0.9 : 0.6);
      }
    }

    // ---------- bob ----------
    const bobTarget = this.onGround ? Math.min(1, sp / P.walk) : 0;
    this.bobAmt += (bobTarget - this.bobAmt) * Math.min(1, dt * 8);
    this.bobT += dt * (this.sprinting ? 12.5 : 9.5);

    // ---------- recoil spring ----------
    this.recoilVelPitch += -this.recoilPitch * 130 * dt;
    this.recoilVelPitch *= Math.max(0, 1 - 13 * dt);
    this.recoilPitch += this.recoilVelPitch * dt;
    this.recoilVelYaw += -this.recoilYaw * 130 * dt;
    this.recoilVelYaw *= Math.max(0, 1 - 13 * dt);
    this.recoilYaw += this.recoilVelYaw * dt;

    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.dmgFlash = Math.max(0, this.dmgFlash - dt * 2);

    // ---------- spread ----------
    const W = CFG.weapon;
    const moveSpread = (sp / P.walk) * W.spreadMove + (this.onGround ? 0 : W.spreadAir);
    this.spread = Math.max(0, this.spread - W.spreadRecover * dt);
    const totalSpread = W.spreadBase + moveSpread + this.spread;

    // ---------- reload ----------
    if (look.reload) this.startReload();
    if (this.reloading) {
      this.reloadT += dt;
      if (this.reloadT >= W.reloadTime) {
        const need = W.magSize - this.mag;
        const take = Math.min(need, this.reserve);
        this.mag += take;
        this.reserve -= take;
        this.reloading = false;
        this.hud.setAmmo(this.mag, this.reserve, false);
        this.hud.setReloadProgress(0, false);
      } else {
        this.hud.setReloadProgress(this.reloadT / W.reloadTime, true);
      }
    }

    // ---------- fire ----------
    const rpmDelay = 60 / W.rpm;
    if (this.input.fireHeld && state.mode === 'playing') {
      if (this.reloading) { /* wait */ }
      else if (this.mag <= 0) {
        if (performance.now() / 1000 - this.lastShot > 0.35) {
          this.lastShot = performance.now() / 1000;
          this.sfx.play('empty');
          this.startReload();
        }
      } else if (performance.now() / 1000 - this.lastShot >= rpmDelay) {
        this.shoot(totalSpread);
      }
    }

    // ---------- health regen ----------
    const now = state.time;
    if (now - this.lastDamage > P.regenDelay && this.health < P.maxHealth) {
      this.health = Math.min(P.maxHealth, this.health + P.regenRate * dt);
      this.hud.setHealth(this.health);
    }

    this.syncCamera(dt, state);
    this.updateViewmodel(dt);
  }

  syncCamera(dt, state) {
    const cam = this.camera;
    const bobX = Math.sin(this.bobT) * 0.022 * this.bobAmt;
    const bobY = Math.abs(Math.cos(this.bobT)) * 0.028 * this.bobAmt;
    const shakeX = (Math.random() - 0.5) * this.shake * 0.06;
    const shakeY = (Math.random() - 0.5) * this.shake * 0.06;
    cam.position.set(
      this.pos.x + bobX + shakeX,
      this.pos.y + this.eyeHeight + bobY + shakeY,
      this.pos.z
    );
    cam.rotation.set(
      this.pitch + this.recoilPitch,
      this.yaw + this.recoilYaw,
      Math.sin(this.bobT) * 0.006 * this.bobAmt + (this.sprinting ? -0.012 : 0)
    );
    cam.rotation.order = 'YXZ';

    const fovTarget = this.sprinting ? CFG.render.fovSprint : CFG.render.fov;
    if (Math.abs(cam.fov - fovTarget) > 0.05) {
      cam.fov += (fovTarget - cam.fov) * Math.min(1, (dt || 0.016) * 7);
      cam.updateProjectionMatrix();
    }
  }

  updateViewmodel(dt) {
    const g = this.viewGun;
    const bobX = Math.sin(this.bobT) * 0.014 * this.bobAmt;
    const bobY = Math.abs(Math.cos(this.bobT)) * 0.012 * this.bobAmt;
    const reloadDip = this.reloading
      ? Math.sin(Math.min(1, this.reloadT / CFG.weapon.reloadTime) * Math.PI) * 0.32
      : 0;
    const reloadRoll = this.reloading
      ? Math.sin(Math.min(1, this.reloadT / CFG.weapon.reloadTime) * Math.PI) * 0.5
      : 0;

    this.kick = Math.max(0, this.kick - dt * 9);

    g.position.set(
      this.viewBase.x + this.swayX + bobX,
      this.viewBase.y + this.swayY + bobY - reloadDip,
      this.viewBase.z + this.kick * 0.055
    );
    g.rotation.set(
      this.kick * 0.16 + reloadDip * 0.9 - 0.02,
      0.16 - this.swayX * 1.6,
      reloadRoll - this.swayX * 0.8 + 0.03
    );
  }

  startReload() {
    const W = CFG.weapon;
    if (this.reloading || this.mag >= W.magSize || this.reserve <= 0) return;
    this.reloading = true;
    this.reloadT = 0;
    this.sfx.play('reload');
    this.hud.setReloadProgress(0.001, true);
  }

  shoot(spread) {
    const W = CFG.weapon;
    const now = performance.now() / 1000;
    this.lastShot = now;
    this.mag--;
    this.shots++;
    this.hud.setAmmo(this.mag, this.reserve, this.reloading);

    const cam = this.camera;
    cam.getWorldDirection(_dir);

    // touch aim assist
    if (this.input.touchMode) {
      let best = null, bestDot = Math.cos(0.055);
      for (const b of this.bots.bots) {
        if (b.dead) continue;
        _tmp.set(b.pos.x, b.pos.y + 1.0, b.pos.z).sub(cam.position);
        const d = _tmp.length();
        if (d > 55) continue;
        _tmp.multiplyScalar(1 / d);
        const dot = _tmp.dot(_dir);
        if (dot > bestDot) { bestDot = dot; best = b; }
      }
      if (best) {
        _tmp.set(best.pos.x, best.pos.y + 1.0, best.pos.z).sub(cam.position).normalize();
        _dir.lerp(_tmp, W.aimAssistTouch * 0.5).normalize();
      }
    }

    // random cone spread
    const s = spread;
    _right.set(1, 0, 0).applyQuaternion(cam.quaternion);
    _up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * s;
    _dir.addScaledVector(_right, Math.cos(a) * r).addScaledVector(_up, Math.sin(a) * r).normalize();

    const origin = cam.position;
    const wallT = rayWorld(this.world.colliders, origin, _dir, W.range);
    const hit = this.bots.raycast(origin, _dir, Math.min(W.range, wallT));
    const end = _tmp.copy(origin).addScaledVector(_dir, hit.bot ? hit.dist : Math.min(W.range, wallT));

    // muzzle flash just in front of the camera, offset to the barrel side
    const muzWorld = new THREE.Vector3()
      .copy(cam.position)
      .addScaledVector(_right, 0.14)
      .addScaledVector(_up, -0.11)
      .addScaledVector(_dir, 0.55);

    this.fx.muzzle(muzWorld, 0.55, 0xffc070, true);
    this.fx.tracer(muzWorld, end, 0xffe0a0);
    this.sfx.play('shot');

    if (hit.bot) {
      const dmg = Math.round(W.damage * (hit.head ? W.headMult : 1) * (0.82 + Math.random() * 0.36));
      this.hits++;
      this.fx.impact(end, 0xffb060, 0.45);
      const killed = this.bots.damage(hit.bot, dmg, hit.head, this.pos);
      this.hud.hitmarker(killed);
      this.sfx.play('hit');
      if (killed) {
        this.kills++;
        this.sfx.play('kill');
        this.onKill && this.onKill(hit.bot, hit.head);
      }
    } else if (wallT < W.range) {
      this.fx.impact(end, 0xd8c8a8, 0.4);
    }

    // recoil
    this.recoilVelPitch += W.recoilPitch * (0.8 + Math.random() * 0.5) * 9;
    this.recoilVelYaw += (Math.random() - 0.5) * W.recoilKick * 7;
    this.spread = Math.min(W.spreadMax, this.spread + W.spreadPerShot);
    this.kick = 1;
    this.shake = Math.min(1, this.shake + 0.12);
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
