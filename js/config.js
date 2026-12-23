// Tunables for the whole game. Phase 2/3 will add weapons, maps and modes here.
export const CFG = {
  match: {
    duration: 180,        // seconds
    killTarget: 20,
    startingBots: 3,
    maxBots: 6,
    botsPerWave: 1,
  },

  player: {
    height: 1.78,
    eye: 1.62,
    radius: 0.40,
    walk: 5.6,
    sprint: 8.4,
    accelGround: 62,
    accelAir: 16,
    friction: 11,
    jumpVel: 6.6,
    gravity: 21,
    stepHeight: 0.52,
    maxHealth: 100,
    regenDelay: 7,
    regenRate: 7,
    sprintDelay: 0.35,
  },

  weapon: {
    id: 'ar9',
    name: 'AR-9',
    rpm: 640,
    magSize: 30,
    reserve: 240,
    damage: 24,
    headMult: 2.1,
    range: 120,
    spreadBase: 0.008,
    spreadMove: 0.020,
    spreadAir: 0.055,
    spreadPerShot: 0.0055,
    spreadMax: 0.062,
    spreadRecover: 0.075,
    recoilKick: 0.016,
    recoilPitch: 0.011,
    reloadTime: 1.85,
    aimAssistTouch: 0.9,   // metres of magnetism on touch only
  },

  bots: {
    health: 100,
    speedPatrol: 2.1,
    speedChase: 3.5,
    speedStrafe: 2.6,
    fireInterval: [0.55, 1.05],
    burst: [2, 4],
    damage: [7, 12],
    accuracy: 0.62,        // hit chance at close range
    accuracyFalloff: 0.030,// per metre
    sightRange: 46,
    fovDot: 0.28,
    reactTime: [0.28, 0.55],
    coverHealth: 34,
    spread: 0.9,
    scorePerKill: 100,
    headBonus: 50,
  },

  render: {
    fov: 78,
    fovSprint: 84,
    near: 0.08,
    far: 220,
    maxPixelRatio: 1.7,
    minPixelRatio: 1.0,
    shadowMapSize: 1024,
  },
};
