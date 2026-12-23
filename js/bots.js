import * as THREE from 'three';
import { CFG } from './config.js?v=3';
import { createSoldier } from './humanoid.js?v=3';
import { collideCircle, groundHeightAt, hasLineOfSight } from './world.js?v=3';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();

function rand(a, b) { return a + Math.random() * (b - a); }

// ray vs axis-aligned box, returns t or Infinity
function rayBox(origin, dir, cx, cy, cz, hx, hy, hz) {
  let tmin = 0, tmax = Infinity;
  const o = [origin.x - cx, origin.y - cy, origin.z - cz];
  const d = [dir.x, dir.y, dir.z];
  const h = [hx, hy, hz];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-8) { if (Math.abs(o[i]) > h[i]) return Infinity; continue; }
    let t1 = (-h[i] - o[i]) / d[i], t2 = (h[i] - o[i]) / d[i];
    if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmin > tmax) return Infinity;
  }
  return tmin > 0 ? tmin : Infinity;
}
function raySphere(origin, dir, center, radius) {
  const ox = origin.x - center.x, oy = origin.y - center.y, oz = origin.z - center.z;
  const b = ox * dir.x + oy * dir.y + oz * dir.z;
  const c = ox * ox + oy * oy + oz * oz - radius * radius;
  const disc = b * b - c;
  if (disc < 0) return Infinity;
  const t = -b - Math.sqrt(disc);
  return t > 0 ? t : Infinity;
}

export class Bots {
  constructor(scene, world, fx, sfx) {
    this.scene = scene;
    this.world = world;
    this.fx = fx;
    this.sfx = sfx;
    this.bots = [];
    this.alive = 0;
    this.totalSpawned = 0;
    this.wave = 1;
  }

  spawn(pos, opts = {}) {
    const rig = createSoldier({ shadowMap: this.world.blobShadowMap });
    rig.root.position.copy(pos);
    this.scene.add(rig.root);

    const b = {
      rig,
      pos: rig.root.position,
      vel: new THREE.Vector3(),
      yaw: Math.random() * Math.PI * 2,
      health: CFG.bots.health,
      state: 'patrol',
      node: null,
      nodeTimer: 0,
      shootCd: rand(0.6, 1.6),
      burstLeft: 0,
      burstCd: 0,
      react: 0,
      strafe: Math.random() > 0.5 ? 1 : -1,
      strafeTimer: rand(1.2, 2.6),
      dead: false,
      deadTime: 0,
      hitFlash: 0,
      kick: 0,
      aimPitch: 0,
      stuckTimer: 0,
      lastPos: new THREE.Vector3().copy(pos),
      spawnT: 0,
    };
    // spawn-in effect
    this.fx.spawnBeam(pos);
    this.sfx.play('spawn', pos, 0.5);
    this.bots.push(b);
    this.alive++;
    this.totalSpawned++;
    return b;
  }

  // hit test used by the player's weapon
  raycast(origin, dir, maxDist) {
    let best = { dist: maxDist, bot: null, head: false };
    for (const b of this.bots) {
      if (b.dead || b.spawnT < 0.35) continue;
      const p = b.pos;
      const bodyT = rayBox(origin, dir, p.x, p.y + 0.95, p.z, 0.30, 0.52, 0.30);
      const headT = raySphere(origin, dir, _v3.set(p.x, p.y + 1.56, p.z), 0.175);
      const legT = rayBox(origin, dir, p.x, p.y + 0.35, p.z, 0.26, 0.36, 0.26);
      let t = Math.min(bodyT, legT);
      let head = false;
      if (headT < t) { t = headT; head = true; }
      if (t < best.dist) {
        // occlusion check
        _v1.copy(dir).multiplyScalar(t).add(origin);
        if (hasLineOfSight(this.world.colliders, origin, _v1)) best = { dist: t, bot: b, head };
      }
    }
    return best;
  }

  damage(bot, amount, head, fromPos) {
    if (bot.dead) return false;
    bot.health -= amount;
    bot.hitFlash = 1;
    bot.react = Math.min(bot.react, 0.1);
    if (bot.state === 'patrol') bot.state = 'chase';
    if (fromPos) {
      // react toward the shooter
      bot.yaw = Math.atan2(fromPos.x - bot.pos.x, fromPos.z - bot.pos.z);
    }
    if (bot.health <= 0) {
      bot.dead = true;
      bot.deadTime = 0;
      bot.state = 'dead';
      this.alive--;
      this.fx.impact(_v1.set(bot.pos.x, bot.pos.y + 1.1, bot.pos.z), 0xff7a24, 1.4);
      return true;
    }
    return false;
  }

  pickNode(from) {
    const nodes = this.world.patrolNodes;
    let best = null, bestScore = -Infinity;
    for (let i = 0; i < 4; i++) {
      const n = nodes[(Math.random() * nodes.length) | 0];
      const d = n.distanceTo(from);
      const score = -Math.abs(d - 14) + Math.random() * 6;
      if (score > bestScore) { bestScore = score; best = n; }
    }
    return best;
  }

  update(dt, player, onPlayerHit) {
    const C = CFG.bots;
    const playerEye = _v2.set(player.pos.x, player.pos.y + player.eyeHeight * 0.92, player.pos.z);

    for (let i = this.bots.length - 1; i >= 0; i--) {
      const b = this.bots[i];
      b.spawnT += dt;

      if (b.dead) {
        b.deadTime += dt;
        b.rig.update(dt, { dead: true, deadTime: b.deadTime });
        if (b.deadTime > 3.2) {
          this.scene.remove(b.rig.root);
          b.rig.dispose();
          this.bots.splice(i, 1);
        }
        continue;
      }

      b.hitFlash = Math.max(0, b.hitFlash - dt * 4.5);
      b.kick = Math.max(0, b.kick - dt * 6);

      const toPlayer = _v1.set(player.pos.x - b.pos.x, 0, player.pos.z - b.pos.z);
      const dist = toPlayer.length();
      const eye = new THREE.Vector3(b.pos.x, b.pos.y + 1.55, b.pos.z);
      const los = dist < C.sightRange && hasLineOfSight(this.world.colliders, eye, playerEye);

      // face direction vector
      const facing = new THREE.Vector3(Math.sin(b.yaw), 0, Math.cos(b.yaw));

      // -------- state machine --------
      if (los) {
        if (b.state !== 'engage') { b.state = 'engage'; b.react = rand(C.reactTime[0], C.reactTime[1]); }
      } else if (b.state === 'engage') {
        b.state = 'chase';
        b.node = this.pickNode(b.pos);
        b.nodeTimer = 0;
      }

      const desired = new THREE.Vector3();
      let speedTarget = 0;

      if (b.state === 'engage') {
        b.react = Math.max(0, b.react - dt);
        const aimYaw = Math.atan2(toPlayer.x, toPlayer.z);
        // smooth turn toward the player
        let diff = ((aimYaw - b.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        b.yaw += diff * Math.min(1, dt * 7);

        // strafe to feel alive
        b.strafeTimer -= dt;
        if (b.strafeTimer <= 0) { b.strafe = -b.strafe; b.strafeTimer = rand(1.0, 2.4); }

        const strafeDir = new THREE.Vector3(Math.cos(aimYaw), 0, -Math.sin(aimYaw)).multiplyScalar(b.strafe);
        const radial = toPlayer.clone().normalize();

        if (b.health < C.coverHealth && this.world.coverPoints.length) {
          // pull back toward cover
          let cp = null, cd = Infinity;
          for (const c of this.world.coverPoints) {
            const d = c.distanceTo(b.pos);
            if (d < cd && d > 3) { cd = d; cp = c; }
          }
          if (cp) {
            desired.copy(cp).sub(b.pos).setY(0).normalize();
            speedTarget = C.speedChase;
            if (cd < 1.6) { desired.set(0, 0, 0); speedTarget = 0; }
          }
        } else {
          // keep a comfortable range and strafe
          let forwardBias = 0;
          if (dist > 22) forwardBias = 1;
          else if (dist < 8) forwardBias = -1;
          desired.copy(radial).multiplyScalar(forwardBias * 0.9).add(strafeDir.multiplyScalar(0.85)).normalize();
          speedTarget = C.speedStrafe;
        }

        // shooting
        if (b.react <= 0) {
          if (b.burstLeft > 0) {
            b.burstCd -= dt;
            if (b.burstCd <= 0) {
              this.fireAt(b, player, dist, onPlayerHit);
              b.burstLeft--;
              b.burstCd = 0.105;
              if (b.burstLeft <= 0) b.shootCd = rand(C.fireInterval[0], C.fireInterval[1]);
            }
          } else {
            b.shootCd -= dt;
            if (b.shootCd <= 0) {
              b.burstLeft = Math.round(rand(C.burst[0], C.burst[1]));
              b.burstCd = 0;
            }
          }
        }
      } else if (b.state === 'chase' || b.state === 'patrol') {
        if (!b.node || b.node.distanceTo(b.pos) < 1.4) {
          b.node = this.pickNode(b.pos);
          b.nodeTimer = 0;
        }
        if (b.node) {
          desired.copy(b.node).sub(b.pos).setY(0);
          if (desired.lengthSq() > 0.01) desired.normalize();
          speedTarget = b.state === 'chase' ? C.speedChase : C.speedPatrol;
        }
        const aimYaw = Math.atan2(desired.x, desired.z);
        let diff = ((aimYaw - b.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        b.yaw += diff * Math.min(1, dt * 4.5);
        b.shootCd = Math.min(b.shootCd, 0.35);
      }

      // separation from other bots
      for (const o of this.bots) {
        if (o === b || o.dead) continue;
        const dx = b.pos.x - o.pos.x, dz = b.pos.z - o.pos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < 1.1 && d2 > 1e-5) {
          const d = Math.sqrt(d2);
          desired.x += (dx / d) * 0.7;
          desired.z += (dz / d) * 0.7;
        }
      }

      // ---- integrate ----
      const accel = 12;
      const targetVx = desired.x * speedTarget;
      const targetVz = desired.z * speedTarget;
      b.vel.x += (targetVx - b.vel.x) * Math.min(1, accel * dt);
      b.vel.z += (targetVz - b.vel.z) * Math.min(1, accel * dt);
      b.vel.y -= CFG.player.gravity * dt;

      b.pos.x += b.vel.x * dt;
      b.pos.z += b.vel.z * dt;
      b.pos.y += b.vel.y * dt;

      collideCircle(this.world.colliders, b.pos, 0.38, b.pos.y, 1.75, 0.55);
      const gh = groundHeightAt(this.world.colliders, b.pos.x, b.pos.z, 0.38, b.pos.y + 0.6);
      if (b.pos.y <= gh + 0.001) { b.pos.y = gh; b.vel.y = 0; }
      b.pos.x = THREE.MathUtils.clamp(b.pos.x, -34, 34);
      b.pos.z = THREE.MathUtils.clamp(b.pos.z, -34, 34);

      // unstick
      const moved = b.pos.distanceTo(b.lastPos);
      if (speedTarget > 0.5 && moved < 0.012) {
        b.stuckTimer += dt;
        if (b.stuckTimer > 0.8) { b.node = this.pickNode(b.pos); b.stuckTimer = 0; }
      } else b.stuckTimer = 0;
      b.lastPos.copy(b.pos);

      // animation
      b.rig.root.rotation.y = b.yaw;
      const horizSpeed = Math.hypot(b.vel.x, b.vel.z);
      b.aimPitch = Math.atan2(playerEye.y - (b.pos.y + 1.55), Math.max(1, dist));
      b.rig.update(dt, {
        speed: horizSpeed,
        aiming: b.state === 'engage' || b.state === 'chase',
        aimPitch: b.aimPitch,
        kick: b.kick,
        hitFlash: b.hitFlash,
      });
      // keep the blob shadow on the floor
      b.rig.blob.position.y = (gh - b.pos.y) + 0.02;
    }
  }

  fireAt(b, player, dist, onPlayerHit) {
    const C = CFG.bots;
    b.kick = 1;
    const eye = new THREE.Vector3(b.pos.x, b.pos.y + 1.5, b.pos.z);
    const aim = new THREE.Vector3(player.pos.x, player.pos.y + 1.2, player.pos.z);
    const dir = aim.sub(eye).normalize();

    // muzzle position in world space
    const m = new THREE.Vector3();
    b.rig.muzzle.getWorldPosition(m);

    const chance = Math.max(0.10, C.accuracy - Math.max(0, dist - 8) * C.accuracyFalloff);
    const hit = Math.random() < chance;
    const spread = hit ? 0 : 0.06;
    dir.x += (Math.random() - 0.5) * spread;
    dir.y += (Math.random() - 0.5) * spread * 0.6;
    dir.z += (Math.random() - 0.5) * spread;
    dir.normalize();

    const end = new THREE.Vector3().copy(m).addScaledVector(dir, hit ? dist : dist * 0.96 + 4);
    this.fx.tracer(m, end, 0xffb066);
    this.fx.muzzle(m, 0.55, 0xffa040);
    this.sfx.play('enemyShot', m, 0.55);

    if (hit) {
      const dmg = Math.round(rand(C.damage[0], C.damage[1]));
      onPlayerHit(dmg, b.pos, dist);
    } else {
      this.fx.impact(end, 0xffcc88, 0.5);
    }
  }

  clear() {
    for (const b of this.bots) { this.scene.remove(b.rig.root); b.rig.dispose(); }
    this.bots.length = 0;
    this.alive = 0;
    this.totalSpawned = 0;
    this.wave = 1;
  }
}
