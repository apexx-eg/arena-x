import * as THREE from 'three';
import { CFG } from './config.js';
import { createSoldier } from './humanoid.js';
import { collideCircle, groundHeightAt, hasLineOfSight, rayWorld } from './world.js';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();

function rand(a, b) { return a + Math.random() * (b - a); }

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

// ---------------------------------------------------------------------------
// Bots with a proper little brain: they hear shots, investigate, flank, take
// cover, and their aim is governed by the difficulty preset.
// ---------------------------------------------------------------------------
export class Bots {
  constructor(scene, world, fx, sfx) {
    this.scene = scene;
    this.world = world;
    this.fx = fx;
    this.sfx = sfx;
    this.bots = [];
    this.alive = 0;
    this.teamAlive = { red: 0, blue: 0 };
    this.noise = [];
    this.difficulty = CFG.difficulty.normal;
    this.palettes = {
      red: { armor: 0x8a3a34, armorDark: 0x3a1a18, accent: 0xff5533, visor: 0xff6a3c, metal: 0x9a8a80, cloth: 0x5a2a26 },
      blue: { armor: 0x2f5a7a, armorDark: 0x162a38, accent: 0x3fd0ff, visor: 0x6fe0ff, metal: 0x8aa0b0, cloth: 0x24404f },
    };
  }

  setDifficulty(name) {
    this.difficulty = CFG.difficulty[name] || CFG.difficulty.normal;
  }

  spawn(pos, opts = {}) {
    const team = opts.team || 'red';
    const rig = createSoldier({ shadowMap: this.world.blobShadowMap, palette: this.palettes[team] });
    rig.root.position.copy(pos);
    this.scene.add(rig.root);

    const D = this.difficulty;
    const b = {
      rig,
      pos: rig.root.position,
      vel: new THREE.Vector3(),
      yaw: Math.random() * Math.PI * 2,
      team,
      health: CFG.bots.health,
      state: 'patrol',
      node: null,
      nodeTimer: 0,
      shootCd: rand(0.8, 1.8),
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
      target: null,
      flankTimer: 0,
      flankPoint: null,
      coverPoint: null,
      alertPos: null,
      alertTimer: 0,
      reloadLeft: 0,
      accuracy: D.accuracy,
    };
    this.fx.spawnBeam(pos);
    this.sfx.play('spawn', pos, 0.45);
    this.bots.push(b);
    this.alive++;
    this.teamAlive[team]++;
    return b;
  }

  // hit test used by weapons
  raycast(origin, dir, maxDist, ignoreTeam) {
    let best = { dist: maxDist, bot: null, head: false };
    for (const b of this.bots) {
      if (b.dead || b.spawnT < 0.3) continue;
      if (ignoreTeam && b.team === ignoreTeam) continue;
      const p = b.pos;
      const bodyT = rayBox(origin, dir, p.x, p.y + 0.95, p.z, 0.30, 0.52, 0.30);
      const headT = raySphere(origin, dir, _v3.set(p.x, p.y + 1.56, p.z), 0.175);
      const legT = rayBox(origin, dir, p.x, p.y + 0.35, p.z, 0.26, 0.36, 0.26);
      let t = Math.min(bodyT, legT);
      let head = false;
      if (headT < t) { t = headT; head = true; }
      if (t < best.dist) {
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
    bot.react = Math.min(bot.react, 0.08);
    if (bot.state === 'patrol' || bot.state === 'investigate') bot.state = 'chase';
    if (fromPos) bot.alertPos = new THREE.Vector3(fromPos.x, 0, fromPos.z);
    if (bot.health <= 0) {
      bot.dead = true;
      bot.deadTime = 0;
      bot.state = 'dead';
      this.alive--;
      this.teamAlive[bot.team] = Math.max(0, this.teamAlive[bot.team] - 1);
      this.fx.impact(_v1.set(bot.pos.x, bot.pos.y + 1.1, bot.pos.z), 0xff7a24, 1.4);
      return true;
    }
    return false;
  }

  // the player (or anyone) fires: nearby bots come looking
  hearNoise(pos, radius = CFG.bots.hearingRange) {
    for (const b of this.bots) {
      if (b.dead) continue;
      const d = b.pos.distanceTo(pos);
      if (d > radius) continue;
      // walls muffle the noise a bit
      const los = hasLineOfSight(this.world.colliders, _v1.set(b.pos.x, b.pos.y + 1.5, b.pos.z), pos);
      const eff = los ? radius : radius * 0.65;
      if (d > eff) continue;
      if (b.state === 'engage' || b.state === 'cover') continue;
      b.alertPos = new THREE.Vector3(pos.x + rand(-3, 3), 0, pos.z + rand(-3, 3));
      b.alertTimer = 6;
      if (b.state === 'patrol') b.state = 'investigate';
      b.node = null;
    }
  }

  pickNode(from, avoid) {
    const nodes = this.world.patrolNodes;
    if (!nodes.length) return from.clone();
    let best = null, bestScore = -Infinity;
    for (let i = 0; i < 6; i++) {
      const n = nodes[(Math.random() * nodes.length) | 0];
      const d = n.distanceTo(from);
      let score = -Math.abs(d - 16) + Math.random() * 6;
      if (avoid) {
        const da = n.distanceTo(avoid);
        score += Math.min(da, 30) * 0.35;
      }
      if (score > bestScore) { bestScore = score; best = n; }
    }
    return best;
  }

  // a point that puts the bot behind the player's back / on a flank
  pickFlank(from, player) {
    const nodes = this.world.patrolNodes;
    if (!nodes.length) return null;
    const playerFwd = new THREE.Vector3(Math.sin(player.yaw + Math.PI), 0, Math.cos(player.yaw + Math.PI));
    let best = null, bestScore = -Infinity;
    for (let i = 0; i < 10; i++) {
      const n = nodes[(Math.random() * nodes.length) | 0];
      const d = n.distanceTo(player.pos);
      if (d < 8 || d > 26) continue;
      const toNode = _v1.copy(n).sub(player.pos).setY(0).normalize();
      const behind = -toNode.dot(playerFwd); // 1 = directly behind the player
      const travel = n.distanceTo(from);
      const score = behind * 8 - travel * 0.25 + Math.random() * 2;
      if (score > bestScore) { bestScore = score; best = n; }
    }
    return best;
  }

  findCover(from, threat) {
    let best = null, bestD = Infinity;
    for (const c of this.world.coverPoints) {
      const d = c.pos.distanceTo(from);
      if (d > 22 || d < 2) continue;
      // must actually block the threat's line of sight
      const eye = _v2.set(c.pos.x, c.pos.y + 1.5, c.pos.z);
      if (hasLineOfSight(this.world.colliders, threat, eye)) continue;
      if (d < bestD) { bestD = d; best = c; }
    }
    return best;
  }

  enemiesOf(bot, player, includePlayer) {
    const list = [];
    if (includePlayer && player.alive && bot.team !== 'blue') list.push({ isPlayer: true, pos: player.pos, eye: player.eyeHeight, obj: player });
    for (const o of this.bots) {
      if (o === bot || o.dead || o.team === bot.team) continue;
      list.push({ isPlayer: false, pos: o.pos, eye: 1.55, obj: o });
    }
    return list;
  }

  update(dt, player, onPlayerHit, opts = {}) {
    const C = CFG.bots;
    const D = this.difficulty;
    const allowPlayerTarget = opts.allowPlayerTarget !== false;

    for (let i = this.bots.length - 1; i >= 0; i--) {
      const b = this.bots[i];
      b.spawnT += dt;

      if (b.dead) {
        b.deadTime += dt;
        b.rig.update(dt, { dead: true, deadTime: b.deadTime });
        if (b.deadTime > 3.4) {
          this.scene.remove(b.rig.root);
          b.rig.dispose();
          this.bots.splice(i, 1);
        }
        continue;
      }

      b.hitFlash = Math.max(0, b.hitFlash - dt * 4.5);
      b.kick = Math.max(0, b.kick - dt * 6);
      b.alertTimer = Math.max(0, b.alertTimer - dt);
      b.reloadLeft = Math.max(0, b.reloadLeft - dt);

      // ---- pick a target ----
      const enemies = this.enemiesOf(b, player, allowPlayerTarget);
      let target = null, bestScore = -Infinity, dist = 999, los = false;
      const eye = _v3.set(b.pos.x, b.pos.y + 1.55, b.pos.z);
      for (const e of enemies) {
        const d = Math.hypot(e.pos.x - b.pos.x, e.pos.z - b.pos.z);
        if (d > C.sightRange) continue;
        const eEye = new THREE.Vector3(e.pos.x, e.pos.y + e.eye, e.pos.z);
        const visible = hasLineOfSight(this.world.colliders, eye, eEye);
        const facing = new THREE.Vector3(Math.sin(b.yaw), 0, Math.cos(b.yaw));
        const toE = new THREE.Vector3(e.pos.x - b.pos.x, 0, e.pos.z - b.pos.z).normalize();
        const inFov = facing.dot(toE) > C.fovDot;
        const alerted = b.alertTimer > 0 || b.state === 'engage' || b.state === 'chase';
        if (!visible) continue;
        if (!inFov && !alerted) continue;
        const score = (e.isPlayer ? 6 : 0) - d * 0.1;
        if (score > bestScore) { bestScore = score; target = e; dist = d; los = true; }
      }
      if (target) b.target = target;
      else if (b.target && b.target.obj && (b.target.obj.dead || (b.target.isPlayer && !player.alive))) b.target = null;

      const desired = new THREE.Vector3();
      let speedTarget = 0;

      // ---- state machine ----
      if (b.health < C.coverHealth && b.reloadLeft <= 0 && Math.random() < 0.02) b.wantCover = true;
      if (b.health > C.coverHealth + 20) b.wantCover = false;

      if (los && target) {
        if (b.state !== 'engage' && b.state !== 'cover') {
          b.state = 'engage';
          b.react = rand(D.react[0], D.react[1]);
          // a share of engagements start with a flank instead of a straight rush
          if (Math.random() < D.flankChance) {
            const fp = this.pickFlank(b.pos, b.target.isPlayer ? player : { pos: b.target.pos, yaw: 0 });
            if (fp) { b.flankPoint = fp; b.state = 'flank'; b.flankTimer = 7; }
          }
        }
        const targetPos = new THREE.Vector3(target.pos.x, target.pos.y, target.pos.z);
        const aimYaw = Math.atan2(targetPos.x - b.pos.x, targetPos.z - b.pos.z);
        let diff = ((aimYaw - b.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        b.yaw += diff * Math.min(1, dt * (b.state === 'flank' ? 4 : 7));

        b.strafeTimer -= dt;
        if (b.strafeTimer <= 0) { b.strafe = -b.strafe; b.strafeTimer = rand(1.0, 2.4); }
        const strafeDir = new THREE.Vector3(Math.cos(aimYaw), 0, -Math.sin(aimYaw)).multiplyScalar(b.strafe);
        const radial = new THREE.Vector3(targetPos.x - b.pos.x, 0, targetPos.z - b.pos.z).normalize();

        if (b.wantCover && b.state !== 'flank') {
          if (!b.coverPoint) b.coverPoint = this.findCover(b.pos, new THREE.Vector3(targetPos.x, targetPos.y + 1.5, targetPos.z));
          if (b.coverPoint) {
            desired.copy(b.coverPoint.pos).sub(b.pos).setY(0);
            if (desired.length() > 0.6) { desired.normalize(); speedTarget = C.speedChase; }
            else { desired.set(0, 0, 0); b.state = 'cover'; }
          }
        } else if (b.state === 'flank' && b.flankPoint) {
          desired.copy(b.flankPoint).sub(b.pos).setY(0);
          const fd = desired.length();
          if (fd > 1.6) { desired.normalize(); speedTarget = C.speedSprint * D.speed; }
          else { b.state = 'engage'; b.flankPoint = null; }
          b.flankTimer -= dt;
          if (b.flankTimer <= 0) { b.state = 'engage'; b.flankPoint = null; }
        } else {
          b.state = 'engage';
          let bias = 0;
          if (dist > 20) bias = 1;
          else if (dist < 7) bias = -1;
          desired.copy(radial).multiplyScalar(bias * 0.9).add(strafeDir.multiplyScalar(0.85));
          if (desired.lengthSq() > 0.01) desired.normalize();
          speedTarget = C.speedStrafe * D.speed;
        }

        // shooting
        if (b.react <= 0 && b.reloadLeft <= 0) {
          if (b.burstLeft > 0) {
            b.burstCd -= dt;
            if (b.burstCd <= 0) {
              this.fireAt(b, target, dist, onPlayerHit);
              b.burstLeft--;
              b.burstCd = 0.1;
              if (b.burstLeft <= 0) b.shootCd = rand(D.fireInterval[0], D.fireInterval[1]);
            }
          } else {
            b.shootCd -= dt;
            if (b.shootCd <= 0) {
              b.burstLeft = Math.round(rand(C.burst[0], C.burst[1]));
              b.burstCd = 0;
            }
          }
        }
      } else {
        // no line of sight: investigate the noise, otherwise patrol
        let goal = null;
        if (b.alertPos && b.alertTimer > 0) {
          goal = b.alertPos;
          if (b.pos.distanceTo(goal) < 2.5) { b.alertPos = null; b.alertTimer = 0; }
          if (b.state !== 'chase') b.state = 'chase';
        } else if (b.target) {
          b.state = 'chase';
          goal = b.target.pos;
        } else if (b.state === 'engage' || b.state === 'flank' || b.state === 'cover') {
          b.state = 'chase';
          b.node = this.pickNode(b.pos, player.pos);
        } else {
          b.state = 'patrol';
          if (!b.node || b.node.distanceTo(b.pos) < 1.6) b.node = this.pickNode(b.pos, null);
          goal = b.node;
        }
        if (goal) {
          desired.copy(goal).sub(b.pos).setY(0);
          if (desired.lengthSq() > 0.01) desired.normalize();
          speedTarget = (b.state === 'chase' ? C.speedChase : C.speedPatrol) * D.speed;
          const aimYaw = Math.atan2(desired.x, desired.z);
          let diff = ((aimYaw - b.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          b.yaw += diff * Math.min(1, dt * 4.5);
        }
        b.shootCd = Math.min(b.shootCd, 0.4);
      }

      b.react = Math.max(0, b.react - dt);

      // separation
      for (const o of this.bots) {
        if (o === b || o.dead) continue;
        const dx = b.pos.x - o.pos.x, dz = b.pos.z - o.pos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < 1.3 && d2 > 1e-5) {
          const d = Math.sqrt(d2);
          desired.x += (dx / d) * 0.8;
          desired.z += (dz / d) * 0.8;
        }
      }

      // ---- integrate ----
      const accel = 12;
      b.vel.x += (desired.x * speedTarget - b.vel.x) * Math.min(1, accel * dt);
      b.vel.z += (desired.z * speedTarget - b.vel.z) * Math.min(1, accel * dt);
      b.vel.y -= CFG.player.gravity * dt;

      b.pos.x += b.vel.x * dt;
      b.pos.z += b.vel.z * dt;
      b.pos.y += b.vel.y * dt;

      collideCircle(this.world.colliders, b.pos, 0.38, b.pos.y, 1.75, 0.55);
      const gh = groundHeightAt(this.world.colliders, b.pos.x, b.pos.z, 0.38, b.pos.y + 0.6);
      if (b.pos.y <= gh + 0.001) { b.pos.y = gh; b.vel.y = 0; }
      const bnd = this.world.bounds;
      b.pos.x = THREE.MathUtils.clamp(b.pos.x, bnd.minX + 1, bnd.maxX - 1);
      b.pos.z = THREE.MathUtils.clamp(b.pos.z, bnd.minZ + 1, bnd.maxZ - 1);

      const moved = b.pos.distanceTo(b.lastPos);
      if (speedTarget > 0.5 && moved < 0.012) {
        b.stuckTimer += dt;
        if (b.stuckTimer > 0.7) {
          b.node = this.pickNode(b.pos, null);
          b.flankPoint = null;
          b.coverPoint = null;
          b.stuckTimer = 0;
        }
      } else b.stuckTimer = 0;
      b.lastPos.copy(b.pos);

      b.rig.root.rotation.y = b.yaw;
      const horizSpeed = Math.hypot(b.vel.x, b.vel.z);
      const lookY = b.target ? b.target.pos.y + b.target.eye : b.pos.y + 1.5;
      b.aimPitch = Math.atan2(lookY - (b.pos.y + 1.55), Math.max(1, dist));
      b.rig.update(dt, {
        speed: horizSpeed,
        aiming: b.state === 'engage' || b.state === 'cover' || b.state === 'flank',
        aimPitch: b.aimPitch,
        kick: b.kick,
        hitFlash: b.hitFlash,
      });
      b.rig.blob.position.y = (gh - b.pos.y) + 0.02;
    }
  }

  fireAt(b, target, dist, onPlayerHit) {
    const D = this.difficulty;
    b.kick = 1;
    const eye = new THREE.Vector3(b.pos.x, b.pos.y + 1.5, b.pos.z);
    const aim = new THREE.Vector3(target.pos.x, target.pos.y + target.eye * 0.85, target.pos.z);
    const dir = aim.sub(eye).normalize();

    const m = new THREE.Vector3();
    b.rig.muzzle.getWorldPosition(m);

    // accuracy: close range is dangerous, moving targets are harder, and a
    // bot that just got shot is rattled for a moment
    const moving = target.isPlayer ? Math.min(1, Math.hypot(target.obj.vel.x, target.obj.vel.z) / 6) : 0;
    const chance = Math.max(0.06,
      D.accuracy - Math.max(0, dist - 9) * D.accuracyFalloff - moving * 0.12 - (b.hitFlash > 0.4 ? 0.15 : 0));
    const hit = Math.random() < chance;
    const spread = hit ? 0 : 0.07;
    dir.x += (Math.random() - 0.5) * spread;
    dir.y += (Math.random() - 0.5) * spread * 0.6;
    dir.z += (Math.random() - 0.5) * spread;
    dir.normalize();

    const wallT = rayWorld(this.world.colliders, m, dir, dist + 6);
    const end = new THREE.Vector3().copy(m).addScaledVector(dir, hit ? dist : Math.min(dist * 0.96 + 4, wallT));
    this.fx.tracer(m, end, 0xffb066);
    this.fx.muzzle(m, 0.5, 0xffa040);
    this.sfx.play('enemyShot', m, 0.5);

    if (hit) {
      const dmg = Math.round(rand(D.damage[0], D.damage[1]));
      if (target.isPlayer) onPlayerHit(dmg, b.pos);
      else {
        const killed = this.damage(target.obj, dmg, false, b.pos);
        if (killed && this.onBotKill) this.onBotKill(target.obj, b);
      }
    } else {
      this.fx.impact(end, 0xffcc88, 0.45);
    }
  }

  clear() {
    for (const b of this.bots) { this.scene.remove(b.rig.root); b.rig.dispose(); }
    this.bots.length = 0;
    this.alive = 0;
    this.teamAlive = { red: 0, blue: 0 };
  }
}
