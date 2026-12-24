import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Weapons: data first, then a procedural viewmodel builder per category so
// every gun reads differently in the hands without any model files.
// ---------------------------------------------------------------------------

export const CATS = {
  pistol:  { name: 'مسدسات', short: 'PISTOL' },
  ar:      { name: 'بنادق هجومية', short: 'RIFLE' },
  smg:     { name: 'رشاشات خفيفة', short: 'SMG' },
  sniper:  { name: 'قناصة', short: 'SNIPER' },
  shotgun: { name: 'شوزن', short: 'SHOTGUN' },
  lmg:     { name: 'رشاشات ثقيلة', short: 'LMG' },
  heavy:   { name: 'قذائف', short: 'HEAVY' },
  melee:   { name: 'أسلحة بيضاء', short: 'MELEE' },
};

// skins are material palettes; "mythic" also animates the emissive
export const SKINS = {
  stock:    { name: 'أصلي', body: 0x44596d, metal: 0xb4c6d4, accent: 0xff9a3c, glow: 0x000000, price: 0 },
  tactical: { name: 'تكتيكي', body: 0x2a2f33, metal: 0x8b949a, accent: 0xc8d4dc, glow: 0x000000, price: 350 },
  luxury:   { name: 'فخم', body: 0x8a6a1e, metal: 0xffd77a, accent: 0xfff2c0, glow: 0x000000, price: 900 },
  street:   { name: 'ستريت آرت', body: 0x3a1f4a, metal: 0xd8d8e8, accent: 0xff3d7f, glow: 0x22d3ee, price: 650 },
  elemental:{ name: 'عنصري', body: 0x113a4a, metal: 0x9fe8ff, accent: 0x22d3ee, glow: 0x22d3ee, price: 1200 },
  mythic:   { name: 'أسطوري', body: 0x2a0a3a, metal: 0xffd0ff, accent: 0xff4fd8, glow: 0xff4fd8, price: 2200, animated: true },
};

const W = [];
const add = (w) => { W.push(w); return w; };

// ------------------------------- pistols ----------------------------------
add({ id: 'glock19', name: 'Glock 19', cat: 'pistol', price: 0, dmg: 22, headMult: 2.0, rpm: 420, mag: 17, reserve: 90, range: 70, reload: 1.5, auto: false,
  spread: { base: 0.010, move: 0.018, air: 0.05, perShot: 0.008, max: 0.06, recover: 0.09 }, recoil: { pitch: 0.010, kick: 0.006 },
  model: { len: 0.19, bodyH: 0.075, barrel: 0.10, mag: 0.12, stock: 0, optic: 'iron' }, sound: { kind: 'pistol', pitch: 1.0 } });
add({ id: 'm1911', name: 'Colt M1911', cat: 'pistol', price: 0, dmg: 34, headMult: 2.1, rpm: 330, mag: 7, reserve: 56, range: 75, reload: 1.7, auto: false,
  spread: { base: 0.011, move: 0.02, air: 0.05, perShot: 0.012, max: 0.07, recover: 0.085 }, recoil: { pitch: 0.017, kick: 0.010 },
  model: { len: 0.21, bodyH: 0.08, barrel: 0.11, mag: 0.10, stock: 0, optic: 'iron' }, sound: { kind: 'pistol', pitch: 0.85 } });
add({ id: 'p250', name: 'P250', cat: 'pistol', price: 300, dmg: 26, headMult: 2.0, rpm: 380, mag: 13, reserve: 78, range: 72, reload: 1.55, auto: false,
  spread: { base: 0.009, move: 0.017, air: 0.048, perShot: 0.009, max: 0.062, recover: 0.09 }, recoil: { pitch: 0.012, kick: 0.007 },
  model: { len: 0.18, bodyH: 0.072, barrel: 0.095, mag: 0.11, stock: 0, optic: 'iron' }, sound: { kind: 'pistol', pitch: 1.1 } });
add({ id: 'deagle', name: 'Desert Eagle', cat: 'pistol', price: 900, dmg: 62, headMult: 2.4, rpm: 220, mag: 7, reserve: 42, range: 95, reload: 2.0, auto: false,
  spread: { base: 0.013, move: 0.03, air: 0.07, perShot: 0.028, max: 0.10, recover: 0.06 }, recoil: { pitch: 0.038, kick: 0.020 },
  model: { len: 0.26, bodyH: 0.09, barrel: 0.13, mag: 0.12, stock: 0, optic: 'iron' }, sound: { kind: 'pistol', pitch: 0.62 } });
add({ id: 'magnum44', name: 'Magnum .44', cat: 'pistol', price: 1100, dmg: 78, headMult: 2.4, rpm: 150, mag: 6, reserve: 36, range: 100, reload: 2.3, auto: false,
  spread: { base: 0.014, move: 0.032, air: 0.075, perShot: 0.032, max: 0.11, recover: 0.055 }, recoil: { pitch: 0.045, kick: 0.024 },
  model: { len: 0.28, bodyH: 0.09, barrel: 0.15, mag: 0.09, stock: 0, optic: 'iron', revolver: true }, sound: { kind: 'pistol', pitch: 0.5 } });

// ------------------------------- rifles -----------------------------------
add({ id: 'ak47', name: 'AK-47', cat: 'ar', price: 0, dmg: 36, headMult: 2.1, rpm: 600, mag: 30, reserve: 180, range: 150, reload: 2.4, auto: true,
  spread: { base: 0.008, move: 0.022, air: 0.055, perShot: 0.0075, max: 0.075, recover: 0.07 }, recoil: { pitch: 0.020, kick: 0.011 },
  model: { len: 0.42, bodyH: 0.085, barrel: 0.22, mag: 0.20, stock: 0.18, optic: 'iron' }, sound: { kind: 'rifle', pitch: 0.8 } });
add({ id: 'm4a1', name: 'M4A1', cat: 'ar', price: 0, dmg: 28, headMult: 2.0, rpm: 720, mag: 30, reserve: 180, range: 150, reload: 2.1, auto: true,
  spread: { base: 0.006, move: 0.018, air: 0.05, perShot: 0.005, max: 0.06, recover: 0.08 }, recoil: { pitch: 0.014, kick: 0.008 },
  model: { len: 0.40, bodyH: 0.08, barrel: 0.21, mag: 0.19, stock: 0.17, optic: 'reddot' }, sound: { kind: 'rifle', pitch: 1.05 } });
add({ id: 'scarh', name: 'SCAR-H', cat: 'ar', price: 1400, dmg: 42, headMult: 2.1, rpm: 560, mag: 20, reserve: 140, range: 160, reload: 2.5, auto: true,
  spread: { base: 0.007, move: 0.021, air: 0.055, perShot: 0.0095, max: 0.08, recover: 0.07 }, recoil: { pitch: 0.026, kick: 0.013 },
  model: { len: 0.45, bodyH: 0.09, barrel: 0.24, mag: 0.18, stock: 0.19, optic: 'acog' }, sound: { kind: 'rifle', pitch: 0.7 } });
add({ id: 'famas', name: 'FAMAS', cat: 'ar', price: 900, dmg: 26, headMult: 2.0, rpm: 900, mag: 25, reserve: 150, range: 140, reload: 2.2, auto: true,
  spread: { base: 0.0075, move: 0.02, air: 0.052, perShot: 0.0055, max: 0.065, recover: 0.082 }, recoil: { pitch: 0.015, kick: 0.008 },
  model: { len: 0.38, bodyH: 0.085, barrel: 0.2, mag: 0.16, stock: 0.0, optic: 'iron', bullpup: true }, sound: { kind: 'rifle', pitch: 1.15 } });
add({ id: 'aug', name: 'AUG A3', cat: 'ar', price: 1600, dmg: 31, headMult: 2.2, rpm: 680, mag: 30, reserve: 180, range: 165, reload: 2.3, auto: true,
  spread: { base: 0.0055, move: 0.017, air: 0.048, perShot: 0.005, max: 0.058, recover: 0.085 }, recoil: { pitch: 0.016, kick: 0.009 },
  model: { len: 0.41, bodyH: 0.085, barrel: 0.22, mag: 0.18, stock: 0.0, optic: 'scope', bullpup: true }, sound: { kind: 'rifle', pitch: 1.0 } });

// -------------------------------- smgs ------------------------------------
add({ id: 'mp5', name: 'MP5', cat: 'smg', price: 0, dmg: 24, headMult: 2.0, rpm: 800, mag: 30, reserve: 150, range: 110, reload: 2.0, auto: true,
  spread: { base: 0.008, move: 0.016, air: 0.045, perShot: 0.005, max: 0.055, recover: 0.09 }, recoil: { pitch: 0.011, kick: 0.006 },
  model: { len: 0.30, bodyH: 0.075, barrel: 0.14, mag: 0.20, stock: 0.14, optic: 'iron' }, sound: { kind: 'smg', pitch: 1.0 } });
add({ id: 'p90', name: 'P90', cat: 'smg', price: 800, dmg: 22, headMult: 2.0, rpm: 900, mag: 50, reserve: 200, range: 105, reload: 2.6, auto: true,
  spread: { base: 0.009, move: 0.018, air: 0.048, perShot: 0.0045, max: 0.052, recover: 0.095 }, recoil: { pitch: 0.010, kick: 0.005 },
  model: { len: 0.34, bodyH: 0.09, barrel: 0.1, mag: 0.0, stock: 0.0, optic: 'reddot', bullpup: true }, sound: { kind: 'smg', pitch: 1.2 } });
add({ id: 'ump45', name: 'UMP-45', cat: 'smg', price: 600, dmg: 33, headMult: 2.0, rpm: 620, mag: 25, reserve: 125, range: 115, reload: 2.2, auto: true,
  spread: { base: 0.009, move: 0.019, air: 0.05, perShot: 0.007, max: 0.062, recover: 0.08 }, recoil: { pitch: 0.016, kick: 0.009 },
  model: { len: 0.32, bodyH: 0.08, barrel: 0.15, mag: 0.19, stock: 0.15, optic: 'iron' }, sound: { kind: 'smg', pitch: 0.85 } });

// ------------------------------ snipers -----------------------------------
add({ id: 'svd', name: 'SVD', cat: 'sniper', price: 1500, dmg: 85, headMult: 2.6, rpm: 140, mag: 10, reserve: 40, range: 220, reload: 2.9, auto: false, zoom: 2.6,
  spread: { base: 0.0025, move: 0.03, air: 0.09, perShot: 0.03, max: 0.1, recover: 0.05 }, recoil: { pitch: 0.05, kick: 0.02 },
  model: { len: 0.52, bodyH: 0.085, barrel: 0.28, mag: 0.14, stock: 0.2, optic: 'scope' }, sound: { kind: 'sniper', pitch: 0.9 } });
add({ id: 'awm', name: 'AWM', cat: 'sniper', price: 2600, dmg: 135, headMult: 3.0, rpm: 45, mag: 5, reserve: 25, range: 260, reload: 3.4, auto: false, zoom: 4.2,
  spread: { base: 0.0015, move: 0.035, air: 0.1, perShot: 0.045, max: 0.12, recover: 0.04 }, recoil: { pitch: 0.075, kick: 0.03 },
  model: { len: 0.58, bodyH: 0.085, barrel: 0.32, mag: 0.1, stock: 0.22, optic: 'scope' }, sound: { kind: 'sniper', pitch: 0.65 } });

// ------------------------------ shotguns ----------------------------------
add({ id: 'spas12', name: 'SPAS-12', cat: 'shotgun', price: 1200, dmg: 15, pellets: 8, headMult: 1.4, rpm: 120, mag: 8, reserve: 32, range: 45, reload: 3.0, auto: false,
  spread: { base: 0.055, move: 0.03, air: 0.06, perShot: 0.01, max: 0.09, recover: 0.1 }, recoil: { pitch: 0.055, kick: 0.025 },
  model: { len: 0.46, bodyH: 0.09, barrel: 0.26, mag: 0.0, stock: 0.18, optic: 'iron', pump: true }, sound: { kind: 'shotgun', pitch: 0.9 } });
add({ id: 'benelli', name: 'Benelli M4', cat: 'shotgun', price: 1900, dmg: 17, pellets: 9, headMult: 1.4, rpm: 150, mag: 6, reserve: 30, range: 48, reload: 3.2, auto: false,
  spread: { base: 0.05, move: 0.028, air: 0.058, perShot: 0.009, max: 0.085, recover: 0.105 }, recoil: { pitch: 0.05, kick: 0.022 },
  model: { len: 0.44, bodyH: 0.09, barrel: 0.25, mag: 0.0, stock: 0.17, optic: 'iron', pump: true }, sound: { kind: 'shotgun', pitch: 1.05 } });

// -------------------------------- lmgs ------------------------------------
add({ id: 'm249', name: 'M249', cat: 'lmg', price: 2200, dmg: 32, headMult: 2.0, rpm: 750, mag: 100, reserve: 300, range: 170, reload: 5.2, auto: true,
  spread: { base: 0.012, move: 0.03, air: 0.07, perShot: 0.006, max: 0.09, recover: 0.06 }, recoil: { pitch: 0.018, kick: 0.010 },
  model: { len: 0.5, bodyH: 0.11, barrel: 0.3, mag: 0.0, stock: 0.2, optic: 'reddot', bipod: true, box: true }, sound: { kind: 'lmg', pitch: 0.95 } });
add({ id: 'pkm', name: 'PKM', cat: 'lmg', price: 2400, dmg: 38, headMult: 2.0, rpm: 650, mag: 80, reserve: 240, range: 180, reload: 5.6, auto: true,
  spread: { base: 0.013, move: 0.032, air: 0.075, perShot: 0.007, max: 0.095, recover: 0.058 }, recoil: { pitch: 0.022, kick: 0.012 },
  model: { len: 0.52, bodyH: 0.11, barrel: 0.31, mag: 0.0, stock: 0.2, optic: 'iron', bipod: true, box: true }, sound: { kind: 'lmg', pitch: 0.8 } });
add({ id: 'm60', name: 'M60', cat: 'lmg', price: 2100, dmg: 40, headMult: 2.0, rpm: 550, mag: 60, reserve: 180, range: 175, reload: 5.8, auto: true,
  spread: { base: 0.014, move: 0.034, air: 0.08, perShot: 0.008, max: 0.1, recover: 0.055 }, recoil: { pitch: 0.026, kick: 0.014 },
  model: { len: 0.54, bodyH: 0.115, barrel: 0.32, mag: 0.0, stock: 0.21, optic: 'iron', bipod: true, box: true }, sound: { kind: 'lmg', pitch: 0.7 } });

// ------------------------------- heavy ------------------------------------
add({ id: 'rpg7', name: 'RPG-7', cat: 'heavy', price: 3200, dmg: 160, splash: 4.6, splashDmg: 110, headMult: 1.0, rpm: 30, mag: 1, reserve: 4, range: 200, reload: 3.8, auto: false, projectile: 'rocket',
  spread: { base: 0.006, move: 0.02, air: 0.05, perShot: 0.02, max: 0.06, recover: 0.05 }, recoil: { pitch: 0.06, kick: 0.03 },
  model: { len: 0.7, bodyH: 0.1, barrel: 0.42, mag: 0.0, stock: 0.0, optic: 'iron', tube: true }, sound: { kind: 'heavy', pitch: 0.6 } });
add({ id: 'm79', name: 'M79', cat: 'heavy', price: 2600, dmg: 90, splash: 4.0, splashDmg: 90, headMult: 1.0, rpm: 40, mag: 1, reserve: 8, range: 160, reload: 3.0, auto: false, projectile: 'grenade',
  spread: { base: 0.008, move: 0.02, air: 0.05, perShot: 0.02, max: 0.06, recover: 0.05 }, recoil: { pitch: 0.05, kick: 0.022 },
  model: { len: 0.4, bodyH: 0.1, barrel: 0.2, mag: 0.0, stock: 0.16, optic: 'iron', breakAction: true }, sound: { kind: 'heavy', pitch: 0.9 } });

// ------------------------------- melee ------------------------------------
add({ id: 'knife', name: 'سكين', cat: 'melee', price: 0, dmg: 65, headMult: 1.0, rpm: 120, mag: 1, reserve: 0, range: 2.6, reload: 0, auto: true, melee: true,
  spread: { base: 0, move: 0, air: 0, perShot: 0, max: 0, recover: 1 }, recoil: { pitch: 0, kick: 0 },
  model: { len: 0.3, bodyH: 0.05, barrel: 0.2, mag: 0, stock: 0, optic: 'none' }, sound: { kind: 'melee', pitch: 1.2 } });
add({ id: 'bat', name: 'مضرب بيسبول', cat: 'melee', price: 450, dmg: 85, headMult: 1.0, rpm: 90, mag: 1, reserve: 0, range: 2.9, reload: 0, auto: true, melee: true,
  spread: { base: 0, move: 0, air: 0, perShot: 0, max: 0, recover: 1 }, recoil: { pitch: 0, kick: 0 },
  model: { len: 0.8, bodyH: 0.06, barrel: 0.0, mag: 0, stock: 0, optic: 'none', club: true }, sound: { kind: 'melee', pitch: 0.8 } });

export const WEAPONS = W;
export const byId = (id) => W.find((w) => w.id === id) || W[0];
export const starters = () => W.filter((w) => w.price === 0).map((w) => w.id);

// ---------------------------------------------------------------------------
// viewmodel construction
// ---------------------------------------------------------------------------
function matsFor(skinId, tier) {
  const s = SKINS[skinId] || SKINS.stock;
  const body = new THREE.MeshStandardMaterial({ color: s.body, roughness: 0.45, metalness: 0.45 });
  const metal = new THREE.MeshStandardMaterial({ color: s.metal, roughness: 0.24, metalness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c2229, roughness: 0.6, metalness: 0.3 });
  const accent = new THREE.MeshStandardMaterial({
    color: s.accent, emissive: s.accent, emissiveIntensity: s.glow ? 1.6 : 0.3, roughness: 0.4, metalness: 0.3,
    toneMapped: !s.glow,
  });
  return { body, metal, dark, accent, skin: s };
}

function box(w, h, d, x, y, z, mat, rot) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
  return m;
}

function cyl(r1, r2, h, x, y, z, mat, seg = 12, rot) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat);
  m.position.set(x, y, z);
  m.rotation.set(Math.PI / 2, 0, 0);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  return m;
}

// Every gun is modelled pointing +z; the view camera looks down -z so the
// whole group is flipped once at the end.
export function buildViewmodel(weapon, skinId = 'stock') {
  const g = new THREE.Group();
  const m = matsFor(skinId, weapon.cat);
  const spec = weapon.model;
  const L = spec.len;
  const bh = spec.bodyH;

  if (weapon.cat === 'melee') {
    if (spec.club) {
      const bat = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, L, 10), m.body);
      bat.rotation.x = Math.PI / 2;
      bat.position.set(0, 0, L * 0.4);
      g.add(bat);
      g.add(box(0.045, 0.045, 0.16, 0, 0, -0.05, m.dark));
      const grip = box(0.05, 0.05, 0.1, 0, 0, -0.14, m.accent);
      g.add(grip);
    } else {
      const blade = box(0.018, 0.055, L * 0.7, 0, 0.01, L * 0.42, m.metal);
      g.add(blade);
      const tip = box(0.018, 0.02, 0.1, 0, 0.03, L * 0.75, m.metal);
      g.add(tip);
      g.add(box(0.05, 0.07, 0.12, 0, -0.005, -0.02, m.dark));
      g.add(box(0.06, 0.02, 0.03, 0, 0.02, 0.09, m.accent));
    }
    const muzzle = new THREE.Object3D();
    muzzle.position.set(0, 0, L * 0.7);
    g.add(muzzle);
    g.rotation.y = Math.PI;
    const holder = new THREE.Group();
    holder.add(g);
    return { group: holder, muzzle, mats: m, kick: 1.4, scale: 1.0 };
  }

  if (spec.tube) {
    // rocket launcher: fat tube, conical warhead
    const tube = cyl(0.055, 0.055, L, 0, 0.01, L * 0.35, m.body, 12);
    g.add(tube);
    g.add(cyl(0.062, 0.062, 0.06, 0, 0.01, L * 0.72, m.metal, 12));
    const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 12), m.accent);
    warhead.rotation.x = Math.PI / 2;
    warhead.position.set(0, 0.01, L * 0.86);
    g.add(warhead);
    g.add(box(0.05, 0.13, 0.09, 0, -0.1, L * 0.18, m.dark));
    g.add(box(0.04, 0.1, 0.07, 0, -0.09, L * 0.42, m.dark));
    g.add(box(0.03, 0.05, 0.14, 0.05, 0.07, L * 0.25, m.dark));
    const muzzle = new THREE.Object3D();
    muzzle.position.set(0, 0.01, L * 0.95);
    g.add(muzzle);
    g.rotation.y = Math.PI;
    const holder = new THREE.Group();
    holder.add(g);
    return { group: holder, muzzle, mats: m, kick: 2.2, scale: 1.05 };
  }

  // ---- receiver + handguard + barrel (shared skeleton) ----
  const receiver = box(0.07, bh, L * 0.42, 0, 0, 0, m.body);
  g.add(receiver);
  g.add(box(0.05, 0.022, L * 0.38, 0, bh / 2 + 0.008, -L * 0.02, m.dark));
  if (spec.bullpup) {
    g.add(box(0.065, bh * 0.9, L * 0.3, 0, -0.005, -L * 0.34, m.body));
  }
  const handguard = box(0.062, bh * 0.8, L * 0.26, 0, 0.004, L * 0.28, m.dark);
  g.add(handguard);
  for (let i = 0; i < 3; i++) {
    g.add(box(0.07, 0.012, 0.03, 0, 0.012, L * 0.18 + i * 0.055, m.metal));
  }
  const barrel = cyl(spec.cat === 'lmg' ? 0.02 : 0.016, 0.016, spec.barrel, 0, 0.012, L * 0.4 + spec.barrel / 2, m.metal, 10);
  g.add(barrel);
  const brake = cyl(0.028, 0.024, 0.06, 0, 0.012, L * 0.4 + spec.barrel, m.dark, 8);
  g.add(brake);

  // magazine
  if (spec.mag > 0) {
    const mag = box(0.05, spec.mag, 0.08, 0, -spec.mag / 2 - 0.02, L * 0.02, m.dark, [0.18, 0, 0]);
    g.add(mag);
  }
  if (spec.box) {
    const boxMag = box(0.11, 0.14, 0.16, 0, -0.1, L * 0.02, m.dark);
    g.add(boxMag);
    g.add(box(0.12, 0.02, 0.17, 0, -0.03, L * 0.02, m.metal));
  }
  // grip + trigger guard
  g.add(box(0.055, 0.13, 0.07, 0, -0.085, -L * 0.1, m.dark, [-0.32, 0, 0]));
  g.add(box(0.03, 0.02, 0.06, 0, -0.03, -L * 0.04, m.metal));
  // stock
  if (spec.stock > 0) {
    g.add(box(0.05, bh * 0.75, spec.stock, 0, 0.004, -L * 0.42 - spec.stock / 2, m.body));
    g.add(box(0.055, 0.09, 0.03, 0, -0.01, -L * 0.42 - spec.stock, m.dark));
  }
  // optic
  if (spec.optic === 'reddot') {
    g.add(box(0.045, 0.045, 0.09, 0, bh / 2 + 0.035, 0, m.dark));
    g.add(box(0.03, 0.03, 0.005, 0, bh / 2 + 0.038, 0.045, m.accent));
  } else if (spec.optic === 'acog' || spec.optic === 'scope') {
    const len = spec.optic === 'scope' ? 0.16 : 0.1;
    const tube = cyl(0.026, 0.026, len, 0, bh / 2 + 0.05, 0, m.dark, 12);
    g.add(tube);
    g.add(box(0.03, 0.03, 0.03, 0, bh / 2 + 0.03, -0.03, m.metal));
    g.add(box(0.03, 0.03, 0.03, 0, bh / 2 + 0.03, 0.03, m.metal));
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.021, 14), m.accent);
    lens.position.set(0, bh / 2 + 0.05, len / 2 + 0.001);
    g.add(lens);
  } else {
    g.add(box(0.012, 0.03, 0.012, 0, bh / 2 + 0.02, L * 0.36, m.dark));
    g.add(box(0.012, 0.028, 0.012, 0, bh / 2 + 0.018, -L * 0.12, m.dark));
  }
  // bipod
  if (spec.bipod) {
    g.add(box(0.012, 0.12, 0.012, -0.03, -0.09, L * 0.3, m.metal, [0, 0, 0.3]));
    g.add(box(0.012, 0.12, 0.012, 0.03, -0.09, L * 0.3, m.metal, [0, 0, -0.3]));
  }
  // pump
  if (spec.pump) {
    g.add(box(0.07, 0.06, 0.14, 0, -0.025, L * 0.3, m.body));
  }
  if (spec.revolver) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8), m.metal);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, 0.01, L * 0.06);
    g.add(drum);
  }
  // accent strip so the skin reads
  g.add(box(0.004, 0.016, L * 0.2, 0.036, -0.005, -L * 0.02, m.accent));

  // hands
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x3a4a58, roughness: 0.9, metalness: 0.03 });
  g.add(box(0.06, 0.09, 0.085, 0, -0.11, -L * 0.1, skinMat));
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.16, 3, 8), skinMat);
  arm.rotation.set(1.05, 0.1, 0.1);
  arm.position.set(0.02, -0.2, -0.01);
  g.add(arm);
  g.add(box(0.058, 0.07, 0.09, 0, -0.05, L * 0.26, skinMat));

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.012, L * 0.4 + spec.barrel + 0.04);
  g.add(muzzle);

  g.rotation.y = Math.PI;
  const holder = new THREE.Group();
  holder.add(g);
  const scale = weapon.cat === 'pistol' ? 1.15 : weapon.cat === 'melee' ? 1.0 : 1.0;
  return { group: holder, muzzle, mats: m, kick: weapon.cat === 'sniper' || weapon.cat === 'shotgun' ? 1.6 : 1.0, scale };
}

// world-space rifle for bot hands
export function buildBotGun() {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a323a, roughness: 0.5, metalness: 0.5 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x8fa0ac, roughness: 0.3, metalness: 0.85 });
  g.add(box(0.075, 0.09, 0.34, 0, 0, 0, dark));
  const b = cyl(0.018, 0.018, 0.26, 0, 0.012, 0.28, metal, 8);
  g.add(b);
  g.add(box(0.05, 0.16, 0.08, 0, -0.11, 0.02, metal, [0.16, 0, 0]));
  g.add(box(0.05, 0.07, 0.16, 0, 0, -0.22, dark));
  g.add(box(0.03, 0.045, 0.07, 0, 0.07, 0.04, metal));
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0, 0.42);
  g.add(muzzle);
  return { group: g, muzzle };
}
