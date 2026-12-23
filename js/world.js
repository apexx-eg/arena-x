import * as THREE from 'three';
import { CFG } from './config.js?v=3';
import { floorTextures, wallTextures, crateTextures, hazardTexture } from './textures.js?v=3';

export const ARENA = 64;
const HALF = ARENA / 2;

// ------------------------------------------------------------------
// static box merging: one draw call per material, constant texel density
// ------------------------------------------------------------------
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

// banner texture with the arena mark
function bannerTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#2a3b4d'); g.addColorStop(1, '#16202a');
  x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  x.strokeStyle = 'rgba(255,154,60,.55)'; x.lineWidth = 6;
  x.strokeRect(14, 14, 228, 484);
  x.fillStyle = '#ffb066';
  x.font = 'bold 104px Cairo, sans-serif';
  x.textAlign = 'center';
  x.fillText('AX', 128, 210);
  x.fillStyle = 'rgba(220,235,245,.85)';
  x.font = 'bold 34px Cairo, sans-serif';
  x.fillText('ARENA', 128, 275);
  x.font = 'bold 26px Cairo, sans-serif';
  x.fillStyle = 'rgba(220,235,245,.45)';
  x.fillText('SECTOR 7', 128, 320);
  for (let i = 0; i < 6; i++) {
    x.fillStyle = i % 2 ? 'rgba(255,154,60,.7)' : 'rgba(255,154,60,.25)';
    x.fillRect(60, 360 + i * 20, 136, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ------------------------------------------------------------------
export function buildWorld(scene, renderer) {
  const colliders = [];
  const wallBoxes = [], metalBoxes = [], hazardBoxes = [], crateBoxes = [], glowBoxes = [];

  const add = (arr, x, y, z, w, h, d, solid = true, tile = 4) => {
    arr.push(boxGeom(w, h, d, [x, y + h / 2, z], tile));
    if (solid) {
      colliders.push({
        minX: x - w / 2, maxX: x + w / 2,
        minY: y, maxY: y + h,
        minZ: z - d / 2, maxZ: z + d / 2,
      });
    }
  };

  // ---------------- floor ----------------
  const floorTx = floorTextures();
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTx.map, normalMap: floorTx.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.9, metalness: 0.06, color: 0xcfc8bb,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ARENA + 60, ARENA + 60), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // ---------------- perimeter walls ----------------
  const wallTx = wallTextures();
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTx.map, normalMap: wallTx.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.72, metalness: 0.32, color: 0xbfccd8,
  });
  const H = 9, T = 1.6;
  add(wallBoxes, 0, 0, -HALF - T / 2, ARENA + T * 2, H, T, true, 8);
  add(wallBoxes, 0, 0, HALF + T / 2, ARENA + T * 2, H, T, true, 8);
  add(wallBoxes, -HALF - T / 2, 0, 0, T, H, ARENA + T * 2, true, 8);
  add(wallBoxes, HALF + T / 2, 0, 0, T, H, ARENA + T * 2, true, 8);

  // base skirt + buttresses give the walls scale
  const skirt = 1.1;
  for (const sgn of [-1, 1]) {
    add(metalBoxes, 0, 0, sgn * (HALF - 0.12), ARENA, skirt, 0.35, false);
    add(metalBoxes, sgn * (HALF - 0.12), 0, 0, 0.35, skirt, ARENA, false);
  }
  for (let i = -2; i <= 2; i++) {
    const p = i * 12.8;
    add(metalBoxes, p, 0, -HALF + 0.55, 1.1, 6.6, 0.9, false);
    add(metalBoxes, p, 0, HALF - 0.55, 1.1, 6.6, 0.9, false);
    add(metalBoxes, -HALF + 0.55, 0, p, 0.9, 6.6, 1.1, false);
    add(metalBoxes, HALF - 0.55, 0, p, 0.9, 6.6, 1.1, false);
  }
  // wall light housings (emissive face), every 12.8m
  for (let i = -2; i <= 2; i++) {
    const p = i * 12.8 + 6.4;
    add(metalBoxes, p, 4.7, -HALF + 0.35, 2.2, 0.42, 0.5, false);
    add(glowBoxes, p, 4.78, -HALF + 0.62, 1.9, 0.26, 0.06, false, 1);
    add(metalBoxes, p, 4.7, HALF - 0.35, 2.2, 0.42, 0.5, false);
    add(glowBoxes, p, 4.78, HALF - 0.62, 1.9, 0.26, 0.06, false, 1);
    add(metalBoxes, -HALF + 0.35, 4.7, p, 0.5, 0.42, 2.2, false);
    add(glowBoxes, -HALF + 0.62, 4.78, p, 0.06, 0.26, 1.9, false, 1);
    add(metalBoxes, HALF - 0.35, 4.7, p, 0.5, 0.42, 2.2, false);
    add(glowBoxes, HALF - 0.62, 4.78, p, 0.06, 0.26, 1.9, false, 1);
  }

  // ---------------- central platform ----------------
  const P = 16, PH = 2.6;
  add(wallBoxes, 0, 0, 0, P, PH, P);
  add(metalBoxes, 0, PH, -P / 2 + 0.22, P, 0.2, 0.44, false);
  add(metalBoxes, 0, PH, P / 2 - 0.22, P, 0.2, 0.44, false);
  add(metalBoxes, -P / 2 + 0.22, PH, 0, 0.44, 0.2, P, false);
  add(metalBoxes, P / 2 - 0.22, PH, 0, 0.44, 0.2, P, false);
  // hazard band around the platform base
  add(hazardBoxes, 0, 0, P / 2 + 0.02, P, 0.32, 0.06, false, 1.6);
  add(hazardBoxes, 0, 0, -P / 2 - 0.02, P, 0.32, 0.06, false, 1.6);
  add(hazardBoxes, P / 2 + 0.02, 0, 0, 0.06, 0.32, P, false, 1.6);
  add(hazardBoxes, -P / 2 - 0.02, 0, 0, 0.06, 0.32, P, false, 1.6);

  const stepH = 0.4, stepD = 1.0;
  function stairs(cx, cz, dirX, dirZ, width, fromH, hazard = true) {
    const steps = Math.round(fromH / stepH);
    for (let i = 0; i < steps; i++) {
      const h = fromH - i * stepH;
      const off = (P / 2) + stepD * (i + 0.5);
      const x = cx + dirX * off;
      const z = cz + dirZ * off;
      const w = dirX ? stepD : width;
      const d = dirZ ? stepD : width;
      add(wallBoxes, x, 0, z, w, h, d, true, 2.4);
      if (hazard && i < 2) {
        add(hazardBoxes, x + dirX * (stepD / 2 - 0.08), h - 0.05, z + dirZ * (stepD / 2 - 0.08),
          dirX ? 0.18 : width, 0.08, dirZ ? 0.18 : width, false, 1.2);
      }
    }
  }
  stairs(0, 0, 0, 1, 7, PH);
  stairs(0, 0, 0, -1, 7, PH);
  stairs(0, 0, -1, 0, 5.5, PH);

  // ---------------- west deck ----------------
  const deckX = -23, deckZ = -4, deckW = 11, deckD = 22, deckH = 3.1;
  add(wallBoxes, deckX, 0, deckZ, deckW, deckH, deckD, true, 5);
  add(metalBoxes, deckX, deckH, deckZ - deckD / 2 + 0.2, deckW, 0.18, 0.4, false);
  add(metalBoxes, deckX, deckH, deckZ + deckD / 2 - 0.2, deckW, 0.18, 0.4, false);
  add(metalBoxes, deckX + deckW / 2 - 0.2, deckH, deckZ, 0.4, 0.18, deckD, false);
  // railing posts along the deck edge
  for (let i = -5; i <= 5; i++) {
    add(metalBoxes, deckX + deckW / 2 - 0.25, deckH, deckZ + i * 2, 0.12, 1.0, 0.12, false);
  }
  add(metalBoxes, deckX + deckW / 2 - 0.25, deckH + 0.95, deckZ, 0.14, 0.12, deckD - 1.5, false);
  // stairs up the south end of the deck
  for (let i = 0; i < 8; i++) {
    const h = deckH - i * 0.39;
    add(wallBoxes, deckX + 2.2, 0, deckZ + deckD / 2 + 0.95 * (i + 0.5), 6.4, h, 0.95, true, 2.4);
  }
  // bridge from the platform to the deck
  add(wallBoxes, -11.5, 0, 0, 7, PH + 0.5, 4.4, true, 4);
  add(metalBoxes, -11.5, PH + 0.5, -2.1, 7, 0.95, 0.16, false);
  add(metalBoxes, -11.5, PH + 0.5, 2.1, 7, 0.95, 0.16, false);

  // ---------------- east block ----------------
  add(wallBoxes, 19, 0, 6, 12, 1.6, 12, true, 5);
  add(hazardBoxes, 19, 1.6, 12.05, 12, 0.1, 0.1, false, 1.4);
  add(metalBoxes, 19, 1.6, 11.8, 12, 0.9, 0.14, false);
  for (let i = 0; i < 4; i++) {
    add(wallBoxes, 12.4, 0, 12.6 + 0.95 * (i + 0.5), 5.5, 1.6 - i * 0.4, 0.95, true, 2.4);
  }

  // ---------------- mid cover walls ----------------
  add(wallBoxes, -8, 0, 18, 9, 1.25, 1.1, true, 3);
  add(wallBoxes, 9, 0, -18, 9, 1.25, 1.1, true, 3);
  add(wallBoxes, 20, 0, -14, 1.1, 1.25, 10, true, 3);
  add(wallBoxes, -20, 0, 16, 1.1, 1.25, 9, true, 3);
  add(wallBoxes, -11, 0, 21, 8, 1.1, 1.0, true, 3);
  add(wallBoxes, -2, 0, -22, 10, 1.1, 1.0, true, 3);

  // ---------------- southern approach cover ----------------
  add(wallBoxes, -6.5, 0, 24.5, 5.2, 1.15, 0.9, true, 3);
  add(wallBoxes, 7.5, 0, 20.5, 4.4, 1.15, 0.9, true, 3);
  add(wallBoxes, 15.5, 0, 25.5, 0.9, 1.15, 5.0, true, 3);
  add(wallBoxes, -14, 0, 14.5, 0.9, 1.15, 6.0, true, 3);
  add(wallBoxes, 4, 0, 10.5, 0.9, 1.15, 5.5, true, 3);
  add(wallBoxes, -19, 0, 6, 6.0, 1.15, 0.9, true, 3);

  // painted floor markings
  add(hazardBoxes, 0, 0.01, 18, 5.0, 0.02, 1.1, false, 1.6);
  add(hazardBoxes, -11, 0.01, 11, 4.0, 0.02, 1.0, false, 1.6);
  add(hazardBoxes, 12, 0.01, 2, 1.0, 0.02, 4.0, false, 1.6);
  add(hazardBoxes, -18, 0.01, -8, 1.0, 0.02, 4.5, false, 1.6);

  // ---------------- pillars ----------------
  const pillarPos = [[-14, 12], [14, -12], [-15, -14], [16, 16], [26, -24], [-26, 24]];
  for (const [px, pz] of pillarPos) {
    add(wallBoxes, px, 0, pz, 1.6, 7, 1.6, true, 3);
    add(metalBoxes, px, 0, pz, 2.0, 0.55, 2.0, false);
    add(metalBoxes, px, 6.4, pz, 2.0, 0.5, 2.0, false);
  }

  // ---------------- crates & barrels ----------------
  const crateTx = crateTextures();
  const crateMat = new THREE.MeshStandardMaterial({
    map: crateTx.map, normalMap: crateTx.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.7, metalness: 0.22, color: 0xcbb894,
  });
  const crateSpots = [
    [-7, 7], [-5.6, 8.4], [7, -7], [8.4, -5.8],
    [-18, 20], [-16.6, 21.2], [21, 22], [22.4, 23.2],
    [10, 16], [-10, -16], [26, -6], [27.4, -7.2],
    [-26, 28], [6, 28], [-28, -26], [16, -26],
    [-3, 30], [30, 2], [24, -20], [-24, -20],
  ];
  for (const [cx, cz] of crateSpots) {
    const s = 1.8;
    add(crateBoxes, cx, 0, cz, s, s, s, true, s);
    if (Math.random() > 0.55) add(crateBoxes, cx + 0.12, s, cz - 0.08, s * 0.9, s * 0.9, s * 0.9, true, s);
  }

  // ---------------- barrels (rust accents) ----------------
  const barrelGeoms = [];
  const barrelSpots = [
    [-6.2, 8.6], [-6.6, 9.9], [8.6, -6.4], [9.4, -7.2], [-17, 21.5], [-16.2, 22.8],
    [22.5, 23.6], [23.4, 22.4], [-25.5, 27], [6.8, 27.5], [26.5, -7.5], [-27, -25],
    [15.5, -25.5], [29, 3.5], [-4.5, 29.5], [11.5, 15.4],
  ];
  for (const [bx, bz] of barrelSpots) {
    const g = new THREE.CylinderGeometry(0.36, 0.36, 1.05, 10, 1).toNonIndexed();
    g.translate(bx, 0.525, bz);
    barrelGeoms.push(g);
    colliders.push({ minX: bx - 0.34, maxX: bx + 0.34, minY: 0, maxY: 1.05, minZ: bz - 0.34, maxZ: bz + 0.34 });
  }

  // ---------------- cargo containers (landmarks) ----------------
  add(metalBoxes, -15, 0, 22.5, 6.4, 2.7, 2.6, true, 4);
  add(hazardBoxes, -15, 2.7, 22.5, 6.4, 0.12, 0.12, false, 1.4);
  add(metalBoxes, 21, 0, -20, 2.6, 2.7, 6.4, true, 4);
  add(hazardBoxes, 21, 2.7, -20, 0.12, 0.12, 6.4, false, 1.4);

  // ---------------- build merged meshes ----------------
  const meshes = [];
  const mk = (geoms, mat) => {
    if (!geoms.length) return null;
    const m = new THREE.Mesh(mergeGeoms(geoms), mat);
    m.castShadow = true; m.receiveShadow = true;
    scene.add(m); meshes.push(m);
    return m;
  };
  mk(wallBoxes, wallMat);
  mk(metalBoxes, new THREE.MeshStandardMaterial({ color: 0x5d6d79, roughness: 0.42, metalness: 0.78 }));
  mk(crateBoxes, crateMat);
  mk(hazardBoxes, new THREE.MeshStandardMaterial({ map: hazardTexture(), roughness: 0.68, metalness: 0.2, color: 0xffffff }));
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x9a5a34, roughness: 0.72, metalness: 0.45 });
  const barrelMesh = new THREE.Mesh(mergeGeoms(barrelGeoms), barrelMat);
  barrelMesh.castShadow = true; barrelMesh.receiveShadow = true;
  scene.add(barrelMesh); meshes.push(barrelMesh);

  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false });
  const lamps = mk(glowBoxes, lampMat);

  // cyan rim on the central platform (identity accent)
  const rimMat = new THREE.MeshBasicMaterial({ color: 0x3fe0cf, toneMapped: false });
  const rimGeoms = [
    boxGeom(P + 0.2, 0.05, 0.12, [0, PH + 0.03, -P / 2 - 0.12], 1),
    boxGeom(P + 0.2, 0.05, 0.12, [0, PH + 0.03, P / 2 + 0.12], 1),
  ];
  const rim = new THREE.Mesh(mergeGeoms(rimGeoms), rimMat);
  scene.add(rim);

  // banners on the walls
  const bTex = bannerTexture();
  const bMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.85, metalness: 0.1, side: THREE.DoubleSide });
  const bGeo = new THREE.PlaneGeometry(3.2, 6.4);
  const bannerPos = [
    [-12, -HALF + 0.75, 0], [12, -HALF + 0.75, 0],
    [-12, HALF - 0.75, Math.PI], [12, HALF - 0.75, Math.PI],
    [-HALF + 0.75, 0, Math.PI / 2], [HALF - 0.75, 0, -Math.PI / 2],
  ];
  for (const [x, z, ry] of bannerPos) {
    const b = new THREE.Mesh(bGeo, bMat);
    b.position.set(x, 4.2, z);
    b.rotation.y = ry;
    scene.add(b);
  }

  // ---------------- sky ----------------
  const skyGeo = new THREE.SphereGeometry(150, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x0e2138) },
      mid: { value: new THREE.Color(0x3f6c93) },
      bot: { value: new THREE.Color(0xb08b62) },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 top, mid, bot; varying vec3 vP;
      void main(){
        float h = normalize(vP).y;
        vec3 c = mix(bot, mid, smoothstep(-0.12, 0.22, h));
        c = mix(c, top, smoothstep(0.14, 0.8, h));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  // ---------------- lights ----------------
  const hemi = new THREE.HemisphereLight(0xbcd6ee, 0x5b4c3d, 1.05);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffeccd, 4.9);
  sun.position.set(32, 36, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(CFG.render.shadowMapSize, CFG.render.shadowMapSize);
  const sc = sun.shadow.camera;
  sc.left = -44; sc.right = 44; sc.top = 44; sc.bottom = -44; sc.near = 1; sc.far = 160;
  sun.shadow.bias = -0.0007;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);

  const fill = new THREE.DirectionalLight(0x8cbcff, 0.7);
  fill.position.set(-26, 22, -30);
  scene.add(fill);

  scene.fog = new THREE.FogExp2(0x3d4f60, 0.0075);

  // ---------------- gameplay points ----------------
  const spawnPoints = [
    new THREE.Vector3(0, 0, 26), new THREE.Vector3(-24, 0, 26),
    new THREE.Vector3(24, 0, 24), new THREE.Vector3(-26, 0, -24),
    new THREE.Vector3(24, 0, -24), new THREE.Vector3(0, 0, -26),
    new THREE.Vector3(-22, deckH, -4), new THREE.Vector3(18, 1.6, 6),
  ];
  const patrolNodes = [
    new THREE.Vector3(-18, 0, 16), new THREE.Vector3(-4, 0, 12), new THREE.Vector3(10, 0, 16),
    new THREE.Vector3(22, 0, 4), new THREE.Vector3(16, 0, -14), new THREE.Vector3(2, 0, -16),
    new THREE.Vector3(-12, 0, -14), new THREE.Vector3(-24, 0, -2), new THREE.Vector3(-11, 0, 2),
    new THREE.Vector3(6, 0, -2), new THREE.Vector3(-20, 0, 24), new THREE.Vector3(26, 0, 26),
    new THREE.Vector3(0, PH, 0), new THREE.Vector3(-5, PH, 4), new THREE.Vector3(5, PH, -4),
    new THREE.Vector3(-22, deckH, -6), new THREE.Vector3(18, 1.6, 4),
  ];
  const coverPoints = [
    new THREE.Vector3(-7, 0, 7), new THREE.Vector3(7, 0, -7), new THREE.Vector3(-18, 0, 20),
    new THREE.Vector3(21, 0, 22), new THREE.Vector3(10, 0, 16), new THREE.Vector3(-10, 0, -16),
    new THREE.Vector3(26, 0, -6), new THREE.Vector3(-26, 0, 28), new THREE.Vector3(6, 0, 28),
    new THREE.Vector3(-28, 0, -26), new THREE.Vector3(16, 0, -26), new THREE.Vector3(-3, 0, 30),
    new THREE.Vector3(-22, deckH, -10), new THREE.Vector3(18, 1.6, 8),
  ];

  return {
    colliders, spawnPoints, patrolNodes, coverPoints, sun, sky, meshes,
    playerSpawn: new THREE.Vector3(0, 0, 27),
  };
}

// ------------------------------------------------------------------
// collision helpers
// ------------------------------------------------------------------
const _v = new THREE.Vector3();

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

export function hasLineOfSight(colliders, from, to) {
  _v.subVectors(to, from);
  const dist = _v.length();
  if (dist < 0.001) return true;
  _v.multiplyScalar(1 / dist);
  return rayWorld(colliders, from, _v, dist) >= dist - 0.05;
}
