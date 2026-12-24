import * as THREE from 'three';
import { createSoldier } from './humanoid.js';
import { CHARACTER_SKINS } from './save.js';
import { WEAPONS, CATS, SKINS, byId } from './weapons.js';
import { MAPS } from './maps.js';

// ---------------------------------------------------------------------------
// Start screen: the operator standing on a lit platform, plus every menu panel
// (maps, loadout, store, settings). Kept out of main.js so the game loop stays
// readable.
// ---------------------------------------------------------------------------
export class Menu {
  constructor({ sfx, save, onStart, onQualityChange }) {
    this.sfx = sfx;
    this.save = save;
    this.onStart = onStart;
    this.onQualityChange = onQualityChange || (() => {});
    this.visible = true;
    this.t = 0;
    this.storeTab = 'weapons';
    this.loadoutTab = 'primary';

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    this.camera.position.set(0, 1.45, 4.1);
    this.camera.lookAt(0, 1.12, 0);
    this.buildStage();
    this.bindUI();
    this.refresh();
  }

  buildStage() {
    const scene = this.scene;
    // backdrop
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(40, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        uniforms: {
          a: { value: new THREE.Color(0x1a2432) },
          b: { value: new THREE.Color(0x0a0e14) },
          c: { value: new THREE.Color(0xff9a3c) },
        },
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `uniform vec3 a,b,c; varying vec3 vP;
          void main(){ float h = normalize(vP).y;
            vec3 col = mix(b, a, smoothstep(-0.3, 0.7, h));
            float glow = pow(max(0.0, 0.5 - abs(h + 0.05)), 3.0);
            col += c * glow * 0.35;
            gl_FragColor = vec4(col, 1.0); }`,
      })
    );
    scene.add(sky);

    // platform
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.6, 0.16, 40),
      new THREE.MeshStandardMaterial({ color: 0x2a3340, roughness: 0.5, metalness: 0.6 })
    );
    disc.position.y = -0.08;
    scene.add(disc);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.52, 0.03, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xff9a3c, toneMapped: false })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.02;
    scene.add(ring);
    this.ring = ring;

    scene.add(new THREE.HemisphereLight(0xcfe4f5, 0x2a3038, 2.0));
    const key = new THREE.DirectionalLight(0xffe6c8, 5.2);
    key.position.set(2.6, 3.2, 3.2);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x9fc8ff, 2.6);
    fill.position.set(-3.0, 1.6, 2.0);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0x5fc8ff, 4.2);
    rim.position.set(-2.4, 2.4, -2.8);
    scene.add(rim);
    const back = new THREE.PointLight(0xff9a3c, 14, 10, 2);
    back.position.set(0, 1.5, -2.0);
    scene.add(back);

    this.holder = new THREE.Group();
    scene.add(this.holder);
    this.rebuildCharacter();
  }

  rebuildCharacter() {
    const skinId = this.save.data.characterSkin || 'stock';
    const pal = CHARACTER_SKINS[skinId] || CHARACTER_SKINS.stock;
    if (this.soldier) {
      this.holder.remove(this.soldier.root);
      this.soldier.dispose && this.soldier.dispose();
    }
    this.soldier = createSoldier({
      palette: { armor: pal.armor, armorDark: pal.dark, accent: pal.accent, visor: pal.visor, metal: 0x8aa0b0, cloth: pal.dark },
    });
    this.soldier.root.position.set(0, 0, 0);
    this.holder.add(this.soldier.root);
    this.soldier.update(0.016, { speed: 0, aiming: false, aimPitch: 0.05 });
  }

  bindUI() {
    const $ = (id) => document.getElementById(id);
    this.el = {
      start: $('startScreen'),
      name: $('playerName'),
      menuCoins: $('menuCoins'),
      storeCoins: $('storeCoins'),
      mapName: $('mapName'),
      loadoutName: $('loadoutName'),
      mapPanel: $('mapPanel'),
      mapGrid: $('mapGrid'),
      loadoutPanel: $('loadoutPanel'),
      loadoutGrid: $('loadoutGrid'),
      loadoutTabs: $('loadoutTabs'),
      storePanel: $('storePanel'),
      storeGrid: $('storeGrid'),
      settingsPanel: $('settingsPanel'),
      modeChips: $('modeChips'),
      menuSub: $('menuSub'),
    };

    this.el.name.value = this.save.data.name || '';
    this.el.name.addEventListener('input', () => {
      this.save.data.name = this.el.name.value.slice(0, 14);
      this.save.save();
    });

    // mode chips
    this.el.modeChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.mchip');
      if (!chip) return;
      this.save.data.mode = chip.dataset.mode;
      this.save.save();
      this.refresh();
      this.sfx.play('switch');
    });

    // panels
    $('btnMaps').addEventListener('click', () => { this.openPanel('mapPanel'); this.buildMapGrid(); });
    $('btnLoadout').addEventListener('click', () => { this.openPanel('loadoutPanel'); this.buildLoadout(); });
    $('btnStore').addEventListener('click', () => { this.openPanel('storePanel'); this.buildStore(); });
    $('btnSettings').addEventListener('click', () => { this.openPanel('settingsPanel'); this.syncSettings(); });
    document.querySelectorAll('[data-close]').forEach((b) => {
      b.addEventListener('click', () => this.closePanel(b.dataset.close));
    });

    $('btnStart').addEventListener('click', () => {
      this.sfx.init();
      this.onStart();
    });

    // store tabs
    document.querySelectorAll('#storeTabs .tab').forEach((t) => {
      t.addEventListener('click', () => {
        this.storeTab = t.dataset.tab;
        document.querySelectorAll('#storeTabs .tab').forEach((x) => x.classList.toggle('act', x === t));
        this.buildStore();
      });
    });

    // settings
    $('setSens').addEventListener('input', (e) => {
      this.save.data.settings.sens = Number(e.target.value) / 100;
      this.save.save();
    });
    $('setVol').addEventListener('input', (e) => {
      const v = Number(e.target.value) / 100;
      this.save.data.settings.sound = v;
      this.sfx.setVolume(v);
      this.save.save();
    });
    $('setQuality').addEventListener('change', (e) => {
      this.save.data.settings.quality = e.target.value;
      this.save.save();
      this.onQualityChange(e.target.value);
    });
    $('setDiff').addEventListener('change', (e) => {
      this.save.data.settings.difficulty = e.target.value;
      this.save.save();
    });
    $('setInvert').addEventListener('click', () => {
      const s = this.save.data.settings;
      s.invertY = !s.invertY;
      this.save.save();
      this.syncSettings();
    });
    $('btnReset').addEventListener('click', () => {
      localStorage.removeItem('apexarena.profile.v2');
      location.reload();
    });
  }

  syncSettings() {
    const s = this.save.data.settings;
    const $ = (id) => document.getElementById(id);
    $('setSens').value = String(Math.round(s.sens * 100));
    $('setVol').value = String(Math.round((s.sound === undefined ? 1 : s.sound) * 100));
    $('setQuality').value = s.quality || 'auto';
    $('setDiff').value = s.difficulty || 'normal';
    $('setInvert').textContent = s.invertY ? 'مفعّل' : 'إيقاف';
  }

  openPanel(id) {
    document.getElementById(id).classList.remove('hide');
    this.sfx.play('switch');
  }

  closePanel(id) {
    document.getElementById(id).classList.add('hide');
  }

  closeAllPanels() {
    ['mapPanel', 'loadoutPanel', 'storePanel', 'settingsPanel'].forEach((id) => this.closePanel(id));
  }

  refresh() {
    const d = this.save.data;
    this.el.menuCoins.textContent = d.coins;
    this.el.storeCoins.textContent = d.coins;
    const map = MAPS.find((m) => m.id === d.mapId) || MAPS[0];
    this.el.mapName.textContent = map.name;
    const p = byId(d.loadout.primary), s = byId(d.loadout.secondary);
    this.el.loadoutName.textContent = `${p.name} · ${s.name}`;
    document.querySelectorAll('#modeChips .mchip').forEach((c) => c.classList.toggle('act', c.dataset.mode === d.mode));
    if (this.el.menuSub) {
      const name = d.name ? `جاهز يا ${d.name}؟` : 'جاهز يا بطل؟';
      this.el.menuSub.textContent = name;
    }
  }

  buildMapGrid() {
    const grid = this.el.mapGrid;
    grid.innerHTML = '';
    for (const m of MAPS) {
      const card = document.createElement('div');
      card.className = 'card' + (m.id === this.save.data.mapId ? ' sel' : '');
      card.innerHTML = `<div class="nm">${m.name}</div><div class="cat">${m.size}م × ${m.size}م</div>
        <div class="buy"><span class="cat">${m.theme.stars ? 'ليلي' : 'نهاري'}</span>${m.id === this.save.data.mapId ? '<span class="owned">مختارة</span>' : '<button class="btnSm alt">اختار</button>'}</div>`;
      card.addEventListener('click', () => {
        this.save.data.mapId = m.id;
        this.save.save();
        this.refresh();
        this.buildMapGrid();
        this.sfx.play('switch');
      });
      grid.appendChild(card);
    }
  }

  buildLoadout() {
    const tabs = this.el.loadoutTabs;
    const slots = [['primary', 'الأساسي'], ['secondary', 'الثانوي'], ['melee', 'القريب']];
    tabs.innerHTML = '';
    for (const [key, label] of slots) {
      const b = document.createElement('button');
      b.className = 'tab' + (this.loadoutTab === key ? ' act' : '');
      b.textContent = label;
      b.addEventListener('click', () => { this.loadoutTab = key; this.buildLoadout(); });
      tabs.appendChild(b);
    }
    const grid = this.el.loadoutGrid;
    grid.innerHTML = '';
    const owned = WEAPONS.filter((w) => this.save.owns(w.id));
    const allowed = owned.filter((w) => {
      if (this.loadoutTab === 'melee') return w.cat === 'melee';
      return w.cat !== 'melee';
    });
    if (!allowed.length) {
      grid.innerHTML = '<p class="sub">مفيش أسلحة هنا لسه. افتح المتجر واشتري واحد.</p>';
      return;
    }
    for (const w of allowed) {
      const card = document.createElement('div');
      const active = this.save.data.loadout[this.loadoutTab] === w.id;
      card.className = 'card' + (active ? ' sel' : '');
      card.innerHTML = `<div class="cat">${CATS[w.cat].name}</div><div class="nm">${w.name}</div>
        <div class="stats"><span>ضرر <b>${w.dmg}${w.pellets ? '×' + w.pellets : ''}</b></span><span>سرعة <b>${w.rpm}</b></span><span>مخزن <b>${w.mag}</b></span></div>
        <div class="buy">${active ? '<span class="owned">مختار</span>' : '<button class="btnSm">اختار</button>'}</div>`;
      card.addEventListener('click', () => {
        this.save.data.loadout[this.loadoutTab] = w.id;
        this.save.save();
        this.refresh();
        this.buildLoadout();
        this.sfx.play('switch');
      });
      grid.appendChild(card);
    }
  }

  buildStore() {
    const grid = this.el.storeGrid;
    grid.innerHTML = '';
    this.el.storeCoins.textContent = this.save.data.coins;
    if (this.storeTab === 'weapons') {
      for (const w of WEAPONS) {
        const owned = this.save.owns(w.id);
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `<div class="cat">${CATS[w.cat].name}</div><div class="nm">${w.name}</div>
          <div class="stats"><span>ضرر <b>${w.dmg}${w.pellets ? '×' + w.pellets : ''}</b></span><span>سرعة <b>${w.rpm}</b></span><span>مخزن <b>${w.mag}</b></span></div>
          <div class="buy">${owned ? '<span class="owned">مملوك</span>' : `<span class="price">🪙 ${w.price}</span><button class="btnSm">اشتري</button>`}</div>`;
        if (!owned) {
          card.querySelector('button').addEventListener('click', () => {
            if (this.save.buyWeapon(w.id)) {
              this.sfx.play('buy');
              this.refresh();
              this.buildStore();
            } else {
              this.sfx.play('empty');
              this.flashCoins();
            }
          });
        }
        grid.appendChild(card);
      }
    } else if (this.storeTab === 'skins') {
      for (const [id, s] of Object.entries(SKINS)) {
        const owned = !!this.save.data.ownedSkins[id];
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `<div class="nm">${s.name}</div><div class="cat">سكن سلاح</div>
          <div class="buy">${owned ? '<span class="owned">مملوك</span>' : `<span class="price">🪙 ${s.price}</span><button class="btnSm">اشتري</button>`}</div>`;
        if (!owned) {
          card.querySelector('button').addEventListener('click', () => {
            if (this.save.buySkin(id)) {
              this.sfx.play('buy');
              this.refresh();
              this.buildStore();
            } else { this.sfx.play('empty'); this.flashCoins(); }
          });
        }
        grid.appendChild(card);
      }
      // equip row for the owned skins
      const equip = document.createElement('div');
      equip.className = 'rowLine';
      equip.innerHTML = '<div><div class="lbl">سكن السلاح الحالي</div><div class="sub2">بيتطبق على السلاح المختار في اللعب</div></div>';
      const sel = document.createElement('select');
      for (const [id, s] of Object.entries(SKINS)) {
        if (!this.save.data.ownedSkins[id]) continue;
        const o = document.createElement('option');
        o.value = id;
        o.textContent = s.name;
        if (this.save.skinFor(this.save.data.loadout.primary) === id) o.selected = true;
        sel.appendChild(o);
      }
      sel.addEventListener('change', () => {
        this.save.setSkin(this.save.data.loadout.primary, sel.value);
        this.save.setSkin(this.save.data.loadout.secondary, sel.value);
        this.save.setSkin(this.save.data.loadout.melee, sel.value);
        this.sfx.play('switch');
      });
      equip.appendChild(sel);
      grid.parentElement.appendChild(equip);
    } else {
      for (const [id, c] of Object.entries(CHARACTER_SKINS)) {
        const owned = !!this.save.data.ownedCharacters[id];
        const active = this.save.data.characterSkin === id;
        const card = document.createElement('div');
        card.className = 'card' + (active ? ' sel' : '');
        card.innerHTML = `<div class="nm">${c.name}</div><div class="cat">شخصية</div>
          <div class="buy">${active ? '<span class="owned">مختارة</span>' : owned ? '<button class="btnSm">ألبس</button>' : `<span class="price">🪙 ${c.price}</span><button class="btnSm">اشتري</button>`}</div>`;
        card.addEventListener('click', () => {
          if (owned) {
            this.save.data.characterSkin = id;
            this.save.save();
            this.rebuildCharacter();
            this.refresh();
            this.buildStore();
            this.sfx.play('switch');
          } else if (this.save.buyCharacter(id)) {
            this.rebuildCharacter();
            this.sfx.play('buy');
            this.refresh();
            this.buildStore();
          } else { this.sfx.play('empty'); this.flashCoins(); }
        });
        grid.appendChild(card);
      }
    }
  }

  flashCoins() {
    const el = this.el.storeCoins.parentElement;
    el.style.transition = 'transform .12s';
    el.style.transform = 'scale(1.12)';
    el.style.borderColor = 'rgba(255,77,77,.8)';
    setTimeout(() => {
      el.style.transform = 'scale(1)';
      el.style.borderColor = 'rgba(255,209,102,.35)';
    }, 180);
  }

  show() {
    this.visible = true;
    this.el.start.classList.remove('hide');
    this.refresh();
  }

  hide() {
    this.visible = false;
    this.closeAllPanels();
    this.el.start.classList.add('hide');
  }

  resize(aspect) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    this.t += dt;
    if (!this.soldier) return;
    this.holder.rotation.y = Math.sin(this.t * 0.35) * 0.55 + Math.PI * 0.08;
    this.soldier.update(dt, { speed: 0, aiming: false, aimPitch: 0.04, kick: 0 });
    this.ring.material.color.setHSL((0.08 + Math.sin(this.t * 0.4) * 0.02) % 1, 0.9, 0.55);
  }

  render(renderer) {
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
  }
}
