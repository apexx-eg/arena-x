import * as THREE from 'three';
import { surface, blobShadowTexture, envTexture } from './textures.js';
import { MAPS, mapById } from './maps.js';

// ---------------------------------------------------------------------------
// Geometry helpers: everything static is merged per material so a map costs a
// handful of draw calls.
// ---------------------------------------------------------------------------
function boxGeom(w, h, d, pos, tile) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = dims[f];
    for (let k = 0; k < 6; k++) {
      const i = f * 6 + k;
      uv.setXY(i, uv.getX(i) * (su / tile), uv.getY(i) * (sv / tile));
    }
  }
  g.translate(pos[0], pos[1], pos[2]);
  return g;
}

function cylGeom(rt, rb, h, seg, pos, tile) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, false).toNonIndexed();
  const uv = g.attributes.uv;
  const circ = Math.PI * (rt + rb);
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * (circ / tile), uv.getY(i) * (h / tile));
  }
  g.translate(pos[0], pos[1], pos[2]);
  return g;
}

function mergeGeoms(list) {
  let total = 0;
  for (const g of list) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const uvs = new Float32Array(total * 2);
  let o = 0;
  for (const g of list) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    uvs.set(g.attributes.uv.array, o * 2);
    o += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.computeBoundingSphere();
  return out;
}

// ---------------------------------------------------------------------------
// Kit: the little vocabulary every map is written in.
// ---------------------------------------------------------------------------
export class Kit {
  constructor(scene, theme) {
    this.scene = scene;
    this.theme = theme;
    this.colliders = [];
    this.buckets = new Map();
    this.materials = new Map();
    this.extras = [];
    this.lights = [];
    this.meshes = [];
  }

  material(name) {
    if (this.materials.has(name)) return this.materials.get(name);
    const spec = (this.theme.mats && this.theme.mats[name]) || { kind: 'concrete' };
    const mat = surface(spec.kind || name, {
      color: spec.color !== undefined ? spec.color : 0xffffff,
      emissive: spec.emissive !== undefined ? spec.emissive : 0x000000,
      emissiveIntensity: spec.emissiveIntensity || 0,
      transparent: !!spec.transparent,
      opacity: spec.opacity !== undefined ? spec.opacity : 1,
    });
    this.materials.set(name, mat);
    return mat;
  }

  bucket(name) {
    if (!this.buckets.has(name)) this.buckets.set(name, []);
    return this.buckets.get(name);
  }

  // y is the base of the box
  box(x, y, z, w, h, d, opt = {}) {
    const matName = opt.mat || 'wall';
    const tile = opt.tile || 4;
    this.bucket(matName).push(boxGeom(w, h, d, [x, y + h / 2, z], tile));
    if (opt.solid !== false) {
      this.colliders.push({
        minX: x - w / 2, maxX: x + w / 2,
        minY: y, maxY: y + h,
        minZ: z - d / 2, maxZ: z + d / 2,
        top: y + h,
      });
    }
    return this;
  }

  cyl(x, y, z, rTop, rBot, h, opt = {}) {
    const matName = opt.mat || 'metal';
    const tile = opt.tile || 2;
    this.bucket(matName).push(cylGeom(rTop, rBot, h, opt.seg || 10, [x, y + h / 2, z], tile));
    if (opt.solid !== false) {
      const r = Math.max(rTop, rBot);
      this.colliders.push({ minX: x - r, maxX: x + r, minY: y, maxY: y + h, minZ: z - r, maxZ: z + r });
    }
    return this;
  }

  // flat quad on the floor (painted markings, grates, decals)
  decal(x, z, w, d, opt = {}) {
    const y = (opt.y || 0) + 0.012;
    this.bucket(opt.mat || 'hazard').push(boxGeom(w, 0.02, d, [x, y, z], opt.tile || 2));
    return this;
  }

  plane(x, y, z, w, h, opt = {}) {
    const g = new THREE.PlaneGeometry(w, h);
    const m = new THREE.Mesh(g, opt.material || this.material(opt.mat || 'wall'));
    m.position.set(x, y, z);
    if (opt.ry) m.rotation.y = opt.ry;
    if (opt.rx) m.rotation.x = opt.rx;
    m.castShadow = false;
    m.receiveShadow = false;
    this.scene.add(m);
    this.meshes.push(m);
    return m;
  }

  stairs(x, z, width, depth, height, dir = 's', opt = {}) {
    const steps = Math.max(2, Math.round(height / 0.38));
    const stepH = height / steps;
    const stepD = depth / steps;
    for (let i = 0; i < steps; i++) {
      const h = height - i * stepH;
      let px = x, pz = z, w = width, d = stepD;
      const off = stepD * (i + 0.5);
      if (dir === 's') { pz = z + off; w = width; d = stepD; }
      if (dir === 'n') { pz = z - off; w = width; d = stepD; }
      if (dir === 'e') { px = x + off; w = stepD; d = depth; }
      if (dir === 'w') { px = x - off; w = stepD; d = depth; }
      this.box(px, 0, pz, w, h, d, { mat: opt.mat || 'wall', tile: 2.4 });
    }
    return this;
  }

  // railing along a straight line, y = deck height
  rail(x1, z1, x2, z2, y, opt = {}) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(2, Math.round(len / 2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const pz = z1 + (z2 - z1) * t;
      this.box(px, y, pz, 0.1, 1.0, 0.1, { mat: opt.mat || 'metal', solid: false });
    }
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const horiz = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    this.box(cx, y + 0.94, cz, horiz ? len : 0.1, 0.1, horiz ? 0.1 : len, { mat: opt.mat || 'metal', solid: false });
    this.box(cx, y + 0.5, cz, horiz ? len : 0.06, 0.06, horiz ? 0.06 : len, { mat: opt.mat || 'metal', solid: false });
    return this;
  }

  light(color, intensity, pos, distance = 18) {
    const l = new THREE.PointLight(color, intensity, distance, 2);
    l.position.set(pos[0], pos[1], pos[2]);
    this.scene.add(l);
    this.lights.push(l);
    return l;
  }

  addObject(obj) {
    this.scene.add(obj);
    this.meshes.push(obj);
    return obj;
  }

  finish() {
    for (const [name, geoms] of this.buckets) {
      if (!geoms.length) continue;
      const mesh = new THREE.Mesh(mergeGeoms(geoms), this.material(name));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.meshes.push(mesh);
    }
    this.buckets.clear();
  }
}

// ---------------------------------------------------------------------------
// sky dome
// ---------------------------------------------------------------------------
function buildSky(kit, theme) {
  const geo = new THREE.SphereGeometry(220, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(theme.sky[0]) },
      mid: { value: new THREE.Color(theme.sky[1]) },
      bot: { value: new THREE.Color(theme.sky[2]) },
      sunDir: { value: new THREE.Vector3(...(theme.sunDir || [0.4, 0.6, 0.2])).normalize() },
      glow: { value: new THREE.Color(theme.skyGlow || theme.sky[2]) },
      glowAmt: { value: theme.glowAmt === undefined ? 0.35 : theme.glowAmt },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform vec3 top, mid, bot, glow; uniform vec3 sunDir; uniform float glowAmt;
      varying vec3 vP;
      void main(){
        vec3 d = normalize(vP);
        float h = d.y;
        vec3 c = mix(bot, mid, smoothstep(-0.10, 0.25, h));
        c = mix(c, top, smoothstep(0.18, 0.85, h));
        float s = max(0.0, dot(d, normalize(sunDir)));
        c += glow * pow(s, 6.0) * glowAmt;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(geo, mat);
  sky.frustumCulled = false;
  kit.scene.add(sky);
  return sky;
}

function buildStars(kit, count = 700, radius = 180) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const y = Math.random() * 0.9 + 0.08;
    const r = Math.sqrt(1 - y * y);
    pos[i * 3] = Math.cos(a) * r * radius;
    pos[i * 3 + 1] = y * radius;
    pos[i * 3 + 2] = Math.sin(a) * r * radius;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: 0xdfeaff, size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0.8 });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  kit.scene.add(p);
  return p;
}

// ---------------------------------------------------------------------------
// navigation: walkable grid, patrol nodes and cover spots derived from the
// colliders so every map gets sane AI without hand authoring.
// ---------------------------------------------------------------------------
function buildNav(colliders, bounds, step = 3.6) {
  const nodes = [];
  const cover = [];
  const r = 0.42;
  const clear = (x, z) => {
    // needs standing room and a flat-ish floor
    for (const c of colliders) {
      if (c.maxY <= 0.5) continue;
      if (x + r < c.minX || x - r > c.maxX || z + r < c.minZ || z - r > c.maxZ) continue;
      if (c.maxY < 0.6) continue;
      return -1;
    }
    let h = 0;
    for (const c of colliders) {
      if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue;
      if (c.maxY > h && c.maxY < 3.4) h = c.maxY;
    }
    // headroom: nothing solid between h+0.4 and h+1.8 overlapping this column
    for (const c of colliders) {
      if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue;
      if (c.minY > h + 0.5 && c.minY < h + 1.9) return -1;
    }
    return h;
  };

  for (let x = bounds.minX + 2; x <= bounds.maxX - 2; x += step) {
    for (let z = bounds.minZ + 2; z <= bounds.maxZ - 2; z += step) {
      const h = clear(x, z);
      if (h < 0) continue;
      nodes.push(new THREE.Vector3(x + (Math.random() - 0.5) * 0.6, h, z + (Math.random() - 0.5) * 0.6));
    }
  }

  // cover spots: just outside a collider face, low enough to crouch behind
  for (const c of colliders) {
    if (c.maxY < 0.9 || c.maxY > 3.2) continue;
    const faces = [
      { x: (c.minX + c.maxX) / 2, z: c.minZ - 1.0, nx: 0, nz: -1 },
      { x: (c.minX + c.maxX) / 2, z: c.maxZ + 1.0, nx: 0, nz: 1 },
      { x: c.minX - 1.0, z: (c.minZ + c.maxZ) / 2, nx: -1, nz: 0 },
      { x: c.maxX + 1.0, z: (c.minZ + c.maxZ) / 2, nx: 1, nz: 0 },
    ];
    for (const f of faces) {
      const h = clear(f.x, f.z);
      if (h < 0) continue;
      cover.push({ pos: new THREE.Vector3(f.x, h, f.z), nx: f.nx, nz: f.nz, height: c.maxY });
    }
  }

  return { nodes, cover };
}

// ---------------------------------------------------------------------------
export function buildWorld(scene, renderer, mapId, quality = 'mid') {
  const def = mapById(mapId) || MAPS[0];
  const theme = def.theme;
  const kit = new Kit(scene, theme);
  const bounds = { minX: -def.size / 2, maxX: def.size / 2, minZ: -def.size / 2, maxZ: def.size / 2 };

  def.build(kit, bounds);

  // sky + stars
  const sky = buildSky(kit, theme);
  if (theme.stars) buildStars(kit);

  // lights
  const hemi = new THREE.HemisphereLight(theme.hemi[0], theme.hemi[1], theme.hemi[2]);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(theme.sun.color, theme.sun.intensity);
  sun.position.set(theme.sun.pos[0], theme.sun.pos[1], theme.sun.pos[2]);
  if (quality !== 'low') {
    sun.castShadow = true;
    const size = quality === 'high' ? 2048 : 1024;
    sun.shadow.mapSize.set(size, size);
    const sc = sun.shadow.camera;
    const ext = Math.max(def.size * 0.75, 40);
    sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext;
    sc.near = 1; sc.far = 260;
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.035;
  }
  scene.add(sun);
  scene.add(sun.target);

  if (theme.fill) {
    const fill = new THREE.DirectionalLight(theme.fill.color, theme.fill.intensity);
    fill.position.set(theme.fill.pos[0], theme.fill.pos[1], theme.fill.pos[2]);
    scene.add(fill);
  }

  scene.fog = new THREE.FogExp2(theme.fog.color, theme.fog.density);

  kit.finish();

  const nav = buildNav(kit.colliders, bounds, def.navStep || 3.8);

  // spawns: prefer the map's own list, otherwise spread walkable nodes
  let spawnPoints = (def.spawns || []).map((s) => new THREE.Vector3(s[0], s[1] || 0, s[2]));
  if (!spawnPoints.length) {
    const picks = [];
    for (let i = 0; i < 10 && nav.nodes.length; i++) {
      picks.push(nav.nodes[(Math.random() * nav.nodes.length) | 0].clone());
    }
    spawnPoints = picks;
  }

  const world = {
    def,
    theme,
    colliders: kit.colliders,
    bounds,
    spawnPoints,
    patrolNodes: nav.nodes,
    coverPoints: nav.cover,
    sun,
    sky,
    meshes: kit.meshes,
    lights: kit.lights,
    playerSpawn: new THREE.Vector3(...(def.playerSpawn || [0, 0, bounds.maxZ - 6])),
    blobShadowMap: blobShadowTexture(),
    envTexture: envTexture(theme.envTop || theme.sky[0], theme.envMid || theme.sky[1], theme.envBot || theme.sky[2]),
    dispose() {
      for (const m of kit.meshes) {
        if (m.geometry) m.geometry.dispose();
        scene.remove(m);
      }
      for (const l of kit.lights) scene.remove(l);
      scene.remove(sky);
      scene.remove(sun);
      scene.remove(hemi);
      if (world._fill) scene.remove(world._fill);
      for (const mat of kit.materials.values()) mat.dispose && mat.dispose();
    },
  };
  return world;
}

// ---------------------------------------------------------------------------
// collision helpers (shared by player and bots)
// ---------------------------------------------------------------------------
export function groundHeightAt(colliders, x, z, radius, maxY) {
  let h = 0;
  const pad = radius * 0.72;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (x + pad < c.minX || x - pad > c.maxX || z + pad < c.minZ || z - pad > c.maxZ) continue;
    if (c.maxY <= maxY + 0.02 && c.maxY > h) h = c.maxY;
  }
  return h;
}

export function collideCircle(colliders, pos, radius, feetY, height, stepHeight) {
  const headY = feetY + height;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.maxY <= feetY + stepHeight) continue;
    if (c.minY >= headY) continue;
    const cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
    const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
    const dx = pos.x - cx, dz = pos.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 > radius * radius) continue;
    if (d2 < 1e-8) {
      const toL = pos.x - c.minX, toR = c.maxX - pos.x;
      const toB = pos.z - c.minZ, toT = c.maxZ - pos.z;
      const m = Math.min(toL, toR, toB, toT);
      if (m === toL) pos.x = c.minX - radius;
      else if (m === toR) pos.x = c.maxX + radius;
      else if (m === toB) pos.z = c.minZ - radius;
      else pos.z = c.maxZ + radius;
    } else {
      const d = Math.sqrt(d2);
      pos.x = cx + (dx / d) * radius;
      pos.z = cz + (dz / d) * radius;
    }
  }
}

export function rayWorld(colliders, origin, dir, maxDist) {
  let best = maxDist;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    let tmin = 0, tmax = best;
    if (Math.abs(dir.x) < 1e-8) { if (origin.x < c.minX || origin.x > c.maxX) continue; }
    else {
      let t1 = (c.minX - origin.x) / dir.x, t2 = (c.maxX - origin.x) / dir.x;
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (Math.abs(dir.y) < 1e-8) { if (origin.y < c.minY || origin.y > c.maxY) continue; }
    else {
      let t1 = (c.minY - origin.y) / dir.y, t2 = (c.maxY - origin.y) / dir.y;
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (Math.abs(dir.z) < 1e-8) { if (origin.z < c.minZ || origin.z > c.maxZ) continue; }
    else {
      let t1 = (c.minZ - origin.z) / dir.z, t2 = (c.maxZ - origin.z) / dir.z;
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (tmin < best && tmin > 0) best = tmin;
  }
  return best;
}

const _losV = new THREE.Vector3();
export function hasLineOfSight(colliders, from, to) {
  _losV.subVectors(to, from);
  const dist = _losV.length();
  if (dist < 0.001) return true;
  _losV.multiplyScalar(1 / dist);
  return rayWorld(colliders, from, _losV, dist) >= dist - 0.08;
}
