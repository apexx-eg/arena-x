import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Procedural texture library. Everything is generated once and cached, so a
// map costs a few canvases rather than any downloads.
// ---------------------------------------------------------------------------
const cache = new Map();

function canvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

function rgb(r, g, b) { return `rgb(${r | 0},${g | 0},${b | 0})`; }

// cheap value noise: random field, then a couple of blur passes
function valueNoise(size, cells) {
  const n = new Float32Array(cells * cells);
  for (let i = 0; i < n.length; i++) n[i] = Math.random();
  const out = new Float32Array(size * size);
  const step = cells / size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fx = x * step, fy = y * step;
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = fx - x0, ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const g = (i, j) => n[((j % cells) + cells) % cells * cells + ((i % cells) + cells) % cells];
      const a = g(x0, y0) * (1 - sx) + g(x0 + 1, y0) * sx;
      const b = g(x0, y0 + 1) * (1 - sx) + g(x0 + 1, y0 + 1) * sx;
      out[y * size + x] = a * (1 - sy) + b * sy;
    }
  }
  return out;
}

function fbm(size, base) {
  const a = valueNoise(size, base);
  const b = valueNoise(size, base * 2);
  const c = valueNoise(size, base * 4);
  const out = new Float32Array(size * size);
  for (let i = 0; i < out.length; i++) out[i] = a[i] * 0.55 + b[i] * 0.3 + c[i] * 0.15;
  return out;
}

function normalFromHeight(heights, size, strength = 2.0) {
  const c = canvas(size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const at = (x, y) => heights[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      let nx = -dx, ny = -dy, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l; ny /= l; nz /= l;
      const i = (y * size + x) * 4;
      img.data[i] = (nx * 0.5 + 0.5) * 255;
      img.data[i + 1] = (ny * 0.5 + 0.5) * 255;
      img.data[i + 2] = (nz * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function finish(c, repeat = 1) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function heightCanvas(size, heights, shade) {
  const c = canvas(size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < heights.length; i++) {
    const [r, g, b] = shade(heights[i], i % size, (i / size) | 0);
    img.data[i * 4] = r;
    img.data[i * 4 + 1] = g;
    img.data[i * 4 + 2] = b;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// ---------------------------------------------------------------------------
// surface recipes
// ---------------------------------------------------------------------------
const RECIPES = {
  asphalt(size = 256) {
    const h = fbm(size, 8);
    const c = heightCanvas(size, h, (v) => {
      const g = 46 + v * 34;
      return [g, g + 1, g + 3];
    });
    const ctx = c.getContext('2d');
    // gravel speckle
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * size, y = Math.random() * size;
      const l = 40 + Math.random() * 60;
      ctx.fillStyle = `rgba(${l},${l},${l + 4},${0.25 + Math.random() * 0.35})`;
      ctx.fillRect(x, y, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
    // a faded painted line
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#d8cf9a';
    ctx.fillRect(0, size * 0.46, size, size * 0.08);
    ctx.globalAlpha = 1;
    return { map: finish(c), normalMap: normalFromHeight(h, size, 1.6), roughness: 0.95, metalness: 0.05 };
  },

  concrete(size = 256) {
    const h = fbm(size, 6);
    const c = heightCanvas(size, h, (v) => {
      const g = 96 + v * 44;
      return [g, g - 2, g - 8];
    });
    const ctx = c.getContext('2d');
    ctx.strokeStyle = 'rgba(40,36,32,0.30)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      let x = Math.random() * size, y = Math.random() * size;
      ctx.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (Math.random() - 0.5) * 40; y += (Math.random() - 0.5) * 40;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(30,28,26,${Math.random() * 0.10})`;
      ctx.beginPath();
      ctx.arc(Math.random() * size, Math.random() * size, 2 + Math.random() * 8, 0, 6.3);
      ctx.fill();
    }
    return { map: finish(c), normalMap: normalFromHeight(h, size, 1.5), roughness: 0.9, metalness: 0.06 };
  },

  steel(size = 256) {
    const h = fbm(size, 10);
    const c = heightCanvas(size, h, (v) => {
      const g = 88 + v * 46;
      return [g, g + 6, g + 14];
    });
    const ctx = c.getContext('2d');
    // panel seams
    ctx.strokeStyle = 'rgba(18,22,26,0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
    ctx.strokeStyle = 'rgba(24,30,36,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(size / 2, 0); ctx.lineTo(size / 2, size); ctx.stroke();
    // rivets
    for (let x = 8; x < size; x += size / 2) {
      for (let y = 8; y < size; y += size / 8) {
        ctx.fillStyle = 'rgba(200,214,226,0.45)';
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.3); ctx.fill();
        ctx.fillStyle = 'rgba(10,14,18,0.35)';
        ctx.beginPath(); ctx.arc(x + 1, y + 1, 2.2, 0, 6.3); ctx.fill();
      }
    }
    // rust streaks
    for (let i = 0; i < 12; i++) {
      const x = Math.random() * size;
      const grad = ctx.createLinearGradient(x, 0, x, size * (0.3 + Math.random() * 0.6));
      grad.addColorStop(0, 'rgba(126,68,32,0.30)');
      grad.addColorStop(1, 'rgba(126,68,32,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 3 + Math.random() * 6, size);
    }
    return { map: finish(c), normalMap: normalFromHeight(h, size, 1.2), roughness: 0.55, metalness: 0.65 };
  },

  rust(size = 256) {
    const h = fbm(size, 7);
    const c = heightCanvas(size, h, (v) => {
      return [104 + v * 60, 58 + v * 34, 30 + v * 22];
    });
    const ctx = c.getContext('2d');
    for (let i = 0; i < 260; i++) {
      const r = 2 + Math.random() * 12;
      ctx.fillStyle = `rgba(${140 + Math.random() * 60},${60 + Math.random() * 40},${24},${Math.random() * 0.25})`;
      ctx.beginPath(); ctx.arc(Math.random() * size, Math.random() * size, r, 0, 6.3); ctx.fill();
    }
    return { map: finish(c), normalMap: normalFromHeight(h, size, 1.4), roughness: 0.95, metalness: 0.2 };
  },

  wood(size = 256) {
    const c = canvas(size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#6b4a2c';
    ctx.fillRect(0, 0, size, size);
    const plank = size / 4;
    for (let i = 0; i < 4; i++) {
      const y = i * plank;
      const tone = 78 + Math.random() * 40;
      ctx.fillStyle = rgb(tone + 34, tone - 8, tone - 44);
      ctx.fillRect(0, y + 1, size, plank - 2);
      // grain
      for (let g = 0; g < 26; g++) {
        ctx.strokeStyle = `rgba(40,24,12,${0.08 + Math.random() * 0.16})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        const gy = y + Math.random() * plank;
        ctx.moveTo(0, gy);
        for (let x = 0; x < size; x += 16) ctx.lineTo(x, gy + Math.sin(x * 0.05 + g) * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(20,12,6,0.5)';
      ctx.fillRect(0, y, size, 2);
      // nails
      ctx.fillStyle = 'rgba(210,210,210,0.35)';
      ctx.beginPath(); ctx.arc(10, y + plank / 2, 1.6, 0, 6.3); ctx.fill();
      ctx.beginPath(); ctx.arc(size - 10, y + plank / 2, 1.6, 0, 6.3); ctx.fill();
    }
    const h = fbm(size, 12);
    return { map: finish(c), normalMap: normalFromHeight(h, size, 0.8), roughness: 0.9, metalness: 0.03 };
  },

  sand(size = 256) {
    const h = fbm(size, 9);
    const c = heightCanvas(size, h, (v) => {
      const g = 176 + v * 46;
      return [g + 14, g - 6, g - 62];
    });
    const ctx = c.getContext('2d');
    for (let i = 0; i < 70; i++) {
      ctx.strokeStyle = `rgba(150,116,70,${0.05 + Math.random() * 0.08})`;
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      const y = Math.random() * size;
      ctx.moveTo(0, y);
      for (let x = 0; x < size; x += 12) ctx.lineTo(x, y + Math.sin(x * 0.03 + y) * 6);
      ctx.stroke();
    }
    return { map: finish(c), normalMap: normalFromHeight(h, size, 1.2), roughness: 0.98, metalness: 0.02 };
  },

  brick(size = 256) {
    const c = canvas(size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#b08a63';
    ctx.fillRect(0, 0, size, size);
    const bw = size / 4, bh = size / 8;
    for (let r = 0; r < 8; r++) {
      for (let i = -1; i < 5; i++) {
        const x = i * bw + (r % 2 ? bw / 2 : 0);
        const tone = 120 + Math.random() * 50;
        ctx.fillStyle = rgb(tone + 26, tone - 26, tone - 62);
        ctx.fillRect(x + 1.5, r * bh + 1.5, bw - 3, bh - 3);
      }
    }
    const h = fbm(size, 8);
    return { map: finish(c), normalMap: normalFromHeight(h, size, 1.8), roughness: 0.94, metalness: 0.03 };
  },

  ice(size = 256) {
    const h = fbm(size, 5);
    const c = heightCanvas(size, h, (v) => {
      const g = 150 + v * 70;
      return [g - 30, g + 6, g + 34];
    });
    const ctx = c.getContext('2d');
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = `rgba(255,255,255,${0.06 + Math.random() * 0.18})`;
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      let x = Math.random() * size, y = Math.random() * size;
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (Math.random() - 0.5) * 60; y += (Math.random() - 0.5) * 60;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    return { map: finish(c), normalMap: normalFromHeight(h, size, 1.1), roughness: 0.22, metalness: 0.1 };
  },

  rock(size = 256) {
    const h = fbm(size, 6);
    const c = heightCanvas(size, h, (v) => {
      const g = 82 + v * 56;
      return [g, g - 4, g - 12];
    });
    return { map: finish(c), normalMap: normalFromHeight(h, size, 2.2), roughness: 0.95, metalness: 0.04 };
  },

  tile(size = 256) {
    const c = canvas(size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c9d3da';
    ctx.fillRect(0, 0, size, size);
    const t = size / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const tone = 190 + Math.random() * 30;
        ctx.fillStyle = rgb(tone, tone + 4, tone + 8);
        ctx.fillRect(x * t + 1, y * t + 1, t - 2, t - 2);
      }
    }
    const h = fbm(size, 10);
    return { map: finish(c), normalMap: normalFromHeight(h, size, 0.6), roughness: 0.35, metalness: 0.12 };
  },

  fabric(size = 128) {
    const h = fbm(size, 14);
    const c = heightCanvas(size, h, (v) => {
      const g = 60 + v * 40;
      return [g, g + 2, g + 6];
    });
    return { map: finish(c), normalMap: normalFromHeight(h, size, 1.0), roughness: 1.0, metalness: 0.0 };
  },

  hazard(size = 128) {
    const c = canvas(size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e8b21f';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#191d21';
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(-Math.PI / 4);
    for (let i = -size; i < size; i += size / 4) ctx.fillRect(i, -size, size / 8, size * 2);
    ctx.restore();
    return { map: finish(c), normalMap: null, roughness: 0.7, metalness: 0.2 };
  },

  neon(size = 128) {
    const c = canvas(size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0b1018';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 8; i++) {
      ctx.strokeStyle = `hsla(${170 + Math.random() * 120},100%,60%,${0.5 + Math.random() * 0.5})`;
      ctx.lineWidth = 2 + Math.random() * 3;
      ctx.beginPath();
      ctx.moveTo(Math.random() * size, 0);
      ctx.lineTo(Math.random() * size, size);
      ctx.stroke();
    }
    return { map: finish(c), normalMap: null, roughness: 0.5, metalness: 0.4 };
  },
};

export function surface(kind, opts = {}) {
  const key = kind + JSON.stringify(opts);
  if (cache.has(key)) return cache.get(key);
  const rec = (RECIPES[kind] || RECIPES.concrete)(opts.size || 256);
  const mat = new THREE.MeshStandardMaterial({
    map: rec.map,
    normalMap: rec.normalMap || null,
    normalScale: new THREE.Vector2(1, 1),
    roughness: rec.roughness,
    metalness: rec.metalness,
    color: opts.color !== undefined ? opts.color : 0xffffff,
    emissive: opts.emissive !== undefined ? opts.emissive : 0x000000,
    emissiveIntensity: opts.emissiveIntensity !== undefined ? opts.emissiveIntensity : 0,
    side: opts.side || THREE.FrontSide,
    transparent: !!opts.transparent,
    opacity: opts.opacity !== undefined ? opts.opacity : 1,
  });
  cache.set(key, mat);
  return mat;
}

export function blobShadowTexture() {
  const size = 128;
  const c = canvas(size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.85)');
  g.addColorStop(0.45, 'rgba(0,0,0,0.45)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  return t;
}

export function flashTexture() {
  const size = 128;
  const c = canvas(size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,235,1)');
  g.addColorStop(0.22, 'rgba(255,210,120,0.95)');
  g.addColorStop(0.55, 'rgba(255,140,40,0.35)');
  g.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  // star shaped flash
  const spikes = 6;
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const r = i % 2 ? size * 0.28 : size * 0.5;
    const x = size / 2 + Math.cos(a) * r, y = size / 2 + Math.sin(a) * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  return t;
}

export function puffTexture() {
  const size = 64;
  const c = canvas(size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

// small equirect gradient used as the scene environment (cheap reflections)
export function envTexture(top = '#3a5a7a', mid = '#8fa8bd', bot = '#3b342c') {
  const w = 256, h = 128;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// painted banner / signage
export function bannerTexture(title, sub, accent = '#ff9a3c', bg1 = '#2a3b4d', bg2 = '#16202a') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, bg1); g.addColorStop(1, bg2);
  x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  x.strokeStyle = accent; x.globalAlpha = 0.6; x.lineWidth = 6;
  x.strokeRect(14, 14, 228, 484);
  x.globalAlpha = 1;
  x.fillStyle = accent;
  x.font = 'bold 96px Cairo, sans-serif';
  x.textAlign = 'center';
  x.fillText(title, 128, 230);
  x.fillStyle = 'rgba(230,240,248,0.8)';
  x.font = 'bold 30px Cairo, sans-serif';
  x.fillText(sub, 128, 285);
  for (let i = 0; i < 6; i++) {
    x.fillStyle = i % 2 ? accent : 'rgba(255,255,255,0.12)';
    x.globalAlpha = i % 2 ? 0.7 : 1;
    x.fillRect(60, 330 + i * 20, 136, 8);
  }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function graffitiTexture(seed = 1) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,0)';
  x.clearRect(0, 0, 256, 256);
  const hues = [8, 42, 190, 285, 330];
  for (let i = 0; i < 9; i++) {
    x.strokeStyle = `hsla(${hues[(i + seed) % hues.length]},85%,58%,0.85)`;
    x.lineWidth = 6 + Math.random() * 10;
    x.beginPath();
    let px = Math.random() * 256, py = Math.random() * 256;
    x.moveTo(px, py);
    for (let s = 0; s < 4; s++) {
      px += (Math.random() - 0.5) * 150; py += (Math.random() - 0.5) * 150;
      x.quadraticCurveTo(px + 30, py - 30, px, py);
    }
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
