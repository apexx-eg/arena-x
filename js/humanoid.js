import * as THREE from 'three';
import { buildBotGun } from './weapons.js';

// ---------------------------------------------------------------------------
// Stylised operator. Built from capsules, spheres and tapered cylinders so the
// silhouette reads as a person at distance, never as a stack of boxes.
// The API matches what bots.js and the menu expect:
//   root, body, hips, torso, head, gun, muzzle, armL/R {shoulder, elbow},
//   legL/R {hip, knee}, blob, materials, update(dt, state), dispose()
// ---------------------------------------------------------------------------
const cap = (r, len, seg = 12) => new THREE.CapsuleGeometry(r, len, 5, seg);
const sph = (r, w = 14, h = 12) => new THREE.SphereGeometry(r, w, h);

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.rough !== undefined ? opts.rough : 0.62,
    metalness: opts.metal !== undefined ? opts.metal : 0.32,
    emissive: opts.emissive !== undefined ? opts.emissive : 0x000000,
    emissiveIntensity: opts.emissiveIntensity || 0,
    toneMapped: opts.toneMapped !== false,
  });
}

export function createSoldier(opts = {}) {
  const palette = opts.palette || {
    armor: 0x46596e,
    armorDark: 0x2b3743,
    accent: 0xff7a24,
    visor: 0xff9a3c,
    metal: 0x8ea0b0,
    cloth: 0x33465a,
  };

  const mArmor = mat(palette.armor, { rough: 0.55, metal: 0.4 });
  const mDark = mat(palette.armorDark, { rough: 0.7, metal: 0.3 });
  const mCloth = mat(palette.cloth, { rough: 0.95, metal: 0.02 });
  const mMetal = mat(palette.metal, { rough: 0.35, metal: 0.85 });
  const mAccent = mat(palette.accent, { rough: 0.45, metal: 0.3, emissive: palette.accent, emissiveIntensity: 0.45 });
  const mVisor = mat(palette.visor, { rough: 0.2, metal: 0.1, emissive: palette.visor, emissiveIntensity: 2.4, toneMapped: false });

  const root = new THREE.Group();
  const body = new THREE.Group();     // everything above the feet
  root.add(body);

  // ---------------------------------------------------------------- hips
  const hips = new THREE.Group();
  hips.position.y = 0.95;
  body.add(hips);

  const pelvis = new THREE.Mesh(cap(0.135, 0.1, 12), mCloth);
  pelvis.scale.set(1.25, 1, 0.85);
  pelvis.position.y = 0.02;
  hips.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.075, 16), mDark);
  belt.scale.set(1.05, 1, 0.82);
  belt.position.y = 0.12;
  hips.add(belt);
  const buckle = new THREE.Mesh(sph(0.032, 10, 8), mMetal);
  buckle.position.set(0, 0.12, 0.15);
  hips.add(buckle);

  // pouches on the belt
  for (const x of [-0.13, 0.13]) {
    const pouch = new THREE.Mesh(cap(0.045, 0.06, 8), mDark);
    pouch.scale.set(1, 1, 0.7);
    pouch.position.set(x, 0.08, 0.1);
    hips.add(pouch);
  }
  // thigh holster
  const holster = new THREE.Mesh(cap(0.05, 0.1, 8), mDark);
  holster.scale.set(0.9, 1, 0.7);
  holster.position.set(0.16, -0.1, 0.06);
  hips.add(holster);

  // ---------------------------------------------------------------- torso
  const torso = new THREE.Group();
  torso.position.y = 0.16;
  hips.add(torso);

  // smooth chest: a scaled capsule, wider at the shoulders
  const chest = new THREE.Mesh(cap(0.145, 0.28, 14), mArmor);
  chest.scale.set(1.16, 1, 0.7);
  chest.position.y = 0.23;
  torso.add(chest);

  // abdominal plate
  const abs = new THREE.Mesh(cap(0.115, 0.12, 12), mCloth);
  abs.scale.set(1.05, 1, 0.66);
  abs.position.y = 0.04;
  torso.add(abs);

  // chest rig plate (rounded, not a slab)
  const plate = new THREE.Mesh(sph(0.14, 16, 12), mDark);
  plate.scale.set(0.94, 0.78, 0.34);
  plate.position.set(0, 0.27, 0.085);
  torso.add(plate);
  const plateGlow = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.018, 0.02), mAccent);
  plateGlow.position.set(0, 0.33, 0.185);
  torso.add(plateGlow);

  // pouches on the chest
  for (const x of [-0.09, 0.09]) {
    const p = new THREE.Mesh(cap(0.04, 0.055, 8), mDark);
    p.scale.set(1, 1, 0.6);
    p.position.set(x, 0.16, 0.135);
    torso.add(p);
  }

  // backpack
  const pack = new THREE.Mesh(cap(0.115, 0.16, 10), mCloth);
  pack.scale.set(1.1, 1, 0.62);
  pack.position.set(0, 0.26, -0.16);
  torso.add(pack);
  for (const x of [-0.07, 0.07]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.2, 10), mMetal);
    tank.position.set(x, 0.28, -0.24);
    torso.add(tank);
    const valve = new THREE.Mesh(sph(0.028, 8, 6), mAccent);
    valve.position.set(x, 0.39, -0.24);
    torso.add(valve);
  }

  // collar / neck
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.07, 14), mDark);
  collar.position.y = 0.45;
  torso.add(collar);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.08, 10), mCloth);
  neck.position.y = 0.5;
  torso.add(neck);

  // shoulder armour: domes that sit over the joint
  for (const side of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), mArmor);
    pad.position.set(0.215 * side, 0.38, 0);
    pad.scale.set(1.15, 0.95, 1.15);
    torso.add(pad);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 6, 16), mAccent);
    trim.position.set(0.215 * side, 0.36, 0);
    trim.rotation.x = Math.PI / 2;
    torso.add(trim);
  }

  // ---------------------------------------------------------------- head
  const head = new THREE.Group();
  head.position.y = 0.55;
  torso.add(head);

  const skull = new THREE.Mesh(sph(0.098, 16, 14), mDark);
  skull.scale.set(1, 1.08, 1.02);
  head.add(skull);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.112, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), mArmor);
  helmet.position.y = 0.012;
  helmet.scale.set(1.04, 1.08, 1.06);
  head.add(helmet);

  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.014, 6, 20), mMetal);
  brim.rotation.x = Math.PI / 2;
  brim.position.y = 0.026;
  head.add(brim);

  // visor: a band of sphere, emissive, wrapping the face
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.101, 18, 10, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.42, Math.PI * 0.2),
    mVisor
  );
  visor.scale.set(1.02, 1.06, 1.04);
  head.add(visor);
  const visorFrame = new THREE.Mesh(new THREE.TorusGeometry(0.099, 0.009, 6, 18, Math.PI * 0.9), mDark);
  visorFrame.rotation.set(Math.PI / 2, 0, Math.PI * 0.55);
  visorFrame.position.y = -0.008;
  head.add(visorFrame);

  const chin = new THREE.Mesh(cap(0.055, 0.02, 10), mDark);
  chin.scale.set(1.1, 1, 0.9);
  chin.position.set(0, -0.062, 0.055);
  head.add(chin);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 6), mMetal);
  antenna.position.set(0.085, 0.07, -0.03);
  antenna.rotation.z = -0.25;
  head.add(antenna);

  // ---------------------------------------------------------------- arms
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(0.225 * side, 0.37, 0);
    torso.add(shoulder);

    const upper = new THREE.Mesh(cap(0.052, 0.15, 10), mCloth);
    upper.position.y = -0.1;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.215;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(cap(0.046, 0.14, 10), mArmor);
    fore.position.y = -0.095;
    elbow.add(fore);
    const guard = new THREE.Mesh(cap(0.05, 0.05, 10), mDark);
    guard.scale.set(1.05, 1, 1.05);
    guard.position.set(0, -0.045, 0.012);
    elbow.add(guard);

    const hand = new THREE.Mesh(sph(0.048, 10, 8), mDark);
    hand.scale.set(0.85, 1.1, 0.9);
    hand.position.y = -0.19;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // ---------------------------------------------------------------- legs
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(0.105 * side, -0.03, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(cap(0.072, 0.2, 10), mCloth);
    thigh.position.y = -0.13;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.28;
    hip.add(knee);

    const kneePad = new THREE.Mesh(sph(0.062, 10, 8), mArmor);
    kneePad.scale.set(1, 0.85, 0.9);
    knee.add(kneePad);

    const shin = new THREE.Mesh(cap(0.058, 0.22, 10), mArmor);
    shin.position.y = -0.14;
    knee.add(shin);

    const boot = new THREE.Mesh(cap(0.058, 0.1, 10), mDark);
    boot.scale.set(1.1, 0.85, 1.5);
    boot.position.set(0, -0.3, 0.035);
    knee.add(boot);

    return { hip, knee, boot };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // ---------------------------------------------------------------- weapon
  const gunRig = buildBotGun();
  const gun = gunRig.group;
  gun.position.set(0.1, 0.16, 0.24);
  gun.rotation.set(0, 0, 0);
  torso.add(gun);
  const muzzle = gunRig.muzzle;

  // ---------------------------------------------------------------- shadow
  const shadowMat = new THREE.MeshBasicMaterial({
    map: opts.shadowMap || null, transparent: true, depthWrite: false, color: 0x000000, opacity: 0.5,
  });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), shadowMat);
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.02;
  blob.renderOrder = 1;
  root.add(blob);

  root.traverse((o) => { if (o.isMesh && o !== blob) { o.castShadow = false; o.receiveShadow = false; } });

  // ---------------------------------------------------------------- animation
  let phase = Math.random() * 6.28;
  const api = {
    root, body, hips, torso, head, muzzle, gun, blob, armL, armR, legL, legR,
    materials: { mArmor, mDark, mMetal, mAccent, mVisor, mCloth },
    speedFactor: 0,
    update(dt, st = {}) {
      const speed = st.speed || 0;
      const aiming = !!st.aiming;
      const dead = !!st.dead;
      const t = performance.now() * 0.001;

      const targetF = Math.min(1, speed / 4.2);
      api.speedFactor += (targetF - api.speedFactor) * Math.min(1, dt * 8);
      const sf = api.speedFactor;
      phase += dt * (2.2 + speed * 1.35);

      if (dead) {
        const k = Math.min(1, (st.deadTime || 0) / 0.6);
        const e = 1 - Math.pow(1 - k, 3);
        body.rotation.x = -e * Math.PI * 0.48;
        body.position.y = -e * 0.55;
        legL.hip.rotation.x = -e * 0.5;
        legR.hip.rotation.x = -e * 0.35;
        legL.knee.rotation.x = e * 1.1;
        legR.knee.rotation.x = e * 0.9;
        armL.shoulder.rotation.x = -e * 1.2;
        armR.shoulder.rotation.x = -e * 0.9;
        gun.rotation.x = -e * 0.6;
        blob.material.opacity = 0.5 * (1 - e * 0.8);
        return;
      }

      body.rotation.x = 0;
      body.position.y = 0;
      blob.material.opacity = 0.5;

      // ---- walk / run cycle ----
      const swing = 0.62 * sf;
      legL.hip.rotation.x = Math.sin(phase) * swing;
      legR.hip.rotation.x = -Math.sin(phase) * swing;
      legL.knee.rotation.x = Math.max(0, -Math.sin(phase + 0.5)) * 0.95 * sf;
      legR.knee.rotation.x = Math.max(0, -Math.sin(phase + Math.PI + 0.5)) * 0.95 * sf;

      const bob = Math.abs(Math.sin(phase)) * 0.03 * sf;
      hips.position.y = 0.95 + bob;
      hips.rotation.z = Math.sin(phase) * 0.03 * sf;
      hips.rotation.y = Math.sin(phase) * 0.05 * sf;
      torso.rotation.y = -Math.sin(phase) * 0.07 * sf;

      // ---- idle breathing ----
      const idle = 1 - sf;
      torso.position.y = 0.16 + Math.sin(t * 1.7) * 0.006 * idle;
      torso.rotation.x = 0.05 * sf + Math.sin(t * 1.7) * 0.012 * idle;

      // ---- arms ----
      const aimBlend = aiming ? 1 : 0;
      // right hand on the grip, left hand out on the handguard
      armR.shoulder.rotation.x = THREE.MathUtils.lerp(0.22 + Math.sin(phase) * 0.3 * sf, -1.16, aimBlend);
      armR.shoulder.rotation.y = THREE.MathUtils.lerp(0.1, -0.16, aimBlend);
      armR.shoulder.rotation.z = THREE.MathUtils.lerp(0.06, 0.18, aimBlend);
      armR.elbow.rotation.x = THREE.MathUtils.lerp(-0.3, -0.95, aimBlend);
      armL.shoulder.rotation.x = THREE.MathUtils.lerp(-(0.22 + Math.sin(phase) * 0.3 * sf) * 0.85, -1.3, aimBlend);
      armL.shoulder.rotation.y = THREE.MathUtils.lerp(-0.08, 0.34, aimBlend);
      armL.shoulder.rotation.z = THREE.MathUtils.lerp(-0.06, -0.22, aimBlend);
      armL.elbow.rotation.x = THREE.MathUtils.lerp(-0.3, -1.05, aimBlend);

      // gun follows the hands: lowered when walking, shouldered when aiming
      gun.position.set(
        THREE.MathUtils.lerp(0.16, 0.08, aimBlend),
        THREE.MathUtils.lerp(0.1, 0.2, aimBlend),
        THREE.MathUtils.lerp(0.22, 0.3, aimBlend)
      );
      gun.rotation.set(
        THREE.MathUtils.lerp(0.5, 0.0, aimBlend),
        THREE.MathUtils.lerp(-0.35, 0.0, aimBlend),
        THREE.MathUtils.lerp(0.35, 0.0, aimBlend)
      );

      head.rotation.x = THREE.MathUtils.clamp(-(st.aimPitch || 0), -0.5, 0.5) * (aiming ? 1 : 0.4);
      head.rotation.y = Math.sin(t * 0.6) * 0.06 * idle;

      const kick = st.kick || 0;
      gun.position.z -= kick * 0.05;
      gun.rotation.x += kick * 0.18;
      torso.rotation.x += kick * 0.04;

      const flash = st.hitFlash || 0;
      if (flash > 0) {
        mArmor.emissive.setHex(0xff5a3c);
        mArmor.emissiveIntensity = flash * 1.3;
        mCloth.emissive.setHex(0xff5a3c);
        mCloth.emissiveIntensity = flash * 0.8;
      } else {
        mArmor.emissiveIntensity = 0;
        mCloth.emissiveIntensity = 0;
      }
    },
    dispose() {
      root.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
      [mArmor, mDark, mMetal, mAccent, mVisor, mCloth].forEach((m) => m.dispose && m.dispose());
      shadowMat.dispose();
    },
  };
  return api;
}
