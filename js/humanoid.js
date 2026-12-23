import * as THREE from 'three';

// ------------------------------------------------------------------
// Stylized armoured soldier. Everything is procedural so phase 2 can
// swap palettes, armour kits and weapons without new assets.
// ------------------------------------------------------------------
const CAP = (r, len, seg = 8) => new THREE.CapsuleGeometry(r, len, 4, seg);

export function createSoldier(opts = {}) {
  const palette = opts.palette || {
    armor: 0x2f3b49,
    armorDark: 0x1d2530,
    accent: 0xff7a24,
    visor: 0xff9a3c,
    metal: 0x5a6a78,
    cloth: 0x263340,
  };

  const matArmor = new THREE.MeshStandardMaterial({ color: palette.armor, roughness: 0.62, metalness: 0.35, flatShading: false });
  const matDark = new THREE.MeshStandardMaterial({ color: palette.armorDark, roughness: 0.75, metalness: 0.28 });
  const matMetal = new THREE.MeshStandardMaterial({ color: palette.metal, roughness: 0.38, metalness: 0.85 });
  const matAccent = new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.5, metalness: 0.3, emissive: palette.accent, emissiveIntensity: 0.35 });
  const matVisor = new THREE.MeshStandardMaterial({ color: palette.visor, emissive: palette.visor, emissiveIntensity: 2.2, roughness: 0.25, metalness: 0.1, toneMapped: false });
  const matCloth = new THREE.MeshStandardMaterial({ color: palette.cloth, roughness: 0.95, metalness: 0.02 });

  const root = new THREE.Group();
  const body = new THREE.Group();       // everything above the feet, for death tilt
  root.add(body);

  // ---------------- hips ----------------
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  body.add(hips);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.2, 0.24), matDark);
  pelvis.geometry.translate(0, 0.02, 0);
  hips.add(pelvis);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.27), matMetal);
  belt.position.y = 0.11;
  hips.add(belt);
  const beltGlow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.02), matAccent);
  beltGlow.position.set(0, 0.11, 0.14);
  hips.add(beltGlow);

  // ---------------- torso ----------------
  const torso = new THREE.Group();
  torso.position.y = 0.14;
  hips.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.185, 0.46, 8), matArmor);
  chest.position.y = 0.23;
  chest.rotation.y = Math.PI / 8;
  torso.add(chest);

  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.1), matDark);
  chestPlate.position.set(0, 0.26, 0.15);
  torso.add(chestPlate);

  const chestGlow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.02), matAccent);
  chestGlow.position.set(0, 0.34, 0.21);
  torso.add(chestGlow);

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.14), matCloth);
  backpack.position.set(0, 0.25, -0.19);
  torso.add(backpack);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 6), matMetal);
  tank.position.set(0.09, 0.26, -0.24);
  torso.add(tank);
  const tank2 = tank.clone();
  tank2.position.x = -0.09;
  torso.add(tank2);

  // collar / neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.09, 8), matDark);
  neck.position.y = 0.48;
  torso.add(neck);

  // shoulder pads
  const padGeo = new THREE.SphereGeometry(0.125, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const padL = new THREE.Mesh(padGeo, matArmor);
  padL.position.set(-0.25, 0.41, 0);
  padL.scale.set(1, 0.9, 1.1);
  torso.add(padL);
  const padR = padL.clone();
  padR.position.x = 0.25;
  torso.add(padR);
  const padGlowL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.16), matAccent);
  padGlowL.position.set(-0.35, 0.4, 0);
  torso.add(padGlowL);
  const padGlowR = padGlowL.clone();
  padGlowR.position.x = 0.35;
  torso.add(padGlowR);

  // ---------------- head ----------------
  const head = new THREE.Group();
  head.position.y = 0.53;
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), matDark);
  skull.scale.set(1, 1.08, 1.02);
  head.add(skull);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), matArmor);
  helmet.position.y = 0.012;
  helmet.scale.set(1, 1.06, 1.04);
  head.add(helmet);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.142, 0.028, 12), matMetal);
  brim.position.y = 0.038;
  head.add(brim);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.055, 0.03), matVisor);
  visor.position.set(0, -0.005, 0.104);
  visor.rotation.x = -0.06;
  head.add(visor);

  const chin = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.05, 0.06), matDark);
  chin.position.set(0, -0.062, 0.075);
  head.add(chin);

  // ---------------- arms ----------------
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(0.235 * side, 0.4, 0);
    torso.add(shoulder);

    const upper = new THREE.Mesh(CAP(0.062, 0.17), matCloth);
    upper.position.y = -0.12;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.235;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(CAP(0.055, 0.16), matArmor);
    fore.position.y = -0.1;
    elbow.add(fore);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.11), matDark);
    guard.position.set(0, -0.05, 0.01);
    elbow.add(guard);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.09, 0.075), matDark);
    hand.position.y = -0.2;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // ---------------- legs ----------------
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(0.115 * side, -0.02, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(CAP(0.082, 0.22), matCloth);
    thigh.position.y = -0.14;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.29;
    hip.add(knee);

    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), matArmor);
    kneePad.scale.set(1, 0.9, 1);
    knee.add(kneePad);

    const shin = new THREE.Mesh(CAP(0.068, 0.24), matArmor);
    shin.position.y = -0.15;
    knee.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.1, 0.24), matDark);
    boot.position.set(0, -0.31, 0.035);
    knee.add(boot);

    return { hip, knee, boot };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // ---------------- weapon ----------------
  const gun = new THREE.Group();
  gun.position.set(0.12, 0.2, 0.26);
  torso.add(gun);

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.09, 0.34), matDark);
  gun.add(receiver);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8), matMetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = 0.28;
  gun.add(barrel);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.08), matMetal);
  mag.position.set(0, -0.11, 0.02);
  mag.rotation.x = 0.16;
  gun.add(mag);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.16), matDark);
  stock.position.z = -0.22;
  gun.add(stock);
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 0.07), matMetal);
  sight.position.set(0, 0.07, 0.04);
  gun.add(sight);
  const gunGlow = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.012, 0.09), matAccent);
  gunGlow.position.set(0, 0.02, -0.02);
  gun.add(gunGlow);

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0, 0.42);
  gun.add(muzzle);

  // ---------------- shadow blob ----------------
  const shadowMat = new THREE.MeshBasicMaterial({
    map: opts.shadowMap || null, transparent: true, depthWrite: false, color: 0x000000, opacity: 0.55,
  });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), shadowMat);
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.02;
  blob.renderOrder = 1;
  root.add(blob);

  root.traverse(o => { if (o.isMesh && o !== blob) { o.castShadow = false; o.receiveShadow = false; } });

  // ---------------- animation ----------------
  let phase = Math.random() * 6.28;
  const api = {
    root, body, hips, torso, head, muzzle, gun, blob,
    armL, armR, legL, legR,
    materials: { matArmor, matDark, matMetal, matAccent, matVisor, matCloth },
    speedFactor: 0,
    update(dt, st) {
      const speed = st.speed || 0;
      const aiming = !!st.aiming;
      const dead = !!st.dead;

      const targetF = Math.min(1, speed / 4.2);
      api.speedFactor += (targetF - api.speedFactor) * Math.min(1, dt * 8);
      const sf = api.speedFactor;

      phase += dt * (2.1 + speed * 1.35);

      if (dead) {
        const t = Math.min(1, (st.deadTime || 0) / 0.6);
        const e = 1 - Math.pow(1 - t, 3);
        body.rotation.x = -e * Math.PI * 0.48;
        body.position.y = -e * 0.55;
        legL.hip.rotation.x = -e * 0.5;
        legR.hip.rotation.x = -e * 0.35;
        legL.knee.rotation.x = e * 1.1;
        legR.knee.rotation.x = e * 0.9;
        armL.shoulder.rotation.x = -e * 1.2;
        armR.shoulder.rotation.x = -e * 0.9;
        gun.rotation.x = -e * 0.6;
        blob.material.opacity = 0.55 * (1 - e * 0.8);
        return;
      }

      body.rotation.x = 0;
      body.position.y = 0;
      blob.material.opacity = 0.55;

      // walk cycle
      const swing = 0.62 * sf;
      legL.hip.rotation.x = Math.sin(phase) * swing;
      legR.hip.rotation.x = -Math.sin(phase) * swing;
      legL.knee.rotation.x = Math.max(0, -Math.sin(phase + 0.5)) * 0.95 * sf;
      legR.knee.rotation.x = Math.max(0, -Math.sin(phase + Math.PI + 0.5)) * 0.95 * sf;

      // hips bob + sway
      const bob = Math.abs(Math.sin(phase)) * 0.035 * sf;
      hips.position.y = 0.94 + bob;
      hips.rotation.z = Math.sin(phase) * 0.035 * sf;
      torso.rotation.y = -Math.sin(phase) * 0.06 * sf;

      // breathing when idle
      const idle = 1 - sf;
      torso.position.y = 0.14 + Math.sin(performance.now() * 0.0016) * 0.006 * idle;
      torso.rotation.x = 0.06 * sf + Math.sin(performance.now() * 0.0016) * 0.012 * idle;

      // arms: aiming pose vs relaxed
      const aimBlend = aiming ? 1 : 0;
      const aimArm = -1.42, aimElbow = -0.62;
      const relaxArm = 0.15 + Math.sin(phase) * 0.3 * sf;
      armR.shoulder.rotation.x = THREE.MathUtils.lerp(relaxArm, aimArm, aimBlend);
      armR.shoulder.rotation.y = THREE.MathUtils.lerp(0.08, -0.12, aimBlend);
      armR.elbow.rotation.x = THREE.MathUtils.lerp(-0.35, aimElbow, aimBlend);
      armL.shoulder.rotation.x = THREE.MathUtils.lerp(-relaxArm * 0.8, aimArm + 0.1, aimBlend);
      armL.shoulder.rotation.y = THREE.MathUtils.lerp(-0.08, 0.42, aimBlend);
      armL.elbow.rotation.x = THREE.MathUtils.lerp(-0.35, aimElbow + 0.18, aimBlend);

      // head look
      head.rotation.x = THREE.MathUtils.clamp(-(st.aimPitch || 0), -0.5, 0.5);

      // recoil kick
      const kick = st.kick || 0;
      gun.position.z = 0.26 - kick * 0.055;
      gun.rotation.x = kick * 0.22;
      torso.rotation.x += kick * 0.05;

      // hit flash
      const flash = st.hitFlash || 0;
      if (flash > 0) {
        matArmor.emissive.setHex(0xff5a3c);
        matArmor.emissiveIntensity = flash * 1.4;
        matDark.emissive.setHex(0xff5a3c);
        matDark.emissiveIntensity = flash * 1.0;
      } else {
        matArmor.emissiveIntensity = 0;
        matDark.emissiveIntensity = 0;
      }
    },
    dispose() {
      root.traverse(o => {
        if (o.isMesh) { o.geometry.dispose(); }
      });
      Object.values(matArmor && api.materials).forEach(m => m.dispose && m.dispose());
      shadowMat.dispose();
    },
  };
  return api;
}
