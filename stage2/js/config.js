// ---------------------------------------------------------------------------
// Global tunables. Weapons and maps live in weapons.js / maps.js.
// ---------------------------------------------------------------------------
export const CFG = {
  player: {
    height: 1.78,
    eye: 1.62,
    radius: 0.40,
    walk: 5.7,
    sprint: 8.6,
    accelGround: 62,
    accelAir: 16,
    friction: 11,
    jumpVel: 6.6,
    gravity: 21,
    stepHeight: 0.52,
    maxHealth: 100,
    regenDelay: 6.5,
    regenRate: 8,
  },

  render: {
    fov: 78,
    fovSprint: 84,
    fovScope: 30,
    near: 0.06,
    far: 260,
    shadowMapSize: 1024,
  },

  quality: {
    low:  { pixelRatio: 1.0, shadows: false, shadowSize: 512,  aa: false, env: false, particles: 0.5 },
    mid:  { pixelRatio: 1.3, shadows: true,  shadowSize: 1024, aa: false, env: true,  particles: 0.8 },
    high: { pixelRatio: 1.8, shadows: true,  shadowSize: 2048, aa: true,  env: true,  particles: 1.0 },
  },

  // difficulty presets for the bots
  difficulty: {
    easy:   { accuracy: 0.26, accuracyFalloff: 0.026, react: [0.55, 1.0], fireInterval: [1.05, 1.8],  damage: [5, 8],   speed: 0.92, flankChance: 0.25, hearing: 0.6 },
    normal: { accuracy: 0.42, accuracyFalloff: 0.030, react: [0.32, 0.62], fireInterval: [0.75, 1.35], damage: [7, 11],  speed: 1.0,  flankChance: 0.55, hearing: 1.0 },
    hard:   { accuracy: 0.60, accuracyFalloff: 0.032, react: [0.16, 0.34], fireInterval: [0.5, 0.95],  damage: [9, 14],  speed: 1.1,  flankChance: 0.8,  hearing: 1.35 },
  },

  bots: {
    health: 100,
    speedPatrol: 2.2,
    speedChase: 3.7,
    speedStrafe: 2.9,
    speedSprint: 4.6,
    burst: [2, 4],
    sightRange: 48,
    fovDot: 0.20,
    coverHealth: 55,
    scorePerKill: 100,
    headBonus: 50,
    hearingRange: 52,
  },

  economy: {
    coinsPerKill: 12,
    coinsPerHeadshot: 5,
    coinsRoundWin: 120,
    coinsRoundLoss: 35,
    startingCoins: 250,
  },

  modes: {
    survival: { name: 'صمود', bots: 4, maxBots: 8, duration: 210, killTarget: 25, waves: true },
    duel:     { name: 'مبارزة ١ ضد ١', bots: 1, maxBots: 1, duration: 0, killTarget: 10, waves: false },
    team:     { name: 'فريق ٣ ضد ٣', bots: 5, maxBots: 5, duration: 240, killTarget: 25, waves: false, teamSize: 3 },
  },
};
