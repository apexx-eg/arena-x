import * as THREE from 'three';
import { CFG } from './config.js';
import { buildWorld } from './world.js';
import { MAPS, mapById } from './maps.js';
import { Effects } from './effects.js?v=13';
import { Sfx } from './audio.js';
import { Bots } from './bots.js';
import { Player } from './player.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { Menu } from './menu.js';
import { Save } from './save.js';
import { byId, CATS } from './weapons.js';

const canvas = document.getElementById('gl');
const isMobile = matchMedia('(pointer: coarse)').matches
  || (Math.min(innerWidth, innerHeight) < 560 && !matchMedia('(hover: hover) and (pointer: fine)').matches);

Save.load();

function qualityPreset() {
  const q = Save.data.settings.quality || 'auto';
  if (q !== 'auto') return q;
  if (isMobile) return Math.min(innerWidth, innerHeight) < 400 ? 'low' : 'mid';
  return 'high';
}
let quality = qualityPreset();

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({
  canvas, antialias: false, powerPreference: 'high-performance', stencil: false,
});
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, CFG.quality[quality].pixelRatio));
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = CFG.quality[quality].shadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.info.autoReset = false;
renderer.autoClear = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(CFG.render.fov, innerWidth / innerHeight, CFG.render.near, CFG.render.far);
camera.rotation.order = 'YXZ';

const fx = new Effects(scene);
const sfx = new Sfx();
sfx.setMuted(!!Save.data.settings.muted);
sfx.setVolume(Save.data.settings.sound === undefined ? 1 : Save.data.settings.sound);
const hud = new Hud();
const input = new Input(canvas);
const bots = new Bots(scene, null, fx, sfx);
const player = new Player({ scene, camera, world: null, bots, fx, sfx, input, hud, save: Save });
bots.setDifficulty(Save.data.settings.difficulty || 'normal');

let world = null;
let currentMapId = null;

const state = {
  mode: 'menu',        // menu | playing | paused | over
  gameMode: 'survival',
  time: 0,
  matchLeft: 0,
  kills: 0,
  score: 0,
  wave: 1,
  spawnCd: 0,
  running: false,
  respawn: 0,
  teamKills: { red: 0, blue: 0 },
  coinsEarned: 0,
  killTarget: 20,
};

const menu = new Menu({
  sfx,
  save: Save,
  onStart: () => startGame(),
  onQualityChange: (q) => { Save.data.settings.quality = q; quality = qualityPreset(); applyQuality(); },
});

// ---------------------------------------------------------------- world swap
function loadWorld(mapId) {
  if (world && currentMapId === mapId) return;
  if (world) world.dispose();
  world = buildWorld(scene, renderer, mapId, quality);
  currentMapId = mapId;
  bots.world = world;
  player.world = world;
  if (quality !== 'low') {
    const rt = pmrem.fromEquirectangular(world.envTexture);
    scene.environment = rt.texture;
    if (envRT) envRT.dispose();
    envRT = rt;
  } else {
    scene.environment = null;
  }
}

const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;

function applyQuality() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, CFG.quality[quality].pixelRatio));
  renderer.shadowMap.enabled = CFG.quality[quality].shadows;
  if (world) {
    const mapId = currentMapId;
    currentMapId = null;
    loadWorld(mapId);
  }
  resize();
}

// ---------------------------------------------------------------- sizing
function viewSize() {
  // the game surface is #stage: phone width even on a desktop window
  const stage = document.getElementById('stage');
  if (stage) {
    const r = stage.getBoundingClientRect();
    return { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) };
  }
  const vv = window.visualViewport;
  return {
    w: Math.max(1, Math.round(vv ? vv.width : innerWidth)),
    h: Math.max(1, Math.round(vv ? vv.height : innerHeight)),
  };
}

function resize() {
  const { w, h } = viewSize();
  renderer.setSize(w, h, false);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  player.viewCam.aspect = w / h;
  player.viewCam.updateProjectionMatrix();
  player.layoutViewmodel(w / h);
  menu.resize(w / h);
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => { resize(); setTimeout(resize, 120); setTimeout(resize, 420); });
if (window.visualViewport) {
  visualViewport.addEventListener('resize', resize);
  visualViewport.addEventListener('scroll', resize);
}

// ---------------------------------------------------------------- helpers
function farSpawn() {
  const pts = world.spawnPoints;
  if (!pts.length) return new THREE.Vector3(0, 0, 0);
  let best = pts[0], bestD = -1;
  for (let i = 0; i < 8; i++) {
    const p = pts[(Math.random() * pts.length) | 0];
    const d = p.distanceTo(player.pos) + Math.random() * 5;
    if (d > bestD) { bestD = d; best = p; }
  }
  return best.clone();
}

function nearSpawn(minDist = 10) {
  const pts = world.spawnPoints;
  let best = pts[0], bestD = -1;
  for (let i = 0; i < 8; i++) {
    const p = pts[(Math.random() * pts.length) | 0];
    const d = p.distanceTo(player.pos);
    if (d > bestD && d > minDist) { bestD = d; best = p; }
  }
  return best.clone();
}

function el(id) { return document.getElementById(id); }

// ---------------------------------------------------------------- match flow
async function goLandscape() {
  if (!input.touchMode) return;
  try {
    const stage = document.getElementById('stage');
    if (stage && stage.requestFullscreen && !document.fullscreenElement) {
      await stage.requestFullscreen({ navigationUI: 'hide' });
    }
  } catch (e) { /* fullscreen refused: the layout still works */ }
  try {
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock('landscape');
    }
  } catch (e) { /* iOS and some browsers do not allow the lock */ }
  [0, 120, 350, 800, 1500].forEach((ms) => setTimeout(resize, ms));
}

function startGame() {
  sfx.init();
  goLandscape();
  const mode = Save.data.mode || 'survival';
  const modeCfg = CFG.modes[mode] || CFG.modes.survival;
  state.gameMode = mode;
  state.mode = 'playing';
  state.time = 0;
  state.kills = 0;
  state.score = 0;
  state.wave = 1;
  state.spawnCd = 0.5;
  state.running = true;
  state.respawn = 0;
  state.teamKills = { red: 0, blue: 0 };
  state.coinsEarned = 0;
  state.matchLeft = modeCfg.duration || 0;
  state.killTarget = modeCfg.killTarget;

  loadWorld(Save.data.mapId || 'containers');
  bots.setDifficulty(Save.data.settings.difficulty || 'normal');
  bots.clear();
  player.reset(world.playerSpawn, 0, Save.data.loadout);
  player.time = 0;
  player.onKill = onPlayerKill;
  player.onDeath = onPlayerDeath;

  const w = player.weapon;
  hud.setWeapon(w.name, CATS[w.cat].short);
  hud.setSlots(player.slots.map((s) => byId(s.id).name), player.slot);
  hud.setHealth(CFG.player.maxHealth);
  hud.setAmmo(player.mag, player.reserve);
  hud.setKills(0);
  hud.setScore(0);
  hud.setCoins(Save.data.coins);
  hud.setWave(1);
  if (state.matchLeft > 0) hud.setTimer(state.matchLeft);
  else hud.setCounter('0 / ' + modeCfg.killTarget, 'الأول لـ ' + modeCfg.killTarget);
  hud.setObjective(mode === 'survival' ? `اقتل ${modeCfg.killTarget} قبل ما الوقت يخلص`
    : mode === 'duel' ? `الأول لـ ${modeCfg.killTarget} قتلات يفوز`
    : `فريقك محتاج ${modeCfg.killTarget} قتلة`);
  hud.show(true);
  el('startScreen').classList.add('hide');
  el('endScreen').classList.add('hide');
  el('pauseScreen').classList.add('hide');
  el('sndToggle').classList.add('on');
  el('btnPause').classList.add('on');
  menu.hide();
  input.enabled = true;
  input.reset();
  if (!input.touchMode) input.requestLock();

  spawnForMode(true);
}

function spawnForMode(initial) {
  const mode = state.gameMode;
  const modeCfg = CFG.modes[mode];
  if (mode === 'survival') {
    for (let i = 0; i < (initial ? 3 : 1); i++) bots.spawn(farSpawn(), { team: 'red' });
  } else if (mode === 'duel') {
    if (bots.alive === 0) bots.spawn(farSpawn(), { team: 'red' });
  } else if (mode === 'team') {
    if (initial) {
      for (let i = 0; i < 3; i++) bots.spawn(farSpawn(), { team: 'red' });
      for (let i = 0; i < 2; i++) bots.spawn(nearSpawn(6), { team: 'blue' });
    } else if (bots.teamAlive.red < 3) {
      bots.spawn(farSpawn(), { team: 'red' });
    }
  }
}

function onPlayerKill(bot, head) {
  state.kills++;
  state.score += CFG.bots.scorePerKill + (head ? CFG.bots.headBonus : 0);
  const coins = CFG.economy.coinsPerKill + (head ? CFG.economy.coinsPerHeadshot : 0);
  state.coinsEarned += coins;
  Save.addCoins(coins);
  hud.setKills(state.kills);
  hud.setScore(state.score);
  hud.setCoins(Save.data.coins);
  hud.feed((head ? 'قتلة برأس! +' : 'قتلة +') + coins + '🪙');
  if (state.gameMode === 'survival') {
    const wave = 1 + Math.floor(state.kills / 5);
    if (wave > state.wave) {
      state.wave = wave;
      hud.setWave(state.wave);
      hud.feed('الموجة ' + state.wave, 'good');
    }
  } else if (state.gameMode === 'team') {
    state.teamKills.blue++;
    hud.feed('فريقك ' + state.teamKills.blue + ' - ' + state.teamKills.red, 'good');
  }
  checkWin();
}

function onPlayerDeath() {
  const mode = state.gameMode;
  if (mode === 'survival') {
    endGame(false, 'اتقتلت. جرّب تاني وخلّي بالك من اللي جاي من ورا.');
    return;
  }
  state.teamKills.red++;
  // duel and team: respawn after a short delay
  state.respawn = mode === 'team' ? 3.5 : 2.5;
  if (mode === 'team') hud.feed('العدو ' + state.teamKills.red + ' - ' + state.teamKills.blue, 'bad');
  hud.feed('اتقتلت… بترجع بعد شوية', 'bad');
}

function checkWin() {
  const mode = state.gameMode;
  if (mode === 'survival') {
    if (state.kills >= state.killTarget) endGame(true, 'وصلت ' + state.killTarget + ' قتلة. شغل نضيف.');
  } else if (mode === 'duel') {
    if (state.kills >= state.killTarget) endGame(true, 'كسبت المبارزة.');
    if (state.teamKills.red >= state.killTarget) endGame(false, 'العدو سبقك.');
  } else if (mode === 'team') {
    if (state.teamKills.blue >= state.killTarget) endGame(true, 'فريقك كسب.');
    if (state.teamKills.red >= state.killTarget) endGame(false, 'فريق العدو كسب.');
  }
}

function endGame(win, msg) {
  if (state.mode === 'over') return;
  state.mode = 'over';
  state.running = false;
  input.fireHeld = false;
  input.releaseLock();
  hud.show(false);
  el('btnPause').classList.remove('on');
  el('sndToggle').classList.remove('on');

  const bonus = win ? CFG.economy.coinsRoundWin : CFG.economy.coinsRoundLoss;
  state.coinsEarned += bonus;
  Save.addCoins(bonus);
  Save.recordRound({ kills: state.kills, headshots: player.headshots, won: win });

  el('endTitle').textContent = win ? 'كسبت' : 'خسرت';
  el('endTitle').className = win ? 'win' : 'lose';
  el('endMsg').textContent = msg;
  el('sKills').textContent = state.kills;
  el('sScore').textContent = state.score;
  const acc = player.shots ? Math.round((player.hits / player.shots) * 100) : 0;
  el('sAcc').textContent = acc + '%';
  el('sCoins').textContent = state.coinsEarned;
  el('endScreen').classList.remove('hide');
  sfx.play(win ? 'win' : 'lose');
}

function pauseGame() {
  if (state.mode !== 'playing') return;
  state.mode = 'paused';
  state.running = false;
  input.fireHeld = false;
  input.releaseLock();
  el('pauseScreen').classList.remove('hide');
  el('btnPause').classList.remove('on');
}

function resumeGame() {
  if (state.mode !== 'paused') return;
  state.mode = 'playing';
  state.running = true;
  el('pauseScreen').classList.add('hide');
  el('btnPause').classList.add('on');
  input.reset();
  if (!input.touchMode) input.requestLock();
}

function toMenu() {
  const hint = el('rotateHint');
  if (hint) hint.classList.remove('on');
  state.mode = 'menu';
  state.running = false;
  input.releaseLock();
  input.enabled = false;
  hud.show(false);
  el('pauseScreen').classList.add('hide');
  el('endScreen').classList.add('hide');
  el('btnPause').classList.remove('on');
  el('sndToggle').classList.remove('on');
  bots.clear();
  menu.show();
}

// ---------------------------------------------------------------- buttons
el('btnStart').addEventListener('click', () => { resize(); });
el('btnResume').addEventListener('click', resumeGame);
el('btnRestart2').addEventListener('click', startGame);
el('btnAgain').addEventListener('click', startGame);
el('btnQuit').addEventListener('click', toMenu);
el('btnMenu').addEventListener('click', toMenu);
el('btnPause').addEventListener('click', () => {
  if (state.mode === 'playing') pauseGame();
});
el('sndToggle').addEventListener('click', () => {
  const m = !sfx.muted;
  sfx.setMuted(m);
  Save.data.settings.muted = m;
  Save.save();
  el('sndToggle').textContent = m ? '🔇' : '🔊';
});
addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    if (state.mode === 'playing') pauseGame();
    else if (state.mode === 'paused') resumeGame();
  }
});
input.onLockChange = (locked) => {
  if (!locked && input.hadLock && state.mode === 'playing' && !input.touchMode) pauseGame();
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.mode === 'playing') pauseGame();
});

// team kills by bots
bots.onBotKill = (dead, killer) => {
  if (state.gameMode !== 'team') return;
  if (killer.team === 'blue') {
    state.teamKills.blue++;
    hud.feed('حليفك قتل واحد', 'good');
  } else {
    state.teamKills.red++;
    hud.feed('العدو قتل حليفك', 'bad');
  }
  checkWin();
};

// ---------------------------------------------------------------- loop
let last = performance.now();
let frameAcc = 0, frameCount = 0;

function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000;
  last = now;
  const dt = Math.min(0.05, raw);
  renderer.info.reset();

  if (state.mode === 'playing') {
    state.time += dt;
    player.time = state.time;
    if (state.matchLeft > 0) state.matchLeft = Math.max(0, state.matchLeft - dt);

    const look = input.sample();
    const firedThisFrame = input.firePressed;
    if (!player.alive && state.respawn > 0) {
      state.respawn -= dt;
      if (state.respawn <= 0) {
        player.reset(nearSpawn(8), Math.random() * Math.PI * 2);
        hud.setHealth(CFG.player.maxHealth);
        hud.setAmmo(player.mag, player.reserve);
      }
    }
    player.update(dt, look, state);

    // gunfire is loud: nearby bots come looking
    if (firedThisFrame || (input.fireHeld && !player.weapon.melee && Math.random() < 0.35)) {
      bots.hearNoise(player.pos, CFG.bots.hearingRange);
    }

    state.spawnCd -= dt;
    if (state.gameMode === 'survival') {
      const targetCount = Math.min(CFG.modes.survival.maxBots, 3 + (state.wave - 1));
      if (bots.alive < targetCount && state.spawnCd <= 0) {
        bots.spawn(farSpawn(), { team: 'red' });
        state.spawnCd = 1.2;
      }
    } else if (state.gameMode === 'duel') {
      if (bots.alive === 0 && state.spawnCd <= 0) { bots.spawn(farSpawn(), { team: 'red' }); state.spawnCd = 2.0; }
    } else if (state.gameMode === 'team') {
      if (bots.teamAlive.red < 3 && state.spawnCd <= 0) { bots.spawn(farSpawn(), { team: 'red' }); state.spawnCd = 2.4; }
      if (bots.teamAlive.blue < 2 && state.spawnCd <= 0) { bots.spawn(nearSpawn(6), { team: 'blue' }); state.spawnCd = 2.4; }
    }

    bots.update(dt, player, (dmg, fromPos) => player.takeDamage(dmg, fromPos), { allowPlayerTarget: true });
    fx.update(dt);

    if (state.matchLeft > 0) {
      hud.setTimer(state.matchLeft);
      if (state.matchLeft <= 0) {
        const won = state.gameMode === 'survival' ? state.kills >= state.killTarget : false;
        endGame(won, 'خلص الوقت. عندك ' + state.kills + ' قتلة.');
      }
    }
    hud.scope(player.aiming && (player.weapon.zoom || 0) > 1);
    const cross = el('cross');
    if (cross) cross.style.transform = `translate(-50%,-50%) scale(${(1 + player.spread * 5.5).toFixed(2)})`;
    if (player.alive) checkWin();
    const hint = el('rotateHint');
    if (hint) {
      const vs = viewSize();
      hint.classList.toggle('on', input.touchMode && vs.h > vs.w && state.mode === 'playing');
    }
  } else if (state.mode === 'menu') {
    menu.update(dt);
    fx.update(dt);
  } else {
    fx.update(dt);
  }

  // ---- draw ----
  renderer.clear(true, true, true);
  if (state.mode === 'menu') {
    menu.render(renderer);
  } else {
    if (world) world.sky.position.copy(camera.position);
    renderer.render(scene, camera);
    if (state.mode === 'playing' && player.alive) {
      renderer.clearDepth();
      renderer.render(player.viewScene, player.viewCam);
    }
  }

  // adaptive resolution
  frameAcc += raw; frameCount++;
  if (frameCount >= 80) {
    const avg = frameAcc / frameCount;
    const cap = Math.min(devicePixelRatio || 1, CFG.quality[quality].pixelRatio);
    let pr = renderer.getPixelRatio();
    if (avg > 0.026 && pr > 0.9) {
      renderer.setPixelRatio(Math.max(0.9, pr - 0.12));
      resize();
    } else if (avg < 0.0145 && pr < cap - 0.05) {
      renderer.setPixelRatio(Math.min(cap, pr + 0.08));
      resize();
    }
    frameAcc = 0; frameCount = 0;
  }
}

// boot
player.setLoadout(Save.data.loadout);
loadWorld(Save.data.mapId || 'containers');
resize();
requestAnimationFrame(loop);
setTimeout(() => el('loading').classList.add('hide'), 400);

window.__game = { loadMap: (id) => { Save.data.mapId = id; loadWorld(id); }, startGame, state, player, bots, camera, renderer, scene, fx, input, hud, menu, Save, THREE, get world() { return world; }, get mapId() { return currentMapId; } };
