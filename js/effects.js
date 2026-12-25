import * as THREE from 'three';
import { flashTexture, puffTexture } from './textures.js';

export class Effects {
  constructor(scene) {
    this.scene = scene;
    const flashTex = flashTexture();
    const puffTex = puffTexture();

    // ---------- tracers ----------
    this.tracers = [];
    const tGeo = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 26; i++) {
      const m = new THREE.Mesh(tGeo, new THREE.MeshBasicMaterial({
        color: 0xffd090, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
        depthWrite: false, toneMapped: false,
      }));
      m.visible = false;
      m.frustumCulled = false;
      scene.add(m);
      this.tracers.push({ mesh: m, life: 0, max: 0.07 });
    }

    // ---------- muzzle flashes ----------
    this.flashes = [];
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: flashTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
        depthWrite: false, toneMapped: false,
      }));
      s.visible = false;
      scene.add(s);
      this.flashes.push({ sprite: s, life: 0 });
    }

    // ---------- impact puffs ----------
    this.puffs = [];
    for (let i = 0; i < 18; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: puffTex, transparent: true, opacity: 0, depthWrite: false,
      }));
      s.visible = false;
      scene.add(s);
      this.puffs.push({ sprite: s, life: 0, max: 0.5, vel: new THREE.Vector3() });
    }

    // ---------- spawn markers: a ring on the floor, never a pillar ----------
    this.beams = [];
    const beamGeo = new THREE.RingGeometry(0.55, 0.95, 24);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({
        color: 0xff9a3c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
        depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      }));
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      scene.add(m);
      this.beams.push({ mesh: m, life: 0 });
    }

    // shared muzzle light for the player
    this.light = new THREE.PointLight(0xffb060, 0, 14, 2);
    scene.add(this.light);
    this.lightLife = 0;
  }

  tracer(from, to, color = 0xffd090) {
    const t = this.tracers.find(x => x.life <= 0) || this.tracers[0];
    const len = from.distanceTo(to);
    if (len < 0.01) return;
    const m = t.mesh;
    m.material.color.setHex(color);
    m.position.copy(from).add(to).multiplyScalar(0.5);
    m.lookAt(to);
    m.scale.set(0.035, 0.035, len);
    m.visible = true;
    m.material.opacity = 0.85;
    t.life = t.max;
  }

  muzzle(pos, scale = 1, color = 0xffb060, withLight = false) {
    const f = this.flashes.find(x => x.life <= 0) || this.flashes[0];
    f.sprite.position.copy(pos);
    f.sprite.material.color.setHex(color);
    f.sprite.material.opacity = 1;
    f.sprite.scale.setScalar(scale);
    f.sprite.visible = true;
    f.sprite.material.rotation = Math.random() * 6.28;
    f.life = 0.055;
    if (withLight) {
      this.light.position.copy(pos);
      this.light.intensity = 26;
      this.lightLife = 0.055;
    }
  }

  impact(pos, color = 0xffcc88, scale = 0.6) {
    const p = this.puffs.find(x => x.life <= 0) || this.puffs[0];
    p.sprite.position.copy(pos);
    p.sprite.material.color.setHex(color);
    p.sprite.material.opacity = 0.9;
    p.sprite.scale.setScalar(scale);
    p.sprite.visible = true;
    p.vel.set((Math.random() - 0.5) * 1.2, Math.random() * 1.4 + 0.3, (Math.random() - 0.5) * 1.2);
    p.life = 0.45;
  }

  spawnBeam(pos) {
    const b = this.beams.find(x => x.life <= 0) || this.beams[0];
    b.mesh.position.set(pos.x, pos.y + 0.06, pos.z);
    b.mesh.scale.setScalar(1);
    b.mesh.visible = true;
    b.mesh.material.opacity = 0.8;
    b.life = 0.5;
  }

  update(dt) {
    for (const t of this.tracers) {
      if (t.life > 0) {
        t.life -= dt;
        t.mesh.material.opacity = Math.max(0, t.life / t.max) * 0.85;
        if (t.life <= 0) t.mesh.visible = false;
      }
    }
    for (const f of this.flashes) {
      if (f.life > 0) {
        f.life -= dt;
        f.sprite.material.opacity = Math.max(0, f.life / 0.055);
        if (f.life <= 0) f.sprite.visible = false;
      }
    }
    for (const p of this.puffs) {
      if (p.life > 0) {
        p.life -= dt;
        const k = Math.max(0, p.life / p.max);
        p.sprite.material.opacity = k * 0.85;
        p.sprite.position.addScaledVector(p.vel, dt);
        p.vel.multiplyScalar(1 - dt * 2.2);
        p.sprite.scale.addScalar(dt * 0.9);
        if (p.life <= 0) p.sprite.visible = false;
      }
    }
    for (const b of this.beams) {
      if (b.life > 0) {
        b.life -= dt;
        const k = Math.max(0, b.life / 0.5);
        b.mesh.material.opacity = k * 0.8;
        const sc = 1 + (1 - k) * 1.6;
        b.mesh.scale.set(sc, sc, sc);
        if (b.life <= 0) b.mesh.visible = false;
      }
    }
    if (this.lightLife > 0) {
      this.lightLife -= dt;
      this.light.intensity = Math.max(0, this.light.intensity - dt * 460);
    }
  }
}
