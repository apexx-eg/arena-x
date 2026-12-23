// ---------------------------------------------------------------------------
// Player profile: name, coins, unlocks, skins, settings and loadout.
// Everything lives in localStorage so it survives a refresh on his phone.
// ---------------------------------------------------------------------------
import { WEAPONS, SKINS, starters } from './weapons.js';

const KEY = 'apexarena.profile.v2';

export const CHARACTER_SKINS = {
  stock:   { name: 'الافتراضي', armor: 0x6d8299, dark: 0x3b4855, accent: 0xff8a2c, visor: 0xffb050, price: 0 },
  urban:   { name: 'مدينة', armor: 0x3b4652, dark: 0x232a32, accent: 0x4fe3d0, visor: 0x6ff0e0, price: 500 },
  desert:  { name: 'صحراوي', armor: 0x8a7a52, dark: 0x4a4230, accent: 0xffc46b, visor: 0xffd9a0, price: 700 },
  arctic:  { name: 'قطبي', armor: 0x9fb8c8, dark: 0x4a5a66, accent: 0x9fe8ff, visor: 0xd0f8ff, price: 700 },
  crimson: { name: 'قرمزي', armor: 0x5a2a2e, dark: 0x2a1418, accent: 0xff4d4d, visor: 0xff8080, price: 900 },
  gold:    { name: 'ذهبي', armor: 0x8a6a1e, dark: 0x3a2c10, accent: 0xffd77a, visor: 0xfff2c0, price: 1800 },
  mythic:  { name: 'أسطوري', armor: 0x2a0a3a, dark: 0x140418, accent: 0xff4fd8, visor: 0xff9af0, price: 2600 },
};

function defaults() {
  const owned = {};
  for (const id of starters()) owned[id] = true;
  return {
    name: '',
    coins: 250,
    owned,
    weaponSkins: { default: 'stock' },
    ownedSkins: { stock: true },
    characterSkin: 'stock',
    ownedCharacters: { stock: true },
    loadout: { primary: 'ak47', secondary: 'glock19', melee: 'knife' },
    settings: { sens: 1, sound: 1, muted: false, quality: 'auto', difficulty: 'normal', invertY: false },
    stats: { kills: 0, headshots: 0, matches: 0, wins: 0, bestKills: 0 },
    mapId: 'containers',
    mode: 'survival',
  };
}

export const Save = {
  data: defaults(),

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return this.data;
      const parsed = JSON.parse(raw);
      const d = defaults();
      this.data = {
        ...d, ...parsed,
        owned: { ...d.owned, ...(parsed.owned || {}) },
        weaponSkins: { ...d.weaponSkins, ...(parsed.weaponSkins || {}) },
        ownedSkins: { ...d.ownedSkins, ...(parsed.ownedSkins || {}) },
        ownedCharacters: { ...d.ownedCharacters, ...(parsed.ownedCharacters || {}) },
        loadout: { ...d.loadout, ...(parsed.loadout || {}) },
        settings: { ...d.settings, ...(parsed.settings || {}) },
        stats: { ...d.stats, ...(parsed.stats || {}) },
      };
    } catch (e) { /* a corrupt profile just resets */ }
    return this.data;
  },

  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* private mode */ }
  },

  owns(id) { return !!this.data.owned[id]; },

  buyWeapon(id) {
    const w = WEAPONS.find((x) => x.id === id);
    if (!w || this.owns(id)) return false;
    if (this.data.coins < w.price) return false;
    this.data.coins -= w.price;
    this.data.owned[id] = true;
    this.save();
    return true;
  },

  buySkin(id) {
    const s = SKINS[id];
    if (!s || this.data.ownedSkins[id]) return false;
    if (this.data.coins < s.price) return false;
    this.data.coins -= s.price;
    this.data.ownedSkins[id] = true;
    this.save();
    return true;
  },

  buyCharacter(id) {
    const c = CHARACTER_SKINS[id];
    if (!c || this.data.ownedCharacters[id]) return false;
    if (this.data.coins < c.price) return false;
    this.data.coins -= c.price;
    this.data.ownedCharacters[id] = true;
    this.data.characterSkin = id;
    this.save();
    return true;
  },

  addCoins(n) {
    this.data.coins = Math.max(0, Math.round(this.data.coins + n));
    this.save();
  },

  setSkin(weaponId, skinId) {
    if (!this.data.ownedSkins[skinId]) return;
    this.data.weaponSkins[weaponId] = skinId;
    this.save();
  },

  skinFor(weaponId) { return this.data.weaponSkins[weaponId] || 'stock'; },

  recordRound({ kills, headshots, won }) {
    const s = this.data.stats;
    s.kills += kills;
    s.headshots += headshots || 0;
    s.matches += 1;
    if (won) s.wins += 1;
    s.bestKills = Math.max(s.bestKills, kills);
    this.save();
  },
};
