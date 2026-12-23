import * as THREE from 'three';

// ---------- tiny deterministic noise ----------
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function valueNoise(seed, grid) {
  const r = rng(seed);
  const g = new Float32Array(grid * grid);
  for (let i = 0; i < g.length; i++) g[i] = r();
  return (x, y) => {
    const gx = x * grid, gy = y * grid;
    const x0 = Math.floor(gx), y0 = Math.floor(gy);
    const fx = gx - x0, fy = gy - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const at = (i, j) => g[((j % grid + grid) % grid) * grid + ((i % grid + grid) % grid)];
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
  };
}
function fbm(seed, octaves = 4, grid = 8) {
  const layers = [];
  for (let i = 0; i < octaves; i++) layers.push(valueNoise(seed + i * 977, grid * Math.pow(2, i)));
  return (x, y) => {
    let v = 0, amp = 1, tot = 0;
    for (let i = 0; i < layers.length; i++) {
      v += layers[i](x, y) * amp; tot += amp; amp *= 0.5;
    }
    return v / tot;
  };
}

function cv(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return { c, x: c.getContext('2d') };
}

function toTex(canvas, repeat = 1) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Normal map from a height function (0..1)
function makeNormalMap(size, heightFn, strength = 2.2) {
  const { c, x } = cv(size);
  const img = x.createImageData(size, size);
  const h = new Float32Array(size * size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) h[j * size + i] = heightFn(i / size, j / size);
  const at = (i, j) => h[((j + size) % size) * size + ((i + size) % size)];
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const dx = (at(i + 1, j) - at(i - 1, j)) * strength;
      const dy = (at(i, j + 1) - at(i, j - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const p = (j * size + i) * 4;
      img.data[p] = Math.round((-dx / len * 0.5 + 0.5) * 255);
      img.data[p + 1] = Math.round((-dy / len * 0.5 + 0.5) * 255);
      img.data[p + 2] = Math.round((1 / len * 0.5 + 0.5) * 255);
      img.data[p + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// ---------- concrete floor: worn slabs, seams, painted markings ----------
export function floorTextures() {
  const S = 512;
  const { c, x } = cv(S);
  const n1 = fbm(11, 4, 6);
  const n2 = fbm(91, 3, 24);
  const img = x.createImageData(S, S);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const u = i / S, v = j / S;
      const grain = n2(u, v) * 0.5 + n1(u, v) * 0.5;
      // large soft stains
      const stain = Math.max(0, n1(u * 0.5, v * 0.5) - 0.52) * 1.5;
      let base = 96 + grain * 44 - stain * 24;
      const p = (j * S + i) * 4;
      img.data[p] = base * 1.02;
      img.data[p + 1] = base * 1.00;
      img.data[p + 2] = base * 0.94;
      img.data[p + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);

  // slab seams
  x.strokeStyle = 'rgba(12,15,19,.85)';
  x.lineWidth = 3;
  for (let k = 0; k <= 4; k++) {
    const p = (k / 4) * S;
    x.beginPath(); x.moveTo(p, 0); x.lineTo(p, S); x.stroke();
    x.beginPath(); x.moveTo(0, p); x.lineTo(S, p); x.stroke();
  }
  // scuffs and chips
  const r = rng(7);
  for (let k = 0; k < 220; k++) {
    const px = r() * S, py = r() * S, w = 2 + r() * 22, h = 1 + r() * 2.4;
    x.fillStyle = `rgba(${20 + r() * 40},${24 + r() * 40},${30 + r() * 40},${0.10 + r() * 0.22})`;
    x.beginPath(); x.ellipse(px, py, w, h, r() * 3.14, 0, 6.3); x.fill();
  }
  // faded hazard marking along one band
  x.save();
  x.globalAlpha = 0.30;
  x.strokeStyle = '#d9a03a';
  x.lineWidth = 9;
  x.beginPath(); x.moveTo(0, S * 0.5); x.lineTo(S, S * 0.5); x.stroke();
  x.restore();

  const map = toTex(c, 16);
  map.anisotropy = 8;
  const normalMap = makeNormalMap(256, (u, v) => {
    const g = n2(u * 2, v * 2) * 0.6 + n1(u, v) * 0.4;
    return g * 0.55 + Math.abs(Math.sin(u * Math.PI * 8)) * 0.02;
  }, 1.5);
  normalMap.repeat.set(16, 16);
  return { map, normalMap };
}

// ---------- metal wall panels ----------
export function wallTextures() {
  const S = 512;
  const { c, x } = cv(S);
  const n = fbm(303, 4, 10);
  const img = x.createImageData(S, S);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const g = n(i / S, j / S);
      const base = 96 + g * 30;
      const p = (j * S + i) * 4;
      img.data[p] = base * 0.97;
      img.data[p + 1] = base * 1.00;
      img.data[p + 2] = base * 1.04;
      img.data[p + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);

  // panel grid 2x4
  const cols = 1, rows = 2;
  x.lineWidth = 4; x.strokeStyle = 'rgba(24,30,38,.75)';
  for (let i = 0; i <= cols; i++) { const p = (i / cols) * S; x.beginPath(); x.moveTo(p, 0); x.lineTo(p, S); x.stroke(); }
  for (let j = 0; j <= rows; j++) { const p = (j / rows) * S; x.beginPath(); x.moveTo(0, p); x.lineTo(S, p); x.stroke(); }
  // highlight edge on top of each seam
  x.strokeStyle = 'rgba(210,225,240,.18)'; x.lineWidth = 3;
  for (let i = 0; i <= cols; i++) { const p = (i / cols) * S + 3; x.beginPath(); x.moveTo(p, 0); x.lineTo(p, S); x.stroke(); }

  x.fillStyle = 'rgba(46,58,70,.55)';
  x.fillRect(0, S * 0.86, S, S * 0.14);
  x.fillStyle = 'rgba(255,154,60,.20)';
  x.fillRect(0, S * 0.855, S, 3);
  // rivets
  const r = rng(55);
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      for (const [ox, oy] of [[0.04, 0.08], [0.96, 0.08], [0.04, 0.42], [0.96, 0.42], [0.04, 0.92], [0.96, 0.92]]) {
        const px = ((i + ox) / cols) * S, py = ((j + oy) / rows) * S;
        x.fillStyle = 'rgba(170,190,205,.20)';
        x.beginPath(); x.arc(px, py, 3, 0, 6.3); x.fill();
        x.fillStyle = 'rgba(0,0,0,.35)';
        x.beginPath(); x.arc(px + 1, py + 1.4, 2.4, 0, 6.3); x.fill();
      }
      // rust streaks
      if (r() > 0.55) {
        const px = ((i + 0.2 + r() * 0.6) / cols) * S, py = ((j + 0.1) / rows) * S;
        const h = 30 + r() * 90;
        const grd = x.createLinearGradient(px, py, px, py + h);
        grd.addColorStop(0, 'rgba(120,70,35,.30)'); grd.addColorStop(1, 'rgba(120,70,35,0)');
        x.fillStyle = grd; x.fillRect(px - 3, py, 6 + r() * 4, h);
      }
    }
  }
  const map = toTex(c, 4);
  const normalMap = makeNormalMap(256, (u, v) => n(u * 1.5, v * 1.5) * 0.7, 1.1);
  normalMap.repeat.set(4, 4);
  return { map, normalMap };
}

// ---------- crates ----------
export function crateTextures() {
  const S = 256;
  const { c, x } = cv(S);
  const n = fbm(701, 3, 8);
  // base painted metal
  const img = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const g = n(i / S, j / S);
    const base = 84 + g * 34;
    const p = (j * S + i) * 4;
    img.data[p] = base * 1.12; img.data[p + 1] = base * 1.02; img.data[p + 2] = base * 0.86; img.data[p + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  // corner braces
  x.fillStyle = 'rgba(28,33,40,.92)';
  const b = S * 0.14;
  x.fillRect(0, 0, S, b * 0.55); x.fillRect(0, S - b * 0.55, S, b * 0.55);
  x.fillRect(0, 0, b * 0.55, S); x.fillRect(S - b * 0.55, 0, b * 0.55, S);
  // inner frame
  x.strokeStyle = 'rgba(30,36,44,.85)'; x.lineWidth = 7;
  x.strokeRect(S * 0.14, S * 0.14, S * 0.72, S * 0.72);
  // stencil marks
  x.save();
  x.globalAlpha = 0.55;
  x.fillStyle = '#f0c060';
  x.font = 'bold 40px Cairo, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('AX', S / 2, S * 0.44);
  x.font = 'bold 15px Cairo, sans-serif';
  x.fillText('CARGO 07', S / 2, S * 0.58);
  x.restore();
  // wear
  const r = rng(19);
  for (let k = 0; k < 90; k++) {
    x.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.15})`;
    x.beginPath(); x.ellipse(r() * S, r() * S, 1 + r() * 9, 1 + r() * 2, r() * 3, 0, 6.3); x.fill();
  }
  const map = toTex(c, 1);
  const normalMap = makeNormalMap(128, (u, v) => {
    const edge = Math.min(u, v, 1 - u, 1 - v);
    return 0.4 + n(u, v) * 0.4 + (edge < 0.14 ? 0.2 : 0);
  }, 2.0);
  return { map, normalMap };
}

// ---------- hazard stripes for ramps / edges ----------
export function hazardTexture() {
  const S = 128;
  const { c, x } = cv(S);
  x.fillStyle = '#a8802f'; x.fillRect(0, 0, S, S);
  x.strokeStyle = 'rgba(24,26,30,.82)'; x.lineWidth = S / 5;
  for (let i = -S; i < S * 2; i += S / 2.5) {
    x.beginPath(); x.moveTo(i, -4); x.lineTo(i + S, S + 4); x.stroke();
  }
  const r = rng(3);
  for (let k = 0; k < 70; k++) {
    x.fillStyle = `rgba(40,30,15,${0.06 + r() * 0.16})`;
    x.beginPath(); x.ellipse(r() * S, r() * S, 1 + r() * 7, 1 + r() * 2, 0, 0, 6.3); x.fill();
  }
  return toTex(c, 1);
}

// ---------- soft round shadow blob ----------
export function blobShadowTexture() {
  const S = 128;
  const { c, x } = cv(S);
  const g = x.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(0,0,0,.62)');
  g.addColorStop(0.55, 'rgba(0,0,0,.30)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  return t;
}

// ---------- muzzle flash sprite ----------
export function flashTexture() {
  const S = 128;
  const { c, x } = cv(S);
  const g = x.createRadialGradient(S / 2, S / 2, 1, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,235,1)');
  g.addColorStop(0.25, 'rgba(255,205,110,.95)');
  g.addColorStop(0.6, 'rgba(255,140,40,.35)');
  g.addColorStop(1, 'rgba(255,120,20,0)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  // spikes
  x.strokeStyle = 'rgba(255,235,180,.8)'; x.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    x.beginPath();
    x.moveTo(S / 2, S / 2);
    x.lineTo(S / 2 + Math.cos(a) * S * 0.46, S / 2 + Math.sin(a) * S * 0.46);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  return t;
}

// ---------- smoke puff ----------
export function puffTexture() {
  const S = 64;
  const { c, x } = cv(S);
  const n = fbm(1201, 3, 6);
  const img = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = i / S - 0.5, dy = j / S - 0.5;
    const d = Math.hypot(dx, dy) * 2;
    const a = Math.max(0, 1 - d) * (0.5 + n(i / S, j / S) * 0.5);
    const p = (j * S + i) * 4;
    img.data[p] = img.data[p + 1] = img.data[p + 2] = 235;
    img.data[p + 3] = Math.round(a * 200);
  }
  x.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}


// equirectangular dusk sky used as the PBR environment (metals need it)
export function envTexture() {
  const W = 256, H = 128;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a3550');
  g.addColorStop(0.42, '#4f7ba3');
  g.addColorStop(0.52, '#c39a6d');
  g.addColorStop(0.62, '#6b5a46');
  g.addColorStop(1, '#2b2620');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // sun blob
  const rg = x.createRadialGradient(W * 0.28, H * 0.45, 2, W * 0.28, H * 0.45, 34);
  rg.addColorStop(0, 'rgba(255,240,210,1)');
  rg.addColorStop(1, 'rgba(255,220,170,0)');
  x.fillStyle = rg; x.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
