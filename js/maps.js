// ---------------------------------------------------------------------------
// Thirteen maps. Each one is a theme (light, fog, sky, materials) plus a build
// function written in the Kit vocabulary from world.js.
// ---------------------------------------------------------------------------
import * as THREE from 'three';

// ------------------------------- props ------------------------------------
function container(k, x, z, w, d, h, color = 0x2e6f8f) {
  k.box(x, 0, z, w, h, d, { mat: 'container', tile: 3 });
  const along = w > d;
  const n = Math.max(3, Math.round((along ? w : d) / 1.4));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5;
    if (along) {
      k.box(x + t * w, 0.25, z - d / 2 - 0.05, 0.12, h - 0.5, 0.1, { mat: 'container', solid: false });
      k.box(x + t * w, 0.25, z + d / 2 + 0.05, 0.12, h - 0.5, 0.1, { mat: 'container', solid: false });
    } else {
      k.box(x - w / 2 - 0.05, 0.25, z + t * d, 0.1, h - 0.5, 0.12, { mat: 'container', solid: false });
      k.box(x + w / 2 + 0.05, 0.25, z + t * d, 0.1, h - 0.5, 0.12, { mat: 'container', solid: false });
    }
  }
  k.box(x, h - 0.12, z, w + 0.06, 0.14, d + 0.06, { mat: 'metal', solid: false });
  return h;
}

function crate(k, x, z, s = 1.6, y = 0) {
  k.box(x, y, z, s, s, s, { mat: 'crate', tile: s });
  return y + s;
}

function barrel(k, x, z, mat = 'barrel') {
  k.cyl(x, 0, z, 0.36, 0.36, 1.05, { mat, tile: 1.2 });
  k.cyl(x, 1.05, z, 0.3, 0.36, 0.06, { mat: 'metal', solid: false });
}

function sandbags(k, x, z, w, d, h = 1.0) {
  k.box(x, 0, z, w, h, d, { mat: 'sandbag', tile: 1.2 });
  k.box(x, h, z, w * 0.9, 0.18, d * 0.9, { mat: 'sandbag', solid: false, tile: 1.2 });
}

function fence(k, x1, z1, x2, z2, h = 2.2) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const horiz = Math.abs(x2 - x1) > Math.abs(z2 - z1);
  const n = Math.max(2, Math.round(len / 3));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    k.box(x1 + (x2 - x1) * t, 0, z1 + (z2 - z1) * t, 0.12, h, 0.12, { mat: 'metal', solid: false });
  }
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  k.box(cx, h - 0.1, cz, horiz ? len : 0.06, 0.08, horiz ? 0.06 : len, { mat: 'metal', solid: false });
  k.box(cx, h * 0.5, cz, horiz ? len : 0.06, 0.08, horiz ? 0.06 : len, { mat: 'metal', solid: false });
}

function building(k, x, z, w, d, h, opts = {}) {
  const mat = opts.mat || 'wall';
  k.box(x, 0, z, w, h, d, { mat, tile: opts.tile || 4 });
  k.box(x, h, z, w + 0.4, 0.35, d + 0.4, { mat: 'wall2', solid: false, tile: 3 });
  const lit = opts.lit !== false;
  const cols = Math.max(1, Math.floor(w / 3));
  const rows = Math.max(1, Math.floor(h / 3.2));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = x - w / 2 + (c + 0.5) * (w / cols);
      const wy = 1.6 + r * 3.2;
      if (wy > h - 1.2) continue;
      if (lit && Math.random() > 0.35) {
        k.box(wx, wy, z - d / 2 - 0.06, 1.2, 1.5, 0.08, { mat: 'glass', solid: false, tile: 1 });
        k.box(wx, wy, z + d / 2 + 0.06, 1.2, 1.5, 0.08, { mat: 'glass', solid: false, tile: 1 });
      }
    }
  }
  const cols2 = Math.max(1, Math.floor(d / 3));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols2; c++) {
      const wz = z - d / 2 + (c + 0.5) * (d / cols2);
      const wy = 1.6 + r * 3.2;
      if (wy > h - 1.2) continue;
      if (lit && Math.random() > 0.35) {
        k.box(x - w / 2 - 0.06, wy, wz, 0.08, 1.5, 1.2, { mat: 'glass', solid: false, tile: 1 });
        k.box(x + w / 2 + 0.06, wy, wz, 0.08, 1.5, 1.2, { mat: 'glass', solid: false, tile: 1 });
      }
    }
  }
  if (opts.roof !== false) {
    k.box(x, h + 0.35, z - d / 2 + 0.2, w, 0.9, 0.35, { mat, solid: false });
    k.box(x, h + 0.35, z + d / 2 - 0.2, w, 0.9, 0.35, { mat, solid: false });
    k.box(x - w / 2 + 0.2, h + 0.35, z, 0.35, 0.9, d, { mat, solid: false });
    k.box(x + w / 2 - 0.2, h + 0.35, z, 0.35, 0.9, d, { mat, solid: false });
  }
  if (opts.awning) {
    k.box(x, h - 2.6, z + d / 2 + 0.9, w * 0.8, 0.18, 1.8, { mat: 'cloth', solid: false, tile: 2 });
  }
}

function tree(k, x, z, h = 5, kind = 'pine') {
  k.cyl(x, 0, z, 0.18, 0.26, h * 0.5, { mat: 'bark', tile: 1.4, solid: false });
  if (kind === 'pine') {
    for (let i = 0; i < 3; i++) {
      const y = h * 0.35 + i * h * 0.2;
      const r = 1.9 - i * 0.45;
      k.cyl(x, y, z, 0.05, r, h * 0.3, { mat: 'leaf', seg: 8, solid: false, tile: 2 });
    }
  } else {
    k.cyl(x, h * 0.5, z, 1.6, 1.4, 1.4, { mat: 'leaf', seg: 8, solid: false, tile: 2 });
  }
}

function rock(k, x, z, r = 1.6, h = 1.4) {
  k.cyl(x, 0, z, r * 0.6, r, h, { mat: 'rock', seg: 7, tile: 2 });
}

function column(k, x, z, h = 7, r = 0.55, mat = 'stone') {
  k.cyl(x, 0, z, r, r * 1.1, h, { mat, seg: 8, tile: 2 });
  k.box(x, 0, z, r * 2.6, 0.5, r * 2.6, { mat, solid: false, tile: 2 });
  k.box(x, h - 0.5, z, r * 2.4, 0.5, r * 2.4, { mat, solid: false, tile: 2 });
}

function neonSign(k, x, y, z, w, h, color = 0x22d3ee, ry = 0) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, toneMapped: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  k.addObject(m);
  k.light(color, 9, [x, y, z], 12);
  return m;
}

function floodlight(k, x, y, z, color = 0xffe6c0, intensity = 26) {
  k.box(x, y, z, 0.9, 0.3, 0.5, { mat: 'metal', solid: false });
  k.box(x, y + 0.3, z, 0.7, 0.12, 0.4, { mat: 'lamp', solid: false, tile: 1 });
  k.light(color, intensity, [x, y - 0.2, z], 26);
}

function tower(k, x, z, h = 9) {
  for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
    k.box(x + dx, 0, z + dz, 0.4, h, 0.4, { mat: 'metal', solid: false });
  }
  k.box(x, h, z, 5, 0.4, 5, { mat: 'metal' });
  k.box(x, h + 0.4, z - 2.4, 5, 1.1, 0.2, { mat: 'wall2', solid: false });
  k.box(x, h + 0.4, z + 2.4, 5, 1.1, 0.2, { mat: 'wall2', solid: false });
  k.stairs(x + 3.4, z, 2, 5.5, h, 's');
  k.box(x, h + 1.5, z, 3.2, 0.25, 3.2, { mat: 'metal', solid: false });
  return h;
}

// ------------------------------- themes -----------------------------------
const dusk = {
  sky: ['#0e2138', '#3f6c93', '#b08b62'], skyGlow: '#ffb066', glowAmt: 0.5,
  sunDir: [0.5, 0.35, 0.1],
  fog: { color: 0x3d4f60, density: 0.0072 },
  sun: { color: 0xffeccd, intensity: 4.4, pos: [34, 40, 8] },
  hemi: [0xbcd6ee, 0x5b4c3d, 0.95],
  fill: { color: 0x8cbcff, intensity: 0.6, pos: [-26, 22, -30] },
  mats: {
    ground: { kind: 'asphalt', color: 0xcfc8bb },
    wall: { kind: 'concrete', color: 0xbfc6cc },
    wall2: { kind: 'steel', color: 0x8f9aa4 },
    container: { kind: 'steel', color: 0x9fc3d6 },
    metal: { kind: 'steel', color: 0x5d6d79 },
    crate: { kind: 'wood', color: 0xcbb894 },
    barrel: { kind: 'rust', color: 0xffffff },
    hazard: { kind: 'hazard' },
    cloth: { kind: 'fabric', color: 0x44596d },
    glass: { kind: 'steel', color: 0x7fd0ff, emissive: 0x2a6b8a, emissiveIntensity: 0.7 },
    lamp: { kind: 'steel', color: 0xffd9a0, emissive: 0xffd9a0, emissiveIntensity: 2.2 },
    sandbag: { kind: 'fabric', color: 0x8f8560 },
    bark: { kind: 'wood', color: 0x5a4632 },
    leaf: { kind: 'fabric', color: 0x2f5a34 },
    stone: { kind: 'rock', color: 0x8b8b84 },
    rock: { kind: 'rock', color: 0x8b8b84 },
    ice: { kind: 'ice', color: 0xdfefff },
    neon: { kind: 'neon' },
  },
};

export const MAPS = [];

// ---------------------------------------------------------------------------
// 1. container yard
// ---------------------------------------------------------------------------
MAPS.push({
  id: 'containers',
  name: 'ساحة الحاويات',
  size: 84,
  theme: dusk,
  playerSpawn: [0, 0, 34],
  spawns: [[-30, 0, -30], [30, 0, -30], [-32, 0, 8], [32, 0, 12], [0, 0, -34], [-14, 0, -30]],
  build(k, b) {
    k.box(0, -0.4, 0, 200, 0.4, 200, { mat: 'ground', solid: false, tile: 8 });
    const H = 8;
    k.box(0, 0, b.minZ - 0.8, 90, H, 1.6, { mat: 'wall', tile: 8 });
    k.box(0, 0, b.maxZ + 0.8, 90, H, 1.6, { mat: 'wall', tile: 8 });
    k.box(b.minX - 0.8, 0, 0, 1.6, H, 90, { mat: 'wall', tile: 8 });
    k.box(b.maxX + 0.8, 0, 0, 1.6, H, 90, { mat: 'wall', tile: 8 });

    const rows = [
      { x: -26, z: -20, w: 12, d: 2.6, lv: 3 },
      { x: -26, z: -8, w: 12, d: 2.6, lv: 2 },
      { x: -26, z: 14, w: 12, d: 2.6, lv: 3 },
      { x: -4, z: -26, w: 2.6, d: 12, lv: 2 },
      { x: 8, z: -26, w: 2.6, d: 12, lv: 3 },
      { x: 26, z: -16, w: 12, d: 2.6, lv: 3 },
      { x: 26, z: 4, w: 12, d: 2.6, lv: 2 },
      { x: 10, z: 16, w: 2.6, d: 12, lv: 3 },
      { x: -12, z: 18, w: 2.6, d: 12, lv: 2 },
      { x: -14, z: 2, w: 2.6, d: 10, lv: 1 },
      { x: 18, z: 26, w: 10, d: 2.6, lv: 1 },
    ];
    for (const r of rows) {
      let y = 0;
      for (let i = 0; i < r.lv; i++) {
        k.box(r.x, y, r.z, r.w, 2.6, r.d, { mat: 'container', tile: 3 });
        k.box(r.x, y + 2.48, r.z, r.w + 0.08, 0.14, r.d + 0.08, { mat: 'metal', solid: false });
        y += 2.6;
      }
      k.decal(r.x, r.z, r.w * 0.9, r.d * 0.9, { mat: 'hazard', y: 0.02 });
    }

    k.box(0, 0, 0, 14, 1.6, 14, { mat: 'wall', tile: 5 });
    k.stairs(0, 7, 6, 3, 1.6, 's');
    k.stairs(0, -7, 6, 3, 1.6, 'n');
    k.rail(-7, -7, 7, -7, 1.6);
    k.rail(-7, 7, 7, 7, 1.6);
    k.rail(-7, -7, -7, 7, 1.6);
    k.rail(7, -7, 7, 7, 1.6);
    crate(k, -3, 3, 1.5, 1.6);
    crate(k, 2.5, -3, 1.5, 1.6);

    for (const cx of [-18, 18]) {
      k.box(cx, 0, -4, 1.2, 12, 1.2, { mat: 'metal', solid: false });
      k.box(cx, 0, 4, 1.2, 12, 1.2, { mat: 'metal', solid: false });
      k.box(cx, 11.4, 0, 1.6, 1.2, 12, { mat: 'metal', solid: false });
      k.box(cx, 12.4, 0, 0.6, 0.6, 6, { mat: 'metal', solid: false });
      k.box(cx, 8.5, 0, 0.5, 4, 0.5, { mat: 'metal', solid: false });
    }

    const spots = [[-8, 24], [8, 26], [-30, 26], [30, -28], [-32, -30], [22, 18], [-22, 20]];
    for (const [x, z] of spots) {
      crate(k, x, z, 1.7);
      crate(k, x + 1.9, z + 0.3, 1.4);
      barrel(k, x - 1.4, z + 1.2);
    }
    for (const [x, z] of [[-34, 2], [34, -4], [0, 30], [-2, -32]]) {
      k.decal(x, z, 6, 1.1, { mat: 'hazard' });
    }
    floodlight(k, -18, 6.5, -4, 0xffe6c0, 30);
    floodlight(k, 18, 6.5, 4, 0xffe6c0, 30);
  },
});

// ---------------------------------------------------------------------------
// 2. urban alley
// ---------------------------------------------------------------------------
MAPS.push({
  id: 'alley',
  name: 'حارة ضيقة',
  size: 76,
  theme: {
    sky: ['#050a12', '#101a2c', '#2a2233'], skyGlow: '#ff5ea8', glowAmt: 0.22,
    sunDir: [0.2, 0.4, 0.6], stars: true,
    fog: { color: 0x111826, density: 0.016 },
    sun: { color: 0xa8c4ff, intensity: 1.5, pos: [-18, 34, 22] },
    hemi: [0x2a3a55, 0x0a0d12, 0.7],
    fill: { color: 0xff7ab8, intensity: 0.35, pos: [24, 10, -18] },
    mats: {
      ground: { kind: 'asphalt', color: 0x8d8d94 },
      wall: { kind: 'brick', color: 0xa8876a },
      wall2: { kind: 'concrete', color: 0x8d8f96 },
      metal: { kind: 'steel', color: 0x4a5560 },
      glass: { kind: 'steel', color: 0xffcf8a, emissive: 0xffb060, emissiveIntensity: 1.3 },
      cloth: { kind: 'fabric', color: 0x8c3f4a },
      crate: { kind: 'wood', color: 0xa88f6d },
      barrel: { kind: 'rust' },
      hazard: { kind: 'hazard' },
      lamp: { kind: 'steel', color: 0xfff0c0, emissive: 0xffe0a0, emissiveIntensity: 2.6 },
      sandbag: { kind: 'fabric', color: 0x6f6a4e },
      neon: { kind: 'neon' },
      stone: { kind: 'concrete', color: 0x9aa0a6 },
      rock: { kind: 'concrete', color: 0x9aa0a6 },
      leaf: { kind: 'fabric', color: 0x24402a },
      bark: { kind: 'wood', color: 0x4a3a2a },
      container: { kind: 'steel', color: 0x7d8a99 },
      ice: { kind: 'ice' },
    },
  },
  playerSpawn: [0, 0, 30],
  spawns: [[-26, 0, -26], [26, 0, -26], [0, 0, -30], [-28, 0, 6], [28, 0, 6]],
  build(k, b) {
    k.box(0, -0.4, 0, 200, 0.4, 200, { mat: 'ground', solid: false, tile: 6 });
    building(k, -18, -6, 16, 22, 11, { awning: true });
    building(k, 18, -8, 16, 20, 13, { awning: true });
    building(k, -20, 20, 14, 14, 9, { awning: true });
    building(k, 20, 22, 14, 12, 10, {});
    building(k, 0, -26, 22, 12, 14, {});
    building(k, -34, -24, 10, 14, 8, {});
    building(k, 34, -26, 10, 12, 12, {});
    k.box(0, 0, b.minZ - 0.8, 90, 12, 1.6, { mat: 'wall2' });
    k.box(b.minX - 0.8, 0, 0, 1.6, 12, 90, { mat: 'wall2' });
    k.box(b.maxX + 0.8, 0, 0, 1.6, 12, 90, { mat: 'wall2' });
    k.box(0, 0, b.maxZ + 0.8, 90, 12, 1.6, { mat: 'wall2' });

    const clutter = [[-6, 8], [5, 6], [-4, -2], [8, -4], [-8, -12], [6, 14], [-2, 16]];
    for (const [x, z] of clutter) {
      crate(k, x, z, 1.3);
      barrel(k, x + 1.3, z - 0.6);
    }
    k.box(0, 0, 4, 1.0, 1.15, 7, { mat: 'wall2', tile: 3 });
    k.box(-10, 0, 14, 6, 1.15, 0.9, { mat: 'wall2', tile: 3 });
    k.box(12, 0, -14, 0.9, 1.15, 6, { mat: 'wall2', tile: 3 });
    sandbags(k, 6, 20, 4, 1.1);
    sandbags(k, -14, -20, 4.5, 1.1);

    neonSign(k, -9.8, 3.4, -6, 3.2, 1.0, 0xff3d7f, Math.PI / 2);
    neonSign(k, 9.8, 4.2, -8, 3.2, 1.0, 0x22d3ee, -Math.PI / 2);
    neonSign(k, -12.8, 5.4, 18, 2.6, 0.9, 0xffd166, Math.PI / 2);
    neonSign(k, 12.8, 3.0, 20, 2.6, 0.9, 0x9d6bff, -Math.PI / 2);
    for (const [x, z] of [[-9.4, 2], [9.4, 6], [0, -19]]) {
      k.box(x, 6.2, z, 0.5, 0.25, 1.6, { mat: 'lamp', solid: false, tile: 1 });
      k.light(0xffd6a0, 14, [x, 5.8, z], 14);
    }
    k.box(0, 9, 22, 22, 0.4, 2.2, { mat: 'metal', tile: 3 });
    k.rail(-11, 22, 11, 22, 9.4);
  },
});

// ---------------------------------------------------------------------------
// 3. train station
// ---------------------------------------------------------------------------
function trainCar(k, x, z, len, color = 0x8e3f3f) {
  const w = 3.2, h = 3.4;
  k.box(x, 0.5, z, len, h, w, { mat: 'container', tile: 3 });
  k.box(x, 0.2, z, len - 0.6, 0.5, w - 0.4, { mat: 'metal', solid: false });
  k.box(x, 0.5 + h, z, len + 0.2, 0.25, w + 0.2, { mat: 'metal', solid: false });
  const n = Math.max(2, Math.round(len / 3));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5;
    k.box(x + t * len, 2.2, z - w / 2 - 0.05, 1.4, 1.1, 0.06, { mat: 'glass', solid: false, tile: 1 });
    k.box(x + t * len, 2.2, z + w / 2 + 0.05, 1.4, 1.1, 0.06, { mat: 'glass', solid: false, tile: 1 });
  }
  for (const s of [-1, 1]) {
    k.box(x + s * len / 2, 0.3, z, 0.5, 3.6, w - 0.4, { mat: 'metal', solid: false });
  }
}

MAPS.push({
  id: 'station',
  name: 'محطة القطار',
  size: 88,
  theme: {
    sky: ['#8fb6d6', '#c8dced', '#e6eef5'], skyGlow: '#fff2d0', glowAmt: 0.25,
    sunDir: [-0.3, 0.7, 0.4],
    fog: { color: 0xb9c9d6, density: 0.006 },
    sun: { color: 0xfff2dc, intensity: 4.0, pos: [-30, 46, 26] },
    hemi: [0xdfeaf5, 0x6d6a62, 1.0],
    fill: { color: 0xa9c8e8, intensity: 0.5, pos: [28, 20, -26] },
    mats: {
      ground: { kind: 'tile', color: 0xc9d3da },
      wall: { kind: 'concrete', color: 0xc8cdd2 },
      wall2: { kind: 'brick', color: 0xa76f52 },
      metal: { kind: 'steel', color: 0x6f7c88 },
      container: { kind: 'steel', color: 0xb4504a },
      glass: { kind: 'steel', color: 0xbfe4ff, emissive: 0x7fb4d8, emissiveIntensity: 0.5 },
      crate: { kind: 'wood', color: 0xb59a74 },
      barrel: { kind: 'rust' },
      hazard: { kind: 'hazard' },
      cloth: { kind: 'fabric', color: 0x3f5a78 },
      lamp: { kind: 'steel', color: 0xffffff, emissive: 0xfff4d8, emissiveIntensity: 2.6 },
      sandbag: { kind: 'fabric', color: 0x7d7a5c },
      stone: { kind: 'concrete', color: 0xb2b6ba },
      rock: { kind: 'concrete', color: 0xb2b6ba },
      leaf: { kind: 'fabric', color: 0x2f5a34 },
      bark: { kind: 'wood', color: 0x5a4632 },
      ice: { kind: 'ice' },
      neon: { kind: 'neon' },
    },
  },
  playerSpawn: [0, 0, 34],
  spawns: [[-30, 0, -30], [30, 0, -30], [0, 0, -34], [-32, 0, 4], [32, 0, 4]],
  build(k, b) {
    k.box(0, -0.4, 0, 200, 0.4, 200, { mat: 'ground', solid: false, tile: 5 });
    // two platforms with a sunken track between them
    k.box(-14, 0, 0, 22, 1.1, 74, { mat: 'wall', tile: 5 });
    k.box(14, 0, 0, 22, 1.1, 74, { mat: 'wall', tile: 5 });
    k.box(0, 0, 0, 6, 0.35, 74, { mat: 'wall2', tile: 3 });
    k.decal(-2.6, 0, 0.6, 74, { mat: 'hazard', y: 1.1 });
    k.decal(2.6, 0, 0.6, 74, { mat: 'hazard', y: 1.1 });
    for (const z of [-30, -10, 10, 30]) {
      k.box(-3, 0.35, z, 6, 0.12, 0.5, { mat: 'metal', solid: false });
      k.box(3, 0.35, z, 6, 0.12, 0.5, { mat: 'metal', solid: false });
    }
    // trains on the tracks
    trainCar(k, 0, -18, 22);
    trainCar(k, 0, 16, 26);
    // stairs down from platforms at the ends
    k.stairs(-14, 34, 6, 4, 1.1, 's');
    k.stairs(14, 34, 6, 4, 1.1, 's');
    // canopy roof
    for (const x of [-14, 14]) {
      for (let z = -30; z <= 30; z += 15) {
        k.box(x, 1.1, z, 0.5, 6.4, 0.5, { mat: 'metal', solid: false });
      }
      k.box(x, 7.4, 0, 14, 0.35, 74, { mat: 'metal', solid: false });
      for (let z = -32; z <= 32; z += 8) {
        k.box(x, 6.6, z, 12, 0.3, 0.4, { mat: 'metal', solid: false });
        k.box(x, 6.3, z, 10, 0.14, 0.5, { mat: 'lamp', solid: false, tile: 1 });
        k.light(0xfff2d6, 12, [x, 6.0, z], 18);
      }
    }
    // ticket hall at the north end with a footbridge
    k.box(0, 1.1, -36, 40, 7, 10, { mat: 'wall', tile: 5 });
    k.box(0, 8.1, -36, 42, 0.4, 12, { mat: 'wall2', solid: false });
    for (const x of [-12, 0, 12]) {
      k.box(x, 1.1, -30.8, 3.4, 3.4, 0.3, { mat: 'glass', solid: false, tile: 2 });
    }
    k.box(0, 4.6, 2, 44, 0.5, 3.2, { mat: 'metal', tile: 3 });
    k.rail(-22, 0.5, 22, 0.5, 5.1);
    k.rail(-22, 3.5, 22, 3.5, 5.1);
    k.stairs(-14, 8, 3, 5, 4.6, 's');
    k.stairs(14, 8, 3, 5, 4.6, 's');
    // benches and luggage as cover
    for (const [x, z] of [[-14, -6], [14, -6], [-14, 20], [14, 22]]) {
      k.box(x, 1.1, z, 3.2, 0.9, 1.1, { mat: 'crate', tile: 2 });
      k.box(x, 2.0, z, 3.2, 0.2, 1.1, { mat: 'crate', solid: false });
    }
    for (const [x, z] of [[-18, 10], [18, -14], [-18, -22], [18, 28]]) {
      crate(k, x, z, 1.4, 1.1);
      crate(k, x + 1.6, z + 0.4, 1.1, 1.1);
    }
    sandbags(k, -14, 12, 4, 1.0);
    sandbags(k, 14, -20, 4, 1.0);
    k.box(0, 0.35, 34, 44, 6.5, 0.6, { mat: 'glass', solid: false, tile: 4 });
    k.box(0, 6.85, 34, 46, 0.4, 1.2, { mat: 'metal', solid: false });
  },
});

// ---------------------------------------------------------------------------
// 4. desert town
// ---------------------------------------------------------------------------
MAPS.push({
  id: 'desert',
  name: 'بلدة صحراوية',
  size: 84,
  theme: {
    sky: ['#5f8fbf', '#a8c4d8', '#e8cf9c'], skyGlow: '#fff0c0', glowAmt: 0.55,
    sunDir: [0.4, 0.55, -0.3],
    fog: { color: 0xd8c9a4, density: 0.0085 },
    sun: { color: 0xfff0cc, intensity: 5.2, pos: [30, 44, -26] },
    hemi: [0xcfe2f2, 0x9a7a4e, 1.1],
    fill: { color: 0xffd9a0, intensity: 0.45, pos: [-24, 14, 26] },
    mats: {
      ground: { kind: 'sand', color: 0xffffff },
      wall: { kind: 'brick', color: 0xd8b98a },
      wall2: { kind: 'brick', color: 0xc4a273 },
      metal: { kind: 'rust', color: 0xffffff },
      container: { kind: 'steel', color: 0xc9a06a },
      glass: { kind: 'steel', color: 0x9fc0d0, emissive: 0x30506a, emissiveIntensity: 0.3 },
      crate: { kind: 'wood', color: 0xbfa07a },
      barrel: { kind: 'rust' },
      hazard: { kind: 'hazard' },
      cloth: { kind: 'fabric', color: 0xb0553f },
      lamp: { kind: 'steel', color: 0xfff0c0, emissive: 0xffe0a0, emissiveIntensity: 1.8 },
      sandbag: { kind: 'fabric', color: 0xa89a70 },
      stone: { kind: 'rock', color: 0xc9b28c },
      rock: { kind: 'rock', color: 0xc0a880 },
      leaf: { kind: 'fabric', color: 0x4a6b3a },
      bark: { kind: 'wood', color: 0x6a5236 },
      ice: { kind: 'ice' },
      neon: { kind: 'neon' },
    },
  },
  playerSpawn: [0, 0, 34],
  spawns: [[-30, 0, -28], [30, 0, -28], [0, 0, -34], [-32, 0, 6], [32, 0, 6]],
  build(k, b) {
    k.box(0, -0.4, 0, 220, 0.4, 220, { mat: 'ground', solid: false, tile: 10 });
    // mud brick blocks form a small grid of streets
    const blocks = [
      [-24, -22, 18, 16, 7], [4, -26, 16, 12, 9], [26, -18, 14, 18, 6],
      [-26, 4, 14, 16, 8], [24, 6, 16, 16, 7], [-8, 24, 16, 12, 6], [18, 26, 14, 12, 8],
    ];
    for (const [x, z, w, d, h] of blocks) {
      building(k, x, z, w, d, h, { mat: 'wall', lit: true });
    }
    // low market walls and stalls
    for (const [x, z, w, d] of [[-6, -6, 8, 1.1], [10, -4, 1.1, 7], [-2, 10, 9, 1.1], [12, 12, 1.1, 6], [-14, -12, 1.1, 8]]) {
      k.box(x, 0, z, w, 1.2, d, { mat: 'wall2', tile: 3 });
    }
    for (const [x, z] of [[-6, 4], [8, 6], [-16, 14]]) {
      k.box(x, 0, z, 4, 0.2, 4, { mat: 'cloth', solid: false, tile: 2 });
      k.box(x - 1.8, 0, z - 1.8, 0.14, 2.6, 0.14, { mat: 'bark', solid: false });
      k.box(x + 1.8, 0, z - 1.8, 0.14, 2.6, 0.14, { mat: 'bark', solid: false });
      k.box(x - 1.8, 0, z + 1.8, 0.14, 2.6, 0.14, { mat: 'bark', solid: false });
      k.box(x + 1.8, 0, z + 1.8, 0.14, 2.6, 0.14, { mat: 'bark', solid: false });
      crate(k, x + 1.2, z + 1.2, 1.1);
    }
    // water tower on legs
    const tx = -30, tz = 22;
    for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
      k.box(tx + dx, 0, tz + dz, 0.35, 7.5, 0.35, { mat: 'metal', solid: false });
    }
    k.cyl(tx, 7.5, tz, 2.6, 2.6, 3.2, { mat: 'metal', tile: 3 });
    k.cyl(tx, 10.7, tz, 0.2, 2.6, 1.2, { mat: 'metal', solid: false });
    k.stairs(tx + 3.4, tz, 2, 4, 7.5, 's');
    // dunes and rocks
    for (const [x, z, r, h] of [[-34, -34, 6, 1.6], [34, 30, 7, 1.8], [-34, 34, 5, 1.2], [30, -34, 5.5, 1.4]]) {
      k.cyl(x, 0, z, r * 0.7, r, h, { mat: 'ground', seg: 12, solid: false, tile: 8 });
    }
    for (const [x, z] of [[-20, -6], [20, -8], [-4, -14], [14, 20]]) {
      rock(k, x, z, 1.4, 1.1);
    }
    for (const [x, z] of [[-34, 12], [34, -6], [-20, 30], [22, 34]]) tree(k, x, z, 6, 'palm');
    for (const [x, z] of [[-12, 34], [6, -34]]) barrel(k, x, z);
    k.decal(0, 0, 10, 10, { mat: 'hazard', y: 0.02 });
  },
});

// ---------------------------------------------------------------------------
// 5. abandoned airfield
// ---------------------------------------------------------------------------
function planeWreck(k, x, z) {
  k.cyl(x, 0.6, z, 1.9, 2.0, 16, { mat: 'metal', seg: 12, tile: 4 });
  k.box(x, 1.6, z + 9, 4.6, 0.4, 3.4, { mat: 'metal', solid: false });
  k.box(x, 1.6, z - 9, 6.0, 0.35, 2.6, { mat: 'metal', solid: false });
  k.box(x, 2.6, z - 11, 0.4, 2.6, 2.0, { mat: 'metal', solid: false });
  k.box(x, 2.2, z + 6, 1.2, 1.2, 3.6, { mat: 'glass', solid: false, tile: 1 });
  k.colliders.push({ minX: x - 2, maxX: x + 2, minY: 0, maxY: 2.6, minZ: z - 8, maxZ: z + 8 });
}

MAPS.push({
  id: 'airfield',
  name: 'مطار مهجور',
  size: 96,
  theme: {
    sky: ['#5c6b7a', '#8c9aa6', '#c2c8cc'], skyGlow: '#e8e2c8', glowAmt: 0.2,
    sunDir: [0.2, 0.7, 0.3],
    fog: { color: 0xa9b3bb, density: 0.012 },
    sun: { color: 0xf2f0e6, intensity: 3.2, pos: [18, 48, 30] },
    hemi: [0xc8d4dd, 0x6a6a64, 1.0],
    fill: { color: 0x9db8cc, intensity: 0.5, pos: [-30, 18, -24] },
    mats: {
      ground: { kind: 'concrete', color: 0xa8a8a4 },
      wall: { kind: 'concrete', color: 0xb4b4ae },
      wall2: { kind: 'steel', color: 0x8a8f92 },
      metal: { kind: 'steel', color: 0x767d82 },
      container: { kind: 'steel', color: 0x9aa0a4 },
      glass: { kind: 'steel', color: 0x9fc6d8, emissive: 0x30506a, emissiveIntensity: 0.4 },
      crate: { kind: 'wood', color: 0xa89a7c },
      barrel: { kind: 'rust' },
      hazard: { kind: 'hazard' },
      cloth: { kind: 'fabric', color: 0x4c5a4a },
      lamp: { kind: 'steel', color: 0xffffff, emissive: 0xfff0d0, emissiveIntensity: 2.0 },
      sandbag: { kind: 'fabric', color: 0x8a8464 },
      stone: { kind: 'concrete', color: 0xa0a09a },
      rock: { kind: 'rock', color: 0x8f8b80 },
      leaf: { kind: 'fabric', color: 0x3d5a3a },
      bark: { kind: 'wood', color: 0x554636 },
      ice: { kind: 'ice' },
      neon: { kind: 'neon' },
    },
  },
  playerSpawn: [0, 0, 40],
  spawns: [[-34, 0, -34], [34, 0, -34], [0, 0, -40], [-40, 0, 0], [40, 0, 0]],
  build(k, b) {
    k.box(0, -0.4, 0, 260, 0.4, 260, { mat: 'ground', solid: false, tile: 9 });
    // runway markings
    for (let z = -42; z <= 42; z += 6) {
      k.decal(0, z, 1.2, 3.4, { mat: 'hazard', y: 0.01 });
    }
    k.decal(-9, 0, 0.8, 90, { mat: 'hazard', y: 0.01 });
    k.decal(9, 0, 0.8, 90, { mat: 'hazard', y: 0.01 });
    // hangar: three walls and a roof, open to the south
    k.box(-26, 0, -20, 26, 11, 1.4, { mat: 'wall', tile: 6 });
    k.box(-39, 0, -8, 1.4, 11, 25, { mat: 'wall', tile: 6 });
    k.box(-13, 0, -8, 1.4, 11, 25, { mat: 'wall', tile: 6 });
    k.box(-26, 11, -8, 28, 0.6, 27, { mat: 'wall2', solid: false, tile: 6 });
    k.box(-26, 10.2, -6, 24, 0.5, 0.5, { mat: 'metal', solid: false });
    k.box(-26, 10.2, 4, 24, 0.5, 0.5, { mat: 'metal', solid: false });
    k.light(0xffe8c0, 20, [-26, 9, -8], 26);
    // crates inside the hangar
    for (const [x, z] of [[-34, -14], [-30, -12], [-20, -16], [-16, -10], [-34, -2], [-22, -2]]) {
      crate(k, x, z, 1.6);
    }
    // control tower
    k.box(26, 0, -26, 8, 12, 8, { mat: 'wall', tile: 4 });
    k.box(26, 12, -26, 10, 3, 10, { mat: 'glass', solid: false, tile: 2 });
    k.box(26, 15, -26, 10.6, 0.5, 10.6, { mat: 'wall2', solid: false });
    k.stairs(30.5, -26, 2.4, 4.5, 12, 's');
    // wrecked plane and fuel drums
    planeWreck(k, 6, 8);
    for (const [x, z] of [[18, 22], [20, 24], [22, 21], [-6, 26], [-4, 28], [-8, 28]]) barrel(k, x, z);
    sandbags(k, 16, -6, 5, 1.1);
    sandbags(k, -6, -30, 5, 1.1);
    // perimeter fence and a few broken walls
    fence(k, -46, 44, 46, 44, 2.6);
    fence(k, -46, -44, 46, -44, 2.6);
    fence(k, -46, -44, -46, 44, 2.6);
    fence(k, 46, -44, 46, 44, 2.6);
    k.box(20, 0, 30, 12, 1.2, 1.0, { mat: 'wall', tile: 4 });
    k.box(-20, 0, 16, 1.0, 1.2, 10, { mat: 'wall', tile: 4 });
    k.box(34, 0, 14, 10, 1.2, 1.0, { mat: 'wall', tile: 4 });
    for (const [x, z] of [[-34, 30], [34, -8], [-14, 34], [12, -34]]) rock(k, x, z, 1.2, 0.9);
    floodlight(k, 26, 9, -26, 0xfff0d0, 34);
    floodlight(k, -26, 8, 6, 0xfff0d0, 26);
  },
});

// ---------------------------------------------------------------------------
// 6. outpost tower
// ---------------------------------------------------------------------------
MAPS.push({
  id: 'outpost',
  name: 'برج المراقبة',
  size: 78,
  theme: {
    sky: ['#2b3a52', '#6a7d94', '#c9a37a'], skyGlow: '#ffcf9a', glowAmt: 0.6,
    sunDir: [-0.4, 0.3, 0.5],
    fog: { color: 0x8a8f96, density: 0.011 },
    sun: { color: 0xffd9a8, intensity: 3.6, pos: [-34, 30, 26] },
    hemi: [0x9fb6cc, 0x4a4238, 0.95],
    fill: { color: 0x7a9dc0, intensity: 0.5, pos: [26, 16, -24] },
    mats: {
      ground: { kind: 'rock', color: 0x9a9488 },
      wall: { kind: 'concrete', color: 0x9c9a92 },
      wall2: { kind: 'steel', color: 0x7d848a },
      metal: { kind: 'steel', color: 0x646d74 },
      container: { kind: 'steel', color: 0x8b949c },
      glass: { kind: 'steel', color: 0x9fd0e0, emissive: 0x2a5a6a, emissiveIntensity: 0.6 },
      crate: { kind: 'wood', color: 0xa8967a },
      barrel: { kind: 'rust' },
      hazard: { kind: 'hazard' },
      cloth: { kind: 'fabric', color: 0x44584a },
      lamp: { kind: 'steel', color: 0xfff0c8, emissive: 0xffe0a8, emissiveIntensity: 2.2 },
      sandbag: { kind: 'fabric', color: 0x8b8464 },
      stone: { kind: 'rock', color: 0x8f8a80 },
      rock: { kind: 'rock', color: 0x8a857b },
      leaf: { kind: 'fabric', color: 0x3a4f36 },
      bark: { kind: 'wood', color: 0x4f4232 },
      ice: { kind: 'ice' },
      neon: { kind: 'neon' },
    },
  },
  playerSpawn: [0, 0, 30],
  spawns: [[-26, 0, -26], [26, 0, -26], [0, 0, -30], [-28, 0, 8], [28, 0, 8]],
  build(k, b) {
    k.box(0, -0.4, 0, 200, 0.4, 200, { mat: 'ground', solid: false, tile: 8 });
    // rocky rim
    for (let a = 0; a < 26; a++) {
      const ang = (a / 26) * Math.PI * 2;
      const r = 37 + Math.random() * 2;
      rock(k, Math.cos(ang) * r, Math.sin(ang) * r, 2.4 + Math.random(), 2.4 + Math.random() * 1.6);
    }
    // main watchtower with a wide deck
    k.box(0, 0, -14, 12, 8, 12, { mat: 'wall', tile: 4 });
    k.box(0, 8, -14, 15, 0.5, 15, { mat: 'metal', tile: 4 });
    k.rail(-7.5, -21.5, 7.5, -21.5, 8.5);
    k.rail(-7.5, -6.5, 7.5, -6.5, 8.5);
    k.rail(-7.5, -21.5, -7.5, -6.5, 8.5);
    k.rail(7.5, -21.5, 7.5, -6.5, 8.5);
    k.box(0, 8.5, -18, 6, 3, 6, { mat: 'glass', solid: false, tile: 2 });
    k.box(0, 11.5, -18, 7, 0.4, 7, { mat: 'metal', solid: false });
    k.stairs(0, -2.5, 5, 5.5, 8, 's');
    // bunkers and trenches
    for (const [x, z, w, d, h] of [[-20, 6, 12, 8, 3.4], [20, 8, 10, 10, 3.0], [-18, -20, 10, 8, 2.8], [18, -22, 12, 8, 3.2]]) {
      k.box(x, 0, z, w, h, d, { mat: 'wall', tile: 4 });
      k.box(x, h, z, w + 0.5, 0.3, d + 0.5, { mat: 'wall2', solid: false });
      k.box(x, 0, z + d / 2 + 0.6, w * 0.7, 1.0, 0.6, { mat: 'sandbag', solid: false, tile: 1.2 });
      sandbags(k, x + w / 2 + 1.6, z, 3.4, 1.2);
    }
    // connecting walls and ramps
    k.box(0, 0, 6, 1.2, 1.3, 14, { mat: 'wall2', tile: 3 });
    k.box(-12, 0, 16, 14, 1.3, 1.1, { mat: 'wall2', tile: 3 });
    k.box(12, 0, -6, 1.1, 1.3, 12, { mat: 'wall2', tile: 3 });
    k.stairs(-20, 12.5, 4, 4, 3.4, 'n');
    k.stairs(20, 14.5, 4, 4, 3.0, 'n');
    // supply crates and antenna masts
    for (const [x, z] of [[-8, 22], [-6, 24], [8, 24], [10, 22], [0, 26], [-24, -8], [24, -8]]) crate(k, x, z, 1.5);
    for (const [x, z] of [[-28, 24], [28, 24], [-30, -10], [30, -12]]) {
      k.cyl(x, 0, z, 0.12, 0.16, 12, { mat: 'metal', solid: false });
      k.box(x, 11.6, z, 1.2, 0.2, 1.2, { mat: 'metal', solid: false });
    }
    floodlight(k, -6, 6, -6, 0xffe0b0, 24);
    floodlight(k, 6, 6, -22, 0xffe0b0, 24);
    k.decal(0, 18, 8, 8, { mat: 'hazard', y: 0.02 });
  },
});

// ---------------------------------------------------------------------------
// 7. frozen lab
// ---------------------------------------------------------------------------
MAPS.push({
  id: 'lab',
  name: 'مختبر متجمد',
  size: 74,
  theme: {
    sky: ['#081018', '#10222c', '#1b3038'], stars: true,
    fog: { color: 0x14242c, density: 0.014 },
    sun: { color: 0xcfe8ff, intensity: 1.6, pos: [10, 40, 20] },
    hemi: [0x8fd8e8, 0x1a2a30, 0.9],
    fill: { color: 0x4fd8e8, intensity: 0.8, pos: [-20, 12, -20] },
    mats: {
      ground: { kind: 'tile', color: 0xbfe0e8 },
      wall: { kind: 'tile', color: 0xd8eef4 },
      wall2: { kind: 'steel', color: 0x8fa4ae },
      metal: { kind: 'steel', color: 0x7d949e },
      container: { kind: 'steel', color: 0xa8c4cc },
      glass: { kind: 'steel', color: 0x9fe8ff, emissive: 0x2fd0e8, emissiveIntensity: 1.2 },
      crate: { kind: 'steel', color: 0xb0c0c8 },
      barrel: { kind: 'steel', color: 0x9fb8c0 },
      hazard: { kind: 'hazard' },
      cloth: { kind: 'fabric', color: 0x3a5a66 },
      lamp: { kind: 'steel', color: 0xe8ffff, emissive: 0xd0f8ff, emissiveIntensity: 3.0 },
      sandbag: { kind: 'fabric', color: 0x7d8f96 },
      stone: { kind: 'ice', color: 0xdfefff },
      rock: { kind: 'ice', color: 0xdfefff },
      leaf: { kind: 'fabric', color: 0x2a5a5a },
      bark: { kind: 'wood', color: 0x4a5a5a },
      ice: { kind: 'ice', color: 0xdfefff },
      neon: { kind: 'neon' },
    },
  },
  playerSpawn: [0, 0, 28],
  spawns: [[-24, 0, -24], [24, 0, -24], [0, 0, -28], [-26, 0, 4], [26, 0, 4]],
  build(k, b) {
    k.box(0, -0.4, 0, 200, 0.4, 200, { mat: 'ground', solid: false, tile: 5 });
    // outer shell
    k.box(0, 0, b.minZ - 0.8, 80, 9, 1.6, { mat: 'wall', tile: 5 });
    k.box(0, 0, b.maxZ + 0.8, 80, 9, 1.6, { mat: 'wall', tile: 5 });
    k.box(b.minX - 0.8, 0, 0, 1.6, 9, 80, { mat: 'wall', tile: 5 });
    k.box(b.maxX + 0.8, 0, 0, 1.6, 9, 80, { mat: 'wall', tile: 5 });
    // interior lab rooms, each with two doorways so nothing is sealed
    const rooms = [[-22, -18, 18, 16], [6, -22, 16, 14], [24, -14, 12, 18], [-24, 12, 16, 14], [18, 14, 14, 12]];
    for (const [x, z, w, d] of rooms) {
      const door = 3.4;
      const halfW = (w - door) / 2, halfD = (d - door) / 2;
      // north and south walls with a doorway in the middle
      k.box(x - (w + door) / 4, 0, z - d / 2, halfW, 4.2, 0.5, { mat: 'wall2', tile: 4 });
      k.box(x + (w + door) / 4, 0, z - d / 2, halfW, 4.2, 0.5, { mat: 'wall2', tile: 4 });
      k.box(x - (w + door) / 4, 0, z + d / 2, halfW, 4.2, 0.5, { mat: 'wall2', tile: 4 });
      k.box(x + (w + door) / 4, 0, z + d / 2, halfW, 4.2, 0.5, { mat: 'wall2', tile: 4 });
      // east and west walls with a doorway in the middle
      k.box(x - w / 2, 0, z - (d + door) / 4, 0.5, 4.2, halfD, { mat: 'wall2', tile: 4 });
      k.box(x - w / 2, 0, z + (d + door) / 4, 0.5, 4.2, halfD, { mat: 'wall2', tile: 4 });
      k.box(x + w / 2, 0, z - (d + door) / 4, 0.5, 4.2, halfD, { mat: 'wall2', tile: 4 });
      k.box(x + w / 2, 0, z + (d + door) / 4, 0.5, 4.2, halfD, { mat: 'wall2', tile: 4 });
      // doorway lintels
      k.box(x, 3.0, z - d / 2, door, 1.2, 0.5, { mat: 'wall2', solid: false, tile: 2 });
      k.box(x, 3.0, z + d / 2, door, 1.2, 0.5, { mat: 'wall2', solid: false, tile: 2 });
      k.box(x - w / 2, 3.0, z, 0.5, 1.2, door, { mat: 'wall2', solid: false, tile: 2 });
      k.box(x + w / 2, 3.0, z, 0.5, 1.2, door, { mat: 'wall2', solid: false, tile: 2 });
    }
    // frozen specimen tanks
    for (const [x, z] of [[-24, -20], [-19, -20], [8, -24], [12, -24], [26, -18], [-26, 14], [20, 16]]) {
      k.cyl(x, 0, z, 1.0, 1.0, 3.0, { mat: 'glass', seg: 12, tile: 2 });
      k.cyl(x, 0, z, 1.15, 1.15, 0.25, { mat: 'metal', solid: false });
      k.cyl(x, 3.0, z, 1.15, 1.15, 0.3, { mat: 'metal', solid: false });
      k.light(0x4fe0ff, 6, [x, 1.6, z], 7);
    }
    // lab benches
    for (const [x, z, w] of [[-22, -12, 6], [-8, -22, 5], [24, -8, 5], [-24, 8, 6], [14, 18, 6]]) {
      k.box(x, 0, z, w, 1.0, 1.4, { mat: 'metal', tile: 2 });
      k.box(x, 1.0, z, w + 0.2, 0.12, 1.6, { mat: 'wall2', solid: false });
    }
    // ice growths
    for (const [x, z, h] of [[-4, 6, 2.4], [4, -6, 3.0], [-14, 22, 1.8], [30, 26, 2.2], [0, 32, 1.6]]) {
      k.cyl(x, 0, z, 0.1, 1.4, h, { mat: 'ice', seg: 7, tile: 2 });
    }
    // ceiling light strips
    for (const [x, z] of [[0, 0], [-16, -6], [16, -6], [-16, 18], [16, 18], [0, -26]]) {
      k.box(x, 5.6, z, 6, 0.16, 0.5, { mat: 'lamp', solid: false, tile: 1 });
      k.light(0xd8fbff, 14, [x, 5.2, z], 20);
    }
    // airlock frames and cover
    for (const [x, z, w, d] of [[0, 10, 8, 1.0], [0, -10, 8, 1.0], [-10, 0, 1.0, 8], [10, 0, 1.0, 8]]) {
      k.box(x, 0, z, w, 3.0, d, { mat: 'metal', tile: 2 });
    }
    for (const [x, z] of [[-6, 18], [6, 22], [-30, -4], [30, 4]]) crate(k, x, z, 1.4);
  },
});

// ---------------------------------------------------------------------------
// 8. glacier bridge
// ---------------------------------------------------------------------------
MAPS.push({
  id: 'glacier',
  name: 'جسر الجليد',
  size: 92,
  theme: {
    sky: ['#4a7fa8', '#9fc4dc', '#dfeef7'], skyGlow: '#ffffff', glowAmt: 0.5,
    sunDir: [-0.2, 0.6, 0.4],
    fog: { color: 0xc8dced, density: 0.0095 },
    sun: { color: 0xeaf4ff, intensity: 3.6, pos: [-26, 40, 24] },
    hemi: [0xdcf0ff, 0x6a8296, 1.05],
    fill: { color: 0xa8d8ff, intensity: 0.7, pos: [28, 18, -22] },
    mats: {
      ground: { kind: 'ice', color: 0xe8f4ff },
      wall: { kind: 'ice', color: 0xd8ecff },
      wall2: { kind: 'ice', color: 0xc0dcf0 },
      metal: { kind: 'steel', color: 0x8fa8b8 },
      container: { kind: 'steel', color: 0xa8c0d0 },
      glass: { kind: 'ice', color: 0xcff0ff },
      crate: { kind: 'wood', color: 0xb0a890 },
      barrel: { kind: 'rust' },
      hazard: { kind: 'hazard' },
      cloth: { kind: 'fabric', color: 0x4a6a86 },
      lamp: { kind: 'steel', color: 0xffffff, emissive: 0xe0f8ff, emissiveIntensity: 2.2 },
      sandbag: { kind: 'fabric', color: 0x8f9aa0 },
      stone: { kind: 'ice', color: 0xd0e8f8 },
      rock: { kind: 'rock', color: 0x9fb0bc },
      leaf: { kind: 'fabric', color: 0x4a6a6a },
      bark: { kind: 'wood', color: 0x5a5a52 },
      ice: { kind: 'ice', color: 0xe8f4ff },
      neon: { kind: 'neon' },
    },
  },
  playerSpawn: [0, 0, 36],
  spawns: [[-32, 0, -32], [32, 0, -32], [0, 0, -36], [-34, 0, 6], [34, 0, 6]],
  build(k, b) {
    // two plateaus with a chasm between them
    k.box(-28, -0.4, 0, 36, 0.4, 200, { mat: 'ground', solid: false, tile: 8 });
    k.box(28, -0.4, 0, 36, 0.4, 200, { mat: 'ground', solid: false, tile: 8 });
    k.box(0, -6, 0, 24, 0.4, 200, { mat: 'ground', solid: false, tile: 8 });
    k.box(0, -6, 0, 24, 5.6, 200, { mat: 'wall2', solid: false, tile: 8 });
    // ice walls rising from the chasm
    for (let z = -40; z <= 40; z += 8) {
      k.box(-13, -6, z, 2.5, 6 + Math.random() * 3, 3, { mat: 'ice', solid: false, tile: 3 });
      k.box(13, -6, z, 2.5, 6 + Math.random() * 3, 3, { mat: 'ice', solid: false, tile: 3 });
    }
    // three bridges across
    for (const z of [-26, 0, 26]) {
      k.box(0, 0, z, 30, 0.6, 5.5, { mat: 'ice', tile: 4 });
      k.rail(-15, z - 2.6, 15, z - 2.6, 0.6);
      k.rail(-15, z + 2.6, 15, z + 2.6, 0.6);
    }
    // plateau structures: ice blocks and a research hut
    for (const [x, z, w, d, h] of [[-28, -18, 10, 10, 3.4], [-30, 14, 8, 12, 2.6], [28, -20, 10, 12, 3.8], [30, 12, 10, 10, 3.0]]) {
      k.box(x, 0, z, w, h, d, { mat: 'wall', tile: 4 });
      k.box(x, h, z, w + 0.4, 0.3, d + 0.4, { mat: 'wall2', solid: false });
    }
    // ice spires
    for (const [x, z, h] of [[-18, 30, 7], [18, -30, 8], [-36, 0, 6], [36, -4, 7], [-8, -34, 5], [10, 34, 6]]) {
      k.cyl(x, 0, z, 0.2, 2.2, h, { mat: 'ice', seg: 6, solid: true, tile: 3 });
    }
    for (const [x, z] of [[-22, 6], [22, -8], [-26, -30], [26, 30]]) {
      crate(k, x, z, 1.4);
      barrel(k, x + 1.6, z + 0.5);
    }
    sandbags(k, -6, -12, 4, 1.1);
    sandbags(k, 6, 12, 4, 1.1);
    for (const [x, z] of [[-30, 24], [30, -26]]) {
      k.cyl(x, 0, z, 0.12, 0.16, 9, { mat: 'metal', solid: false });
      k.box(x, 8.6, z, 1.0, 0.2, 1.0, { mat: 'lamp', solid: false, tile: 1 });
      k.light(0xdff2ff, 12, [x, 8, z], 20);
    }
    k.decal(-28, 0, 12, 12, { mat: 'hazard', y: 0.02 });
    k.decal(28, 0, 12, 12, { mat: 'hazard', y: 0.02 });
  },
});

// ---------------------------------------------------------------------------
// 9. lost temple
// ---------------------------------------------------------------------------
MAPS.push({
  id: 'temple',
  name: 'المعبد المفقود',
  size: 86,
  theme: {
    sky: ['#1d3a2c', '#4a7a52', '#c8b878'], skyGlow: '#ffe9a0', glowAmt: 0.45,
    sunDir: [0.3, 0.5, -0.4],
    fog: { color: 0x6f8a62, density: 0.014 },
    sun: { color: 0xfff0c0, intensity: 3.8, pos: [26, 38, -28] },
    hemi: [0x9fd0a0, 0x3a3020, 0.9],
    fill: { color: 0x7fd8b0, intensity: 0.45, pos: [-24, 14, 24] },
    mats: {
      ground: { kind: 'rock', color: 0x7d8a5e },
      wall: { kind: 'rock', color: 0xa8a48a },
      wall2: { kind: 'rock', color: 0x8a8670 },
      metal: { kind: 'rust', color: 0x9a8a60 },
      container: { kind: 'wood', color: 0x8a7452 },
      glass: { kind: 'ice', color: 0x8fd8c0, emissive: 0x2a6a58, emissiveIntensity: 0.5 },
      crate: { kind: 'wood', color: 0x9a8460 },
      barrel: { kind: 'rust' },
      hazard: { kind: 'hazard' },
      cloth: { kind: 'fabric', color: 0x5a6a3a },
      lamp: { kind: 'steel', color: 0xffe8a0, emissive: 0xffd070, emissiveIntensity: 2.4 },
      sandbag: { kind: 'fabric', color: 0x8a8260 },
      stone: { kind: 'rock', color: 0xa8a48a },
      rock: { kind: 'rock', color: 0x8a8670 },
      leaf: { kind: 'fabric', color: 0x2f5a34 },
      bark: { kind: 'wood', color: 0x4a3a26 },
      ice: { kind: 'ice' },
      neon: { kind: 'neon' },
    },
  },
  playerSpawn: [0, 0, 32],
  spawns: [[-30, 0, -30], [30, 0, -30], [0, 0, -34], [-32, 0, 6], [32, 0, 6]],
  build(k, b) {
    k.box(0, -0.4, 0, 220, 0.4, 220, { mat: 'ground', solid: false, tile: 9 });
    // stepped pyramid at the north end
    for (let i = 0; i < 5; i++) {
      const s = 26 - i * 4;
      k.box(0, 0, -30, s, 2.0, s, { mat: 'stone', tile: 5 });
    }
    k.box(0, 10, -30, 8, 4, 8, { mat: 'wall2', tile: 4 });
    k.box(0, 14, -30, 10, 0.6, 10, { mat: 'stone', solid: false });
    k.stairs(0, -16, 6, 5, 2.0, 's');
    k.stairs(0, -20, 5, 4, 4.0, 's');
    // colonnade down both sides
    for (let z = -18; z <= 18; z += 6) {
      column(k, -18, z, 7, 0.5);
      column(k, 18, z, 7, 0.5);
    }
    for (const z of [-18, -12, -6, 0, 6, 12, 18]) {
      k.box(-18, 7, z, 2.6, 0.6, 2.6, { mat: 'stone', solid: false });
      k.box(18, 7, z, 2.6, 0.6, 2.6, { mat: 'stone', solid: false });
    }
    k.box(-18, 7.6, 0, 1.6, 0.4, 42, { mat: 'stone', solid: false });
    k.box(18, 7.6, 0, 1.6, 0.4, 42, { mat: 'stone', solid: false });
    // water pools with stone rims
    for (const [x, z, w, d] of [[-9, 8, 10, 8], [9, -8, 10, 8]]) {
      k.box(x, -1.4, z, w, 1.2, d, { mat: 'wall2', solid: false, tile: 4 });
      k.box(x, -0.25, z, w - 1.2, 0.1, d - 1.2, { mat: 'glass', solid: false, tile: 3 });
      k.box(x, 0, z - d / 2, w, 0.9, 0.6, { mat: 'stone', tile: 3 });
      k.box(x, 0, z + d / 2, w, 0.9, 0.6, { mat: 'stone', tile: 3 });
      k.box(x - w / 2, 0, z, 0.6, 0.9, d, { mat: 'stone', tile: 3 });
      k.box(x + w / 2, 0, z, 0.6, 0.9, d, { mat: 'stone', tile: 3 });
    }
    // fallen blocks, jungle growth
    for (const [x, z, w, d, h] of [[-4, -6, 3, 2, 1.4], [5, 4, 2, 3, 1.2], [-12, -14, 4, 1.6, 1.0], [13, 14, 3.6, 1.6, 1.2]]) {
      k.box(x, 0, z, w, h, d, { mat: 'stone', tile: 2 });
    }
    for (const [x, z] of [[-30, 24], [30, 24], [-32, -8], [32, -6], [-24, -26], [26, -26], [0, 26]]) tree(k, x, z, 7, 'palm');
    for (const [x, z] of [[-14, 26], [16, 26], [-26, 2], [26, 2]]) {
      k.box(x, 0, z, 2.2, 1.2, 2.2, { mat: 'leaf', solid: false, tile: 2 });
    }
    // braziers
    for (const [x, z] of [[-18, -22], [18, -22], [-6, 24], [6, 24]]) {
      k.cyl(x, 0, z, 0.4, 0.5, 1.2, { mat: 'metal', tile: 1 });
      k.box(x, 1.2, z, 0.7, 0.2, 0.7, { mat: 'lamp', solid: false, tile: 1 });
      k.light(0xffb060, 12, [x, 1.6, z], 14);
    }
    for (const [x, z] of [[-22, 10], [22, -10]]) sandbags(k, x, z, 4, 1.1);
  },
});

// ---------------------------------------------------------------------------
// 10. timber camp
// ---------------------------------------------------------------------------
function logStack(k, x, z, len = 8, rows = 3) {
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < 3; i++) {
      const y = 0.4 + r * 0.75;
      const off = (i - 1) * 0.85 + (r % 2 ? 0.4 : 0);
      k.cyl(x + off, y, z, 0.4, 0.4, len, { mat: 'bark', seg: 8, tile: 2, solid: r === 0 });
    }
  }
  k.colliders.push({ minX: x - 1.5, maxX: x + 1.5, minY: 0, maxY: 0.6 + rows * 0.75, minZ: z - len / 2, maxZ: z + len / 2 });
}

MAPS.push({
  id: 'timber',
  name: 'معسكر الحطابين',
  size: 84,
  theme: {
    sky: ['#3f5f7a', '#8aa8b8', '#d8c8a0'], skyGlow: '#ffd9a0', glowAmt: 0.4,
    sunDir: [0.45, 0.4, 0.2],
    fog: { color: 0x9aa894, density: 0.012 },
    sun: { color: 0xffe8c0, intensity: 3.4, pos: [30, 34, 16] },
    hemi: [0xbcd0c0, 0x4a4230, 0.95],
    fill: { color: 0x9fc0d8, intensity: 0.4, pos: [-26, 16, -24] },
    mats: {
      ground: { kind: 'rock', color: 0x7a6a4a },
      wall: { kind: 'wood', color: 0xb09070 },
      wall2: { kind: 'wood', color: 0x8a7050 },
      metal: { kind: 'rust', color: 0xa08a60 },
      container: { kind: 'steel', color: 0x8a7a5a },
      glass: { kind: 'steel', color: 0xffcf8a, emissive: 0xffb060, emissiveIntensity: 1.0 },
      crate: { kind: 'wood', color: 0xb09468 },
      barrel: { kind: 'rust' },
      hazard: { kind: 'hazard' },
      cloth: { kind: 'fabric', color: 0x6a4a32 },
      lamp: { kind: 'steel', color: 0xfff0c0, emissive: 0xffe0a0, emissiveIntensity: 2.2 },
      sandbag: { kind: 'fabric', color: 0x8a8060 },
      stone: { kind: 'rock', color: 0x8a8270 },
      rock: { kind: 'rock', color: 0x827a68 },
      leaf: { kind: 'fabric', color: 0x2f4a2c },
      bark: { kind: 'wood', color: 0x5a4630 },
      ice: { kind: 'ice' },
      neon: { kind: 'neon' },
    },
  },
  playerSpawn: [0, 0, 34],
  spawns: [[-30, 0, -28], [30, 0, -28], [0, 0, -34], [-32, 0, 8], [32, 0, 8]],
  build(k, b) {
    k.box(0, -0.4, 0, 220, 0.4, 220, { mat: 'ground', solid: false, tile: 8 });
    // pine forest ring
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const r = 34 + Math.random() * 5;
      tree(k, Math.cos(a) * r, Math.sin(a) * r, 7 + Math.random() * 4, 'pine');
    }
    for (const [x, z] of [[-24, -6], [24, 6], [-10, -26], [12, 26], [-26, 24], [26, -24]]) {
      tree(k, x, z, 8, 'pine');
    }
    // cabins
    for (const [x, z, w, d, h] of [[-22, -18, 12, 10, 4], [20, -20, 12, 10, 4.5], [-20, 16, 10, 10, 3.6], [22, 18, 12, 10, 4]]) {
      building(k, x, z, w, d, h, { mat: 'wall', lit: true });
      k.box(x, 0, z + d / 2 + 1.2, w * 0.7, 0.25, 2.4, { mat: 'wall2', solid: false, tile: 2 });
    }
    // sawmill: raised deck with a roof on posts
    k.box(0, 0, -22, 16, 1.2, 12, { mat: 'wall2', tile: 4 });
    for (const [dx, dz] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) {
      k.box(dx, 1.2, -22 + dz, 0.5, 5, 0.5, { mat: 'bark', solid: false });
    }
    k.box(0, 6.2, -22, 17, 0.5, 13, { mat: 'wall', solid: false, tile: 4 });
    k.stairs(0, -15, 5, 3, 1.2, 's');
    k.rail(-8, -16, 8, -16, 1.2);
    k.box(0, 1.2, -24, 6, 1.0, 4, { mat: 'metal', tile: 2 });
    // log stacks and cut stumps
    logStack(k, -10, 6, 10, 3);
    logStack(k, 12, -2, 8, 2);
    logStack(k, -6, 18, 9, 3);
    for (const [x, z] of [[-16, 0], [16, 10], [-2, -8], [8, 22], [-24, -2]]) {
      k.cyl(x, 0, z, 0.6, 0.7, 0.9, { mat: 'bark', tile: 1.5 });
    }
    for (const [x, z] of [[-4, 10], [4, -6], [18, -8], [-18, 22]]) {
      crate(k, x, z, 1.5);
      barrel(k, x + 1.7, z - 0.5);
    }
    sandbags(k, 4, 14, 4.5, 1.1);
    sandbags(k, -12, -12, 4.5, 1.1);
    // watch platform
    k.box(26, 0, -4, 5, 4.5, 5, { mat: 'wall', tile: 3 });
    k.box(26, 4.5, -4, 6, 0.4, 6, { mat: 'wall2', solid: false });
    k.rail(23, -7, 29, -7, 4.9);
    k.rail(23, -1, 29, -1, 4.9);
    k.stairs(30.5, -4, 2.4, 4, 4.5, 's');
    for (const [x, z] of [[-14, 28], [14, 30]]) {
      k.cyl(x, 0, z, 0.4, 0.5, 1.2, { mat: 'metal', tile: 1 });
      k.box(x, 1.2, z, 0.8, 0.2, 0.8, { mat: 'lamp', solid: false, tile: 1 });
      k.light(0xffb060, 10, [x, 1.6, z], 12);
    }
    k.decal(0, 4, 10, 1.2, { mat: 'hazard' });
  },
});

// ---------------------------------------------------------------------------
// 11. neon rooftop
// ---------------------------------------------------------------------------
MAPS.push({
  id: 'neon',
  name: 'نيون سيتي',
  size: 80,
  theme: {
    sky: ['#05030f', '#120a26', '#3a1050'], skyGlow: '#ff4fd8', glowAmt: 0.35, stars: true,
    sunDir: [-0.3, 0.5, 0.4],
    fog: { color: 0x1a0f2a, density: 0.017 },
    sun: { color: 0x9fb0ff, intensity: 1.2, pos: [-20, 40, 24] },
    hemi: [0x3a2a5a, 0x0a0612, 0.8],
    fill: { color: 0xff4fd8, intensity: 0.6, pos: [24, 14, -20] },
    mats: {
      ground: { kind: 'concrete', color: 0x5a5a6a },
      wall: { kind: 'concrete', color: 0x6a6a7a },
      wall2: { kind: 'steel', color: 0x4a4a5a },
      metal: { kind: 'steel', color: 0x5a5a6a },
      container: { kind: 'steel', color: 0x6a5a7a },
      glass: { kind: 'steel', color: 0x9fd8ff, emissive: 0x2a8ac0, emissiveIntensity: 1.1 },
      crate: { kind: 'steel', color: 0x6a6a7a },
      barrel: { kind: 'rust' },
      hazard: { kind: 'hazard' },
      cloth: { kind: 'fabric', color: 0x3a2a4a },
      lamp: { kind: 'steel', color: 0xffe8ff, emissive: 0xffd0ff, emissiveIntensity: 2.6 },
      sandbag: { kind: 'fabric', color: 0x5a5a62 },
      stone: { kind: 'concrete', color: 0x6a6a7a },
      rock: { kind: 'concrete', color: 0x6a6a7a },
      leaf: { kind: 'fabric', color: 0x2a3a3a },
      bark: { kind: 'wood', color: 0x4a4a52 },
      ice: { kind: 'ice' },
      neon: { kind: 'neon' },
    },
  },
  playerSpawn: [0, 0, 32],
  spawns: [[-28, 0, -28], [28, 0, -28], [0, 0, -32], [-30, 0, 6], [30, 0, 6]],
  build(k, b) {
    k.box(0, -0.4, 0, 200, 0.4, 200, { mat: 'ground', solid: false, tile: 7 });
    // roof sections at three heights with gaps between them
    k.box(-22, 0, -16, 26, 0.8, 26, { mat: 'wall', tile: 6 });
    k.box(22, 0, -16, 26, 2.4, 26, { mat: 'wall', tile: 6 });
    k.box(-22, 0, 20, 26, 1.6, 22, { mat: 'wall', tile: 6 });
    k.box(22, 0, 20, 26, 0.8, 22, { mat: 'wall', tile: 6 });
    k.box(0, 0, 2, 16, 1.2, 14, { mat: 'wall2', tile: 5 });
    // bridges across the gaps
    k.box(-4, 1.2, 12, 4, 0.4, 14, { mat: 'metal', tile: 3 });
    k.box(4, 0.8, -4, 30, 0.4, 4, { mat: 'metal', tile: 3 });
    k.rail(-6, 12, -2, 12, 1.6);
    // parapets
    for (const [x, z, w, d] of [[-22, -29, 26, 0.6], [-22, -3, 26, 0.6], [22, -29, 26, 0.6], [22, -3, 26, 0.6], [-22, 31, 26, 0.6], [22, 31, 26, 0.6]]) {
      k.box(x, 0.8, z, w, 1.2, d, { mat: 'wall2', solid: false, tile: 4 });
    }
    // rooftop machinery
    for (const [x, z, w, d, h] of [[-26, -22, 6, 5, 1.6], [-16, -10, 4, 4, 1.2], [26, -22, 6, 6, 2.2], [18, -8, 5, 4, 1.4], [-26, 24, 5, 5, 1.8], [26, 24, 6, 5, 1.4]]) {
      k.box(x, 0.8, z, w, h, d, { mat: 'metal', tile: 3 });
      k.box(x, 0.8 + h, z, w * 0.6, 0.3, d * 0.6, { mat: 'steel', solid: false });
    }
    // neon signs everywhere
    neonSign(k, -22, 4.5, -30, 12, 2.2, 0xff2fa0, 0);
    neonSign(k, 22, 5.5, -30, 12, 2.4, 0x22d3ee, 0);
    neonSign(k, -34, 4.0, 10, 2.4, 8, 0xffd166, Math.PI / 2);
    neonSign(k, 34, 4.0, 10, 2.4, 8, 0x9d6bff, -Math.PI / 2);
    neonSign(k, 0, 6.0, 34, 14, 2.0, 0x4fe3d0, Math.PI);
    // helipad
    k.decal(22, 20, 9, 9, { mat: 'hazard', y: 0.82 });
    k.box(22, 1.2, 20, 0.8, 0.05, 6, { mat: 'lamp', solid: false, tile: 1 });
    // AC units and ducts as cover
    for (const [x, z] of [[-8, 18], [8, -18], [-14, 2], [14, 2], [0, -6], [-2, 26]]) {
      crate(k, x, z, 1.5, x % 2 ? 0.8 : 1.6);
    }
    for (const [x, z] of [[-18, -6], [18, -24]]) barrel(k, x, z);
    for (const [x, z] of [[-6, 4], [6, 4], [0, 10]]) {
      k.light(0xff6ae0, 14, [x, 3, z], 18);
    }
    // antenna masts
    for (const [x, z] of [[-30, -28], [30, -28], [-30, 28], [30, 28]]) {
      k.cyl(x, 0, z, 0.1, 0.18, 12, { mat: 'metal', solid: false });
      k.box(x, 12, z, 1.2, 0.2, 1.2, { mat: 'lamp', solid: false, tile: 1 });
    }
  },
});

// ---------------------------------------------------------------------------
// 12. orbital deck
// ---------------------------------------------------------------------------
MAPS.push({
  id: 'orbital',
  name: 'السفينة الفضائية',
  size: 76,
  theme: {
    sky: ['#02040a', '#050a16', '#0a1424'], stars: true, skyGlow: '#3fa8ff', glowAmt: 0.15,
    sunDir: [0.6, 0.3, 0.2],
    fog: { color: 0x081018, density: 0.012 },
    sun: { color: 0xa8c8ff, intensity: 1.8, pos: [26, 30, -20] },
    hemi: [0x5a7a9a, 0x0a0e14, 0.8],
    fill: { color: 0x3fa8ff, intensity: 0.7, pos: [-20, 10, 20] },
    mats: {
      ground: { kind: 'steel', color: 0x9aa8b4 },
      wall: { kind: 'steel', color: 0xa8b4c0 },
      wall2: { kind: 'steel', color: 0x6a7682 },
      metal: { kind: 'steel', color: 0x7a8794 },
      container: { kind: 'steel', color: 0x8a96a2 },
      glass: { kind: 'steel', color: 0x9fe0ff, emissive: 0x2fa8e8, emissiveIntensity: 1.6 },
      crate: { kind: 'steel', color: 0x8a96a2 },
      barrel: { kind: 'steel', color: 0x9aa8b4 },
      hazard: { kind: 'hazard' },
      cloth: { kind: 'fabric', color: 0x3a4a5a },
      lamp: { kind: 'steel', color: 0xd8f0ff, emissive: 0x9fe0ff, emissiveIntensity: 3.0 },
      sandbag: { kind: 'fabric', color: 0x5a6a76 },
      stone: { kind: 'steel', color: 0x8a96a2 },
      rock: { kind: 'steel', color: 0x8a96a2 },
      leaf: { kind: 'fabric', color: 0x2a4a4a },
      bark: { kind: 'wood', color: 0x4a4a52 },
      ice: { kind: 'ice' },
      neon: { kind: 'neon' },
    },
  },
  playerSpawn: [0, 0, 30],
  spawns: [[-26, 0, -26], [26, 0, -26], [0, 0, -30], [-28, 0, 6], [28, 0, 6]],
  build(k, b) {
    k.box(0, -0.4, 0, 200, 0.4, 200, { mat: 'ground', solid: false, tile: 6 });
    // hull
    k.box(0, 0, b.minZ - 0.8, 80, 9, 1.6, { mat: 'wall', tile: 6 });
    k.box(0, 0, b.maxZ + 0.8, 80, 9, 1.6, { mat: 'wall', tile: 6 });
    k.box(b.minX - 0.8, 0, 0, 1.6, 9, 80, { mat: 'wall', tile: 6 });
    k.box(b.maxX + 0.8, 0, 0, 1.6, 9, 80, { mat: 'wall', tile: 6 });
    k.box(0, 9, 0, 82, 0.6, 82, { mat: 'wall2', solid: false, tile: 8 });
    // corridor walls: two long spines with cross links
    for (const x of [-12, 12]) {
      for (let z = -30; z <= 30; z += 20) {
        k.box(x, 0, z + 5, 0.8, 4.4, 14, { mat: 'wall', tile: 4 });
        k.box(x, 0, z - 5, 0.8, 4.4, 4, { mat: 'wall', tile: 4 });
      }
    }
    for (const z of [-18, 0, 18]) {
      k.box(0, 0, z, 26, 4.4, 0.8, { mat: 'wall', tile: 4 });
      k.box(6, 4.4, z, 8, 0.3, 1.2, { mat: 'lamp', solid: false, tile: 1 });
    }
    // glowing floor strips
    for (const x of [-24, -6, 6, 24]) {
      k.decal(x, 0, 0.35, 62, { mat: 'glass', y: 0.01 });
    }
    // cargo modules
    for (const [x, z] of [[-24, -22], [-24, 22], [24, -22], [24, 22], [-30, 0], [30, 0]]) {
      k.box(x, 0, z, 5, 2.6, 5, { mat: 'container', tile: 3 });
      k.box(x, 2.6, z, 5.2, 0.2, 5.2, { mat: 'metal', solid: false });
      k.box(x, 1.2, z + 2.55, 1.6, 0.6, 0.1, { mat: 'glass', solid: false, tile: 1 });
    }
    // airlock frames / cover
    for (const [x, z, w, d] of [[0, -26, 10, 1.0], [0, 26, 10, 1.0], [-18, 8, 1.0, 8], [18, -8, 1.0, 8]]) {
      k.box(x, 0, z, w, 3.2, d, { mat: 'metal', tile: 2 });
    }
    for (const [x, z] of [[-6, 10], [6, -10], [-16, -4], [16, 4]]) crate(k, x, z, 1.4);
    // command console dais
    k.box(0, 0, -32, 14, 1.0, 6, { mat: 'wall2', tile: 3 });
    k.box(0, 1.0, -33, 12, 0.9, 2.4, { mat: 'glass', solid: false, tile: 2 });
    k.stairs(0, -28, 6, 2.5, 1.0, 's');
    for (const [x, z] of [[-24, 0], [24, 0], [0, 14], [0, -14]]) {
      k.box(x, 4.2, z, 3, 0.2, 0.6, { mat: 'lamp', solid: false, tile: 1 });
      k.light(0x8fd8ff, 12, [x, 3.8, z], 18);
    }
    k.decal(0, 0, 8, 8, { mat: 'hazard', y: 0.02 });
  },
});

// ---------------------------------------------------------------------------
// 13. blackout harbour
// ---------------------------------------------------------------------------
MAPS.push({
  id: 'harbor',
  name: 'ميناء أسود',
  size: 90,
  theme: {
    sky: ['#02050c', '#0a1220', '#16202c'], stars: true, skyGlow: '#7fb8ff', glowAmt: 0.12,
    sunDir: [0.2, 0.6, -0.4],
    fog: { color: 0x0e1620, density: 0.016 },
    sun: { color: 0x8fb0d8, intensity: 1.4, pos: [24, 34, 20] },
    hemi: [0x2a3a50, 0x05080c, 0.7],
    fill: { color: 0x5a8ac0, intensity: 0.4, pos: [-24, 12, -20] },
    mats: {
      ground: { kind: 'asphalt', color: 0x8a8a90 },
      wall: { kind: 'concrete', color: 0x8a8a88 },
      wall2: { kind: 'steel', color: 0x6a7278 },
      metal: { kind: 'steel', color: 0x5a646c },
      container: { kind: 'steel', color: 0x7a8894 },
      glass: { kind: 'steel', color: 0x9fd0ff, emissive: 0x2a6a9a, emissiveIntensity: 1.0 },
      crate: { kind: 'wood', color: 0x8a7a60 },
      barrel: { kind: 'rust' },
      hazard: { kind: 'hazard' },
      cloth: { kind: 'fabric', color: 0x3a4650 },
      lamp: { kind: 'steel', color: 0xfff0d0, emissive: 0xffe0b0, emissiveIntensity: 2.6 },
      sandbag: { kind: 'fabric', color: 0x6a6a5a },
      stone: { kind: 'concrete', color: 0x8a8a88 },
      rock: { kind: 'concrete', color: 0x7a7a78 },
      leaf: { kind: 'fabric', color: 0x2a3a30 },
      bark: { kind: 'wood', color: 0x4a4038 },
      ice: { kind: 'ice' },
      neon: { kind: 'neon' },
    },
  },
  playerSpawn: [0, 0, 34],
  spawns: [[-32, 0, -30], [32, 0, -30], [0, 0, -34], [-34, 0, 6], [34, 0, 6]],
  build(k, b) {
    k.box(0, -0.4, 0, 240, 0.4, 240, { mat: 'ground', solid: false, tile: 8 });
    // water at the north end
    k.box(0, -1.4, -34, 90, 1.2, 22, { mat: 'glass', solid: false, tile: 6 });
    k.box(0, -0.2, -23.4, 90, 1.4, 1.2, { mat: 'wall', tile: 6 });
    // container rows
    const rows = [
      [-30, -14, 12, 2.6, 2], [-30, 0, 12, 2.6, 3], [-30, 16, 12, 2.6, 2],
      [30, -14, 12, 2.6, 3], [30, 2, 12, 2.6, 2], [30, 18, 12, 2.6, 3],
      [-10, -6, 2.6, 12, 2], [10, -6, 2.6, 12, 3], [-10, 20, 2.6, 10, 2], [10, 20, 2.6, 10, 2],
      [0, 10, 14, 2.6, 1],
    ];
    for (const [x, z, w, d, lv] of rows) {
      let y = 0;
      for (let i = 0; i < lv; i++) {
        k.box(x, y, z, w, 2.6, d, { mat: 'container', tile: 3 });
        k.box(x, y + 2.48, z, w + 0.08, 0.14, d + 0.08, { mat: 'metal', solid: false });
        y += 2.6;
      }
    }
    // dock cranes
    for (const cx of [-22, 22]) {
      k.box(cx, 0, -20, 1.4, 14, 1.4, { mat: 'metal', solid: false });
      k.box(cx, 13.4, -14, 1.4, 1.4, 14, { mat: 'metal', solid: false });
      k.box(cx, 10.4, -8, 0.6, 3, 0.6, { mat: 'metal', solid: false });
      k.light(0xfff0d0, 10, [cx, 13, -20], 20);
    }
    // ship hulls moored at the dock
    for (const [x, z, len] of [[-24, -36, 30], [24, -40, 26]]) {
      k.box(x, -1.2, z, len, 6, 12, { mat: 'container', tile: 5 });
      k.box(x, 4.8, z, len - 2, 2.6, 10, { mat: 'wall2', solid: false });
      k.box(x, 7.4, z, len - 4, 0.4, 8, { mat: 'metal', solid: false });
      k.box(x - len / 2 + 4, 4.8, z, 4, 3.6, 8, { mat: 'wall', solid: false });
    }
    // dock edge lamps and bollards
    for (let x = -40; x <= 40; x += 10) {
      k.cyl(x, 0, -22, 0.3, 0.35, 0.8, { mat: 'metal', solid: false });
    }
    floodlight(k, -16, 8, -18, 0xfff0d0, 34);
    floodlight(k, 16, 8, -18, 0xfff0d0, 34);
    floodlight(k, 0, 9, 12, 0xffe8c0, 30);
    // scattered cover and clutter
    for (const [x, z] of [[-6, -16], [6, 6], [-14, 28], [14, -14], [0, 26], [-36, 24], [36, 26]]) {
      crate(k, x, z, 1.6);
      barrel(k, x + 1.8, z + 0.4);
    }
    sandbags(k, -4, 0, 5, 1.1);
    sandbags(k, 4, -12, 5, 1.1);
    for (const [x, z] of [[-36, -4], [36, 8]]) {
      k.cyl(x, 0, z, 0.12, 0.16, 10, { mat: 'metal', solid: false });
      k.box(x, 9.6, z, 1.0, 0.2, 1.0, { mat: 'lamp', solid: false, tile: 1 });
    }
    k.decal(0, 30, 12, 1.4, { mat: 'hazard' });
  },
});

export function mapById(id) {
  return MAPS.find((m) => m.id === id) || MAPS[0];
}
