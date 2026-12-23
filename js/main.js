import * as THREE from 'three';
import { CFG } from './config.js?v=3';
import { buildWorld } from './world.js?v=3';
import { blobShadowTexture, envTexture } from './textures.js?v=3';
import { Effects } from './effects.js?v=3';
import { Sfx } from './audio.js?v=3';
import { Bots } from './bots.js?v=3';
import { Player } from './player.js?v=3';
import { Input } from './input.js?v=3';
import { Hud } from './hud.js?v=3';

const canvas = document.getElementById('gl');
const isMobile = matchMedia('(pointer: coarse)').matches
  || (Math.min(innerWidth, innerHeight) < 560
      && !matchMedia('(hover: hover) and (pointer: fine)').matches);

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({
  canvas, antialias: !isMobile, powerPreference: 'high-performance', stencil: false,
});
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isMobile ? 1.35 : CFG.render.maxPixelRatio));
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.info.autoReset = false;
renderer.autoClear = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(CFG.render.fov, innerWidth / innerHeight, CFG.render.near, CFG.render.far);
camera.rotation.order = 'YXZ';

// ---------------------------------------------------------------- environment
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
const envSrc = envTexture();
const envRT = pmrem.fromEquirectangular(envSrc);
scene.environment = envRT.texture;
envSrc.dispose();

// ---------------------------------------------------------------- world
const world = buildWorld(scene, renderer);
world.blobShadowMap = blobShadowTexture();

const fx = new Effects(scene);
const sfx = new Sfx();
const hud = new Hud();
const input = new Input(canvas);
const bots = new Bots(scene, world, fx, sfx);
const player = new Player({ scene, camera, world, bots, fx, sfx, input, hud });
player.viewScene.environment = envRT.texture;
player.viewScene.environmentIntensity = 0.85;
player.time = 0;

const state = {
  mode: 'menu',       // menu | playing | paused | over
  time: 0,
  matchLeft: CFG.match.duration,
  kills: 0,
  score: 0,
  wave: 1,
  spawnCd: 0,
  running: false,
};

const el = {
  start: document.getElementById('startScreen'),
  pause: document.getElementById('pauseScreen'),
  end: document.getElementById('endScreen'),
  endTitle: document.getElementById('endTitle'),
  endMsg: document.getElementById('endMsg'),
  sKills: document.getElementById('sKills'),
  sScore: document.getElementById('sScore'),
  sAcc: document.getElementById('sAcc'),
  sTime: document.getElementById('sTime'),
  loading: document.getElementById('loading'),
  snd: document.getElementById('sndToggle'),
  pauseBtn: document.getElementById('btnPause'),
  cross: document.getElementById('cross'),
};

// ---------------------------------------------------------------- helpers
// the visible area, not the layout viewport: on phones the browser chrome
// (address bar, home indicator) makes the two differ.
function viewSize() {
  const vv = window.visualViewport;
  const w = Math.max(1, Math.round(vv ? vv.width : innerWidth));
  const h = Math.max(1, Math.round(vv ? vv.height : innerHeight));
  return { w, h };
}

function resize() {
  const { w, h } = viewSize();
  renderer.setSize(w, h, false);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  canvas.style.left = '0px';
  canvas.style.top = '0px';
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  player.viewCam.aspect = w / h;
  player.viewCam.updateProjectionMatrix();
  player.layoutViewmodel(w / h);
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => { resize(); setTimeout(resize, 120); setTimeout(resize, 420); });
if (window.visualViewport) {
  visualViewport.addEventListener('resize', resize);
  visualViewport.addEventListener('scroll', resize);
}

function farSpawn() {
  const pts = world.spawnPoints;
  let best = pts[0], bestD = -1;
  for (let i = 0; i < 6; i++) {
    const p = pts[(Math.random() * pts.length) | 0];
    const d = p.distanceTo(player.pos) + Math.random() * 4;
    if (d > bestD) { bestD = d; best = p; }
  }
  return best.clone();
}

function startGame() {
  sfx.init();
  state.mode = 'playing';
  state.time = 0;
  state.matchLeft = CFG.match.duration;
  state.kills = 0;
  state.score = 0;
  state.wave = 1;
  state.spawnCd = 0.4;
  state.running = true;

  bots.clear();
  player.reset(world.playerSpawn, 0);
  player.time = 0;
  player.onKill = (bot, head) => {
    state.kills++;
    state.score += CFG.bots.scorePerKill + (head ? CFG.bots.headBonus : 0);
    hud.setKills(state.kills);
    hud.setScore(state.score);
    hud.feed(head ? 'قتلة برأس! +' + (CFG.bots.scorePerKill + CFG.bots.headBonus) : 'قتلة +' + CFG.bots.scorePerKill);
    const wave = 1 + Math.floor(state.kills / 5);
    if (wave > state.wave) {
      state.wave = wave;
      hud.setWave(state.wave);
      hud.feed('الموجة ' + state.wave);
    }
  };
  player.onDeath = () => endGame(false, 'اتقتلت. جرّب تاني وخلّي بالك من اللي جاي من ورا.');

  hud.setHealth(CFG.player.maxHealth);
  hud.setAmmo(player.mag, player.reserve);
  hud.setKills(0);
  hud.setScore(0);
  hud.setWave(1);
  hud.setTimer(state.matchLeft);
  hud.show(true);

  el.start.classList.add('hide');
  el.end.classList.add('hide');
  el.pause.classList.add('hide');
  el.snd.classList.add('on');
  el.pauseBtn.classList.add('on');
  input.enabled = true;
  input.reset();
  if (!input.touchMode) input.requestLock();

  // three bots on the field immediately
  for (let i = 0; i < CFG.match.startingBots; i++) {
    bots.spawn(farSpawn());
  }
}

function endGame(win, msg) {
  if (state.mode === 'over') return;
  state.mode = 'over';
  state.running = false;
  input.fireHeld = false;
  input.releaseLock();
  hud.show(false);
  el.pauseBtn.classList.remove('on');
  el.snd.classList.remove('on');

  el.endTitle.textContent = win ? 'كسبت' : 'خسرت';
  el.endTitle.className = win ? 'win' : 'lose';
  el.endMsg.textContent = msg;
  el.sKills.textContent = state.kills;
  el.sScore.textContent = state.score;
  const acc = player.shots ? Math.round((player.hits / player.shots) * 100) : 0;
  el.sAcc.textContent = acc + '%';
  const used = CFG.match.duration - state.matchLeft;
  el.sTime.textContent = `${Math.floor(used / 60)}:${String(Math.floor(used % 60)).padStart(2, '0')}`;
  el.end.classList.remove('hide');
  sfx.play(win ? 'win' : 'lose');
}

function pauseGame() {
  if (state.mode !== 'playing') return;
  state.mode = 'paused';
  state.running = false;
  input.fireHeld = false;
  input.releaseLock();
  el.pause.classList.remove('hide');
  el.pauseBtn.classList.remove('on');
}

function resumeGame() {
  if (state.mode !== 'paused') return;
  state.mode = 'playing';
  state.running = true;
  el.pause.classList.add('hide');
  el.pauseBtn.classList.add('on');
  input.reset();
  if (!input.touchMode) input.requestLock();
}

// control hints match the device
if (input.touchMode) {
  const box = document.getElementById('ctlBox');
  box.innerHTML = [
    ['العصاية', 'حركة'], ['اسحب يمين', 'تصويب'],
    ['الزرار الكبير', 'إطلاق'], ['تلقيم', 'تعبئة المخزن'],
    ['نطة', 'قفز'],
  ].map((a) => '<div><b>' + a[0] + '</b> ' + a[1] + '</div>').join('');
  const h = document.querySelector('#startScreen .hint');
  if (h) h.textContent = 'افتح الصوت من الزر اللي فوق. الأفضل بالعرض الأفقي.';
}

// ---------------------------------------------------------------- buttons
document.getElementById('btnStart').addEventListener('click', () => {
  // no fullscreen or orientation lock here: both change the viewport under the
  // page and were leaving the canvas short of the screen edge on phones.
  resize();
  startGame();
});
document.getElementById('btnResume').addEventListener('click', resumeGame);
document.getElementById('btnRestart2').addEventListener('click', startGame);
document.getElementById('btnAgain').addEventListener('click', startGame);
el.pauseBtn.addEventListener('click', () => {
  if (state.mode === 'playing') pauseGame();
});
el.snd.addEventListener('click', () => {
  sfx.setMuted(!sfx.muted);
  el.snd.textContent = sfx.muted ? '🔇' : '🔊';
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

// ---------------------------------------------------------------- loop
let last = performance.now();
let frameAcc = 0, frameCount = 0, pr = renderer.getPixelRatio();

function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000;
  last = now;
  const dt = Math.min(0.05, raw);
  renderer.info.reset();

  if (state.mode === 'playing') {
    state.time += dt;
    player.time = state.time;
    state.matchLeft -= dt;

    const look = input.sample();
    player.update(dt, look, state);

    // spawn waves
    const targetCount = Math.min(CFG.match.maxBots, CFG.match.startingBots + (state.wave - 1));
    state.spawnCd -= dt;
    if (bots.alive < targetCount && state.spawnCd <= 0) {
      bots.spawn(farSpawn());
      state.spawnCd = 1.1;
    }

    bots.update(dt, player, (dmg, fromPos) => {
      player.takeDamage(dmg, fromPos);
    });

    fx.update(dt);
    hud.setTimer(state.matchLeft);
    el.cross.style.transform = `translate(-50%,-50%) scale(${(1 + player.spread * 5.5).toFixed(2)})`;

    if (state.matchLeft <= 0) {
      if (state.kills >= CFG.match.killTarget) endGame(true, 'خلص الوقت وعندك ' + state.kills + ' قتلة. تمام.');
      else endGame(false, 'خلص الوقت. محتاج ' + CFG.match.killTarget + ' قتلة وعندك ' + state.kills + '.');
    } else if (state.kills >= CFG.match.killTarget) {
      endGame(true, 'وصلت ' + CFG.match.killTarget + ' قتلة قبل ما الوقت يخلص. شغل نضيف.');
    } else if (!player.alive) {
      endGame(false, 'اتقتلت. جرّب تاني وخلّي بالك من اللي جاي من ورا.');
    }
  } else {
    // idle scene still renders (menu backdrop)
    fx.update(dt);
    if (state.mode === 'menu') {
      const t = now * 0.00008;
      camera.position.set(Math.cos(t) * 26, 11, Math.sin(t) * 26);
      camera.lookAt(0, 2.4, 0);
    }
  }

  world.sky.position.copy(camera.position);
  renderer.clear(true, true, true);
  renderer.render(scene, camera);
  if (state.mode === 'playing' && player.alive) {
    renderer.clearDepth();
    renderer.render(player.viewScene, player.viewCam);
  }

  // adaptive resolution
  frameAcc += raw; frameCount++;
  if (frameCount >= 70) {
    const avg = frameAcc / frameCount;
    if (avg > 0.024 && pr > CFG.render.minPixelRatio) {
      pr = Math.max(CFG.render.minPixelRatio, pr - 0.12);
      renderer.setPixelRatio(pr);
      resize();
    } else if (avg < 0.0145 && pr < Math.min(devicePixelRatio, CFG.render.maxPixelRatio) - 0.05) {
      pr = Math.min(Math.min(devicePixelRatio, CFG.render.maxPixelRatio), pr + 0.08);
      renderer.setPixelRatio(pr);
      resize();
    }
    frameAcc = 0; frameCount = 0;
  }
}

resize();
requestAnimationFrame(loop);
setTimeout(() => el.loading.classList.add('hide'), 350);

// expose a tiny debug handle for automated checks
window.__game = { state, player, bots, world, camera, renderer, scene, fx, input, hud, THREE };
