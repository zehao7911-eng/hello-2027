import * as THREE from '../vendor/three.module.min.js';
import { createNewYearTextures } from './textures.js?v=3';
import { FestivePostFX } from './postfx.js?v=3';
import { FestiveAudio } from './audio.js?v=3';
import { CelebrationTerrace } from './terrace.js?v=3';
import { StarPinata } from './pinata.js?v=3';

const FORTUNES = [
  { ico: '⭐', title: '2027 GOLDEN MAGNET', charm: '🍀 WEALTH', wish: 'Unexpected breakthroughs & golden opportunities find you effortlessly in 2027!' },
  { ico: '🔥', title: '2027 TRAILBLAZER', charm: '⚡ BOLD', wish: 'Every bold leap you take this year lands in fireworks and standing ovations!' },
  { ico: '🎉', title: '2027 PARTY ICON', charm: '💖 JOY', wish: 'Unforgettable trips, laughter & lifelong friendships light up every single season!' },
  { ico: '🚀', title: '2027 DREAM CHASER', charm: '🌟 RISE', wish: 'Your biggest 2026 wish finally comes true faster than you ever imagined!' },
  { ico: '👑', title: '2027 LUCKY ROYALTY', charm: '💎 MAGIC', wish: 'Green lights, perfect timing & sweet surprises follow you all through 2027!' },
  { ico: '🌈', title: '2027 RADIANT SPARK', charm: '☀️ GLOW', wish: 'Fresh energy, calm confidence & vibrant creative wins bloom around you!' },
];

const SAVE_KEY = 'hello2027_v3_album';
function loadAlbum() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    return {
      best: Number(raw.best) || 0,
      unlocked: Array.isArray(raw.unlocked) ? raw.unlocked.filter((i) => Number.isInteger(i) && i >= 0 && i < FORTUNES.length) : [],
    };
  } catch {
    return { best: 0, unlocked: [] };
  }
}
function saveAlbum(data) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch {}
}

const stageEl = document.getElementById('portrait-stage');
const glCanvas = document.getElementById('gl-canvas');
const fxCanvas = document.getElementById('fx-canvas');
const fxCtx = fxCanvas.getContext('2d');

const eraPill = document.getElementById('era-pill');
const eraIco = document.getElementById('era-ico');
const eraLabel = document.getElementById('era-label');
const scorePill = document.getElementById('score-pill');
const scoreVal = document.getElementById('score-val');
const comboTag = document.getElementById('combo-tag');
const soundBtn = document.getElementById('sound-btn');
const countdownBar = document.getElementById('countdown-bar');
const cdFill = document.getElementById('cd-fill');
const cdPct = document.getElementById('cd-pct');
const rewardLayer = document.getElementById('reward-layer');
const calloutEl = document.getElementById('callout');
const coachText = document.getElementById('coach-text');
const feverBtn = document.getElementById('fever-btn');
const fbFill = document.getElementById('fb-fill');
const fbText = document.getElementById('fb-text');
const resultPanel = document.getElementById('result-panel');
const resultStars = [...document.querySelectorAll('.res-star')];
const albumBadge = document.getElementById('album-badge');
const fortuneIco = document.getElementById('fortune-ico');
const fortuneArchetype = document.getElementById('fortune-archetype');
const fortuneCharm = document.getElementById('fortune-charm');
const newTag = document.getElementById('new-tag');
const fortuneWish = document.getElementById('fortune-wish');
const resScore = document.getElementById('res-score');
const resBest = document.getElementById('res-best');
const resCombo = document.getElementById('res-combo');
const replayBtn = document.getElementById('replay-btn');

// -------- THREE.JS SETUP --------
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#286cd0');

const camera = new THREE.PerspectiveCamera(44, 9 / 16, 0.1, 110);
const tex = createNewYearTextures(renderer);
const audio = new FestiveAudio();
const terrace = new CelebrationTerrace(scene, tex);
const pinata = new StarPinata(terrace.root, tex, terrace);
const postfx = new FestivePostFX(renderer, 390, 694);
const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

// -------- CAMERA & GAME STATE --------
const cam = {
  dist: 9.4,
  height: 1.55,
  shake: 0,
  zoom: 0,
};

const album = loadAlbum();
const ORB_CYCLE = ['lucky', 'fever', 'popper'];

const state = {
  phase: 'play',         // 'play' | 'finale' | 'celebrate'
  progress: 0,
  countdownStep: 3,
  score: 0,
  displayScore: 0,
  combo: 0,
  maxCombo: 0,
  comboTimer: 0,
  feverTimer: 0,         // > 0 activates Rainbow Slash Trail + All-Crits FEVER FRENZY!
  hits: 0,
  crits: 0,
  bonusCatches: 0,
  orbSeq: 0,
  skyTapCount: 0,
  feverCharge: 0,
  hitStop: 0,
  fx: { gold: 0, pink: 0, flash: 0 },
  pointer: { down: false, id: null, lastHitAt: 0, lx: 0, ly: 0 },
  resultAnim: { active: false, cur: 0, target: 0 },
  finaleFw: { left: 0, timer: 0 },
  timers: [],
};

const tmpV = new THREE.Vector3();
const slashPts = [];
const popups = [];
const flyingStars = [];
const screenBursts = [];

let stageW = 390;
let stageH = 694;

function resize() {
  const rect = stageEl.getBoundingClientRect();
  stageW = Math.max(260, Math.round(rect.width));
  stageH = Math.max(380, Math.round(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setSize(stageW, stageH, false);
  postfx.resize(Math.round(stageW * dpr), Math.round(stageH * dpr));

  fxCanvas.width = Math.round(stageW * dpr);
  fxCanvas.height = Math.round(stageH * dpr);
  fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  camera.aspect = stageW / stageH;
  const narrow = Math.max(0, 0.56 - camera.aspect);
  cam.dist = 9.35 + narrow * 11.2;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// -------- JUICE & REWARD HELPERS --------
function worldToScreen(wx, wy, wz) {
  tmpV.set(wx, wy, wz).project(camera);
  return {
    x: (tmpV.x * 0.5 + 0.5) * stageW,
    y: (-tmpV.y * 0.5 + 0.5) * stageH,
  };
}

function addPopup(wx, wy, wz, text, color = '#ffe552', scale = 1) {
  const p = worldToScreen(wx, wy, wz);
  const padX = Math.min(stageW * 0.34, Math.max(76, text.length * 6.2 * scale));
  popups.push({
    x: Math.max(padX, Math.min(stageW - padX, p.x)),
    y: Math.max(115, Math.min(stageH - 125, p.y)),
    vy: -56,
    text,
    color,
    scale,
    life: 0,
    ttl: 1.0,
  });
}

function addScreenBurst(wx, wy, wz, color = '#ffe04d', maxR = 82) {
  const p = worldToScreen(wx, wy, wz);
  screenBursts.push({ x: p.x, y: p.y, color, maxR, t: 0 });
}

function spawnFlyingStars(wx, wy, wz, count = 10) {
  const start = worldToScreen(wx, wy, wz);
  const sRect = scorePill.getBoundingClientRect();
  const stRect = stageEl.getBoundingClientRect();
  const tx = sRect.left - stRect.left + sRect.width * 0.42;
  const ty = sRect.top - stRect.top + sRect.height * 0.5;
  for (let i = 0; i < count; i++) {
    flyingStars.push({
      x0: start.x + (Math.random() - 0.5) * 44,
      y0: start.y + (Math.random() - 0.5) * 28,
      cx: start.x + (Math.random() - 0.5) * 165,
      cy: Math.min(start.y, ty) - 42 - Math.random() * 68,
      tx,
      ty,
      t: -i * 0.032,
      dur: 0.46 + Math.random() * 0.14,
      idx: i,
    });
  }
}

function showRewardMedal(icon, title, sub, pts = '', cls = 'gold') {
  const el = document.createElement('div');
  el.className = `reward-medal ${cls}`;
  el.innerHTML =
    `<span class="rm-ico">${icon}</span>` +
    `<span class="rm-body"><span class="rm-title">${title}</span><span class="rm-sub">${sub}</span></span>` +
    (pts ? `<span class="rm-pts">${pts}</span>` : '');
  rewardLayer.appendChild(el);
  while (rewardLayer.children.length > 2) rewardLayer.removeChild(rewardLayer.firstChild);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1850);
}

let calloutTimer = null;
function showCallout(text, cls = 'gold') {
  calloutEl.textContent = text;
  calloutEl.className = cls;
  void calloutEl.offsetWidth;
  if (calloutTimer) clearTimeout(calloutTimer);
  calloutTimer = setTimeout(() => calloutEl.classList.add('hidden'), 1020);
}

function setCoach(msg) {
  if (coachText.textContent !== msg) coachText.textContent = msg;
}

function clearTimers() {
  state.timers.forEach((id) => clearTimeout(id));
  state.timers.length = 0;
}

function scheduleTimer(fn, ms) {
  const id = setTimeout(fn, ms);
  state.timers.push(id);
  return id;
}

function activateFeverFrenzy(dur = 3.5) {
  state.feverTimer = Math.max(state.feverTimer, dur);
  audio.setFever(true);
  state.fx.gold = 0.85;
  showCallout('FEVER FRENZY!!', 'gold');
  showRewardMedal('🌈', 'RAINBOW FEVER FRENZY!', 'ALL SLASHES = CRITICAL ×3!!', '', 'fever');
  setCoach('🌈 FEVER FRENZY! EVERY SWIPE IS A ×3 CRIT!!');
  updateHUD();
}

function updateHUD() {
  const pct = Math.min(100, Math.round(state.progress * 100));
  cdFill.style.width = `${pct}%`;

  const inFever = state.feverTimer > 0 && state.phase !== 'celebrate';
  countdownBar.classList.toggle('fever-frenzy', inFever);

  if (state.phase === 'celebrate') {
    cdPct.textContent = '✨ HAPPY NEW YEAR 2027!!';
    countdownBar.classList.add('finale');
    eraIco.textContent = '✨';
    eraLabel.textContent = '2027!';
    eraPill.classList.add('midnight');
  } else if (state.phase === 'finale') {
    cdPct.textContent = `⚡ FINAL COUNTDOWN: ${state.countdownStep}!!`;
    countdownBar.classList.add('finale');
    eraIco.textContent = '✨';
    eraLabel.textContent = `FINAL ${state.countdownStep}!`;
    eraPill.classList.add('midnight');
  } else if (inFever) {
    cdPct.textContent = `🌈 FEVER FRENZY! (${pct}% TO 2027)`;
    countdownBar.classList.remove('finale');
    eraIco.textContent = '🌈';
    eraLabel.textContent = 'FEVER!';
    eraPill.classList.add('midnight');
  } else {
    cdPct.textContent = `${pct}% TO 2027`;
    countdownBar.classList.remove('finale');
    eraPill.classList.remove('midnight');
    if (state.progress < 0.35) {
      eraIco.textContent = '🌅';
      eraLabel.textContent = 'BYE 2026';
    } else {
      eraIco.textContent = '🏮';
      eraLabel.textContent = 'TWILIGHT';
    }
  }

  comboTag.classList.toggle('hidden', state.combo < 2);
  if (state.combo >= 2) comboTag.textContent = `🔥 ${state.combo}×`;

  const fc = Math.min(100, Math.round(state.feverCharge));
  fbFill.style.width = `${fc}%`;
  const ready = fc >= 100 && state.phase !== 'celebrate';
  feverBtn.disabled = !ready;
  feverBtn.classList.toggle('ready', ready);
  fbText.textContent = ready ? '⚡ TAP FOR MEGA PARTY BASH!!' : `⚡ CHARGE MEGA BASH (${fc}%)`;
}

// -------- MATCH LIFECYCLE --------
function resetMatch() {
  clearTimers();
  pinata.reset();
  terrace.setCelebrationPhase(0);
  terrace.setFountains(false);
  audio.setFever(false);
  slashPts.length = 0;
  popups.length = 0;
  flyingStars.length = 0;
  screenBursts.length = 0;
  rewardLayer.innerHTML = '';
  calloutEl.classList.add('hidden');
  resultPanel.classList.add('hidden');
  scorePill.classList.remove('bump');
  resultStars.forEach((el) => el.classList.remove('lit'));
  document.getElementById('bottom-dock').classList.remove('hidden');

  state.phase = 'play';
  state.progress = 0;
  state.countdownStep = 3;
  state.score = 0;
  state.displayScore = 0;
  state.combo = 0;
  state.maxCombo = 0;
  state.comboTimer = 0;
  state.feverTimer = 0;
  state.hits = 0;
  state.crits = 0;
  state.bonusCatches = 0;
  state.orbSeq = 0;
  state.skyTapCount = 0;
  state.feverCharge = 0;
  state.hitStop = 0;
  state.fx = { gold: 0, pink: 0, flash: 0 };
  state.resultAnim.active = false;
  state.finaleFw.left = 0;
  cam.zoom = 0;
  cam.shake = 0;

  scoreVal.textContent = '0';
  audio.setEnergy(0);
  updateHUD();
  setCoach('SWIPE OR TAP THE 2026 PIÑATA TO UNLOCK 2027!');
}

function trigger2027GrandFinale() {
  state.phase = 'celebrate';
  state.progress = 1.0;
  state.feverTimer = 0;
  state.hitStop = 0.075;
  state.fx.flash = 0.94;
  state.fx.gold = 1.0;
  cam.shake = 0.74;
  cam.zoom = 0.65;

  terrace.setCelebrationPhase(1.0);
  terrace.setFountains(true);
  audio.setEnergy(1.0);
  audio.setFever(false);
  audio.grandShatter2027();
  pinata.shatterInto2027();
  terrace.spawn2027SkyFirework();

  state.score += 2027;
  spawnFlyingStars(0, 1.5, 0, 22);
  showCallout('HAPPY 2027!!', 'gold');
  showRewardMedal('✨', 'WELCOME TO 2027!!', 'MIDNIGHT CELEBRATION BONUS', '+2027', 'gold');
  document.getElementById('bottom-dock').classList.add('hidden');
  updateHUD();

  state.finaleFw = { left: 8, timer: 0.30 };

  // Reveal Collectible 2027 Fortune Keepsake Card!
  scheduleTimer(() => {
    // Prioritize unlocking an uncollected fortune so players enjoy filling 1/6 -> 6/6!
    const missing = FORTUNES.map((_, i) => i).filter((i) => !album.unlocked.includes(i));
    const seed = (state.crits * 2 + state.bonusCatches + state.maxCombo) % FORTUNES.length;
    const fIdx = missing.length ? missing[seed % missing.length] : seed;
    const isNewUnlock = !album.unlocked.includes(fIdx);
    if (isNewUnlock) album.unlocked.push(fIdx);
    album.best = Math.max(album.best, state.score);
    saveAlbum(album);

    const fort = FORTUNES[fIdx];
    fortuneIco.textContent = fort.ico;
    fortuneArchetype.textContent = fort.title;
    fortuneCharm.textContent = fort.charm;
    fortuneWish.textContent = fort.wish;
    newTag.classList.toggle('hidden', !isNewUnlock);
    albumBadge.textContent = `${album.unlocked.length}/${FORTUNES.length} FOUND`;

    resBest.textContent = String(album.best);
    resCombo.textContent = `${Math.max(1, state.maxCombo)}×`;
    resScore.textContent = '0';
    state.resultAnim = { active: true, cur: 0, target: state.score };

    const starsEarned = (state.crits >= 2 || state.bonusCatches >= 1 || state.score >= 4500) ? 3 : (state.score >= 3000 ? 2 : 1);
    resultStars.forEach((el) => el.classList.remove('lit'));
    resultPanel.classList.remove('hidden');

    for (let i = 0; i < starsEarned; i++) {
      scheduleTimer(() => {
        resultStars[i].classList.add('lit');
        audio.starStamp(i);
      }, 240 + i * 240);
    }
  }, 1220);
}

// -------- SLASH & 3-TYPE BONUS ORB HIT RESOLUTION --------
function hitPinata(swipeX, swipeY, pointerScreenX, pointerScreenY, forceCrit = false) {
  if (state.phase === 'celebrate') return;

  const center = pinata.getWorldCenter();
  const sweetW = pinata.getSweetSpotWorldPos();
  const sweetS = worldToScreen(sweetW.x, sweetW.y, sweetW.z);
  const distToSweet = Math.hypot(pointerScreenX - sweetS.x, pointerScreenY - sweetS.y);
  const isCrit = forceCrit || state.feverTimer > 0 || distToSweet < 58;

  state.hits++;
  state.combo++;
  state.maxCombo = Math.max(state.maxCombo, state.combo);
  state.comboTimer = 1.7;
  if (isCrit) state.crits++;

  const dirLen = Math.hypot(swipeX, swipeY) || 1;
  const dx = swipeX / dirLen;
  const dy = swipeY / dirLen;

  if (state.phase === 'finale') {
    state.countdownStep--;
    state.progress = Math.min(1.0, 0.85 + (3 - state.countdownStep) * 0.05);
    pinata.applySlashImpact(dx, dy, true, 0.055);
    terrace.spawnHitBurst(center, true, { x: dx, y: dy });
    addScreenBurst(center.x, center.y, center.z, '#ffe04d', 98);
    cam.shake = 0.44;
    cam.zoom = 0.86;
    state.hitStop = 0.048;
    state.fx.gold = 0.90;

    const pts = 500;
    state.score += pts;
    spawnFlyingStars(center.x, center.y, center.z, 12);
    if (state.countdownStep >= 1) {
      audio.countdownGong(state.countdownStep);
      terrace.spawnFirework((Math.random() - 0.5) * 6, 4.6, -10.5);
      audio.fireworkPop();
      showCallout(`${state.countdownStep}!!`, 'gold');
      addPopup(center.x, center.y + 0.6, center.z, `COUNTDOWN ${state.countdownStep}!! +${pts}`, '#ffe458', 1.24);
      setCoach(state.countdownStep === 1 ? '⚡ ONE FINAL SMASH INTO 2027!!' : `⚡ KEEP SMASHING — ${state.countdownStep} HITS LEFT!!`);
      updateHUD();
      return;
    }
    trigger2027GrandFinale();
    return;
  }

  const dmg = isCrit ? 0.085 : 0.055;
  state.progress = Math.min(0.86, state.progress + dmg);
  state.feverCharge = Math.min(100, state.feverCharge + (isCrit ? 26 : 15));

  pinata.applySlashImpact(dx, dy, isCrit, dmg);
  terrace.setCelebrationPhase(state.progress * 0.85);
  audio.setEnergy(state.progress);
  audio.pinataHit(state.combo, isCrit);
  terrace.spawnHitBurst(center, isCrit, { x: dx, y: dy });
  addScreenBurst(center.x, center.y, center.z, isCrit ? '#ffe04d' : '#ff729a', isCrit ? 92 : 58);

  state.hitStop = isCrit ? 0.042 : 0.022;
  cam.shake = Math.max(cam.shake, isCrit ? 0.34 : 0.16);
  cam.zoom = Math.max(cam.zoom, isCrit ? 0.62 : 0.25);

  const pts = (isCrit ? 350 : 120) + Math.min(240, state.combo * 16);
  state.score += pts;
  spawnFlyingStars(center.x, center.y, center.z, isCrit ? 12 : 5);
  addPopup(center.x + (Math.random() - 0.5) * 0.5, center.y + 0.5, center.z, isCrit ? `★ CRIT ×3! +${pts}` : `+${pts}`, isCrit ? '#ffe458' : '#ffffff', isCrit ? 1.22 : 1.0);

  if (state.combo === 10 && state.feverTimer <= 0) {
    activateFeverFrenzy(3.5);
  } else if (isCrit && state.feverTimer <= 0) {
    state.fx.gold = 0.72;
    terrace.spawnFirework((Math.random() - 0.5) * 6.5, 4.4 + Math.random(), -10.5);
    audio.fireworkPop();
    showCallout('PERFECT CRIT!!', 'gold');
    showRewardMedal('⭐', 'GOLDEN SWEET-SPOT!', 'FIREWORK + CANDY FOUNTAIN', `+${pts}`, 'gold');
  } else if (state.combo === 5) {
    state.fx.pink = 0.68;
    showCallout('5× COMBO!!', 'pink');
    showRewardMedal('🔥', '5× PARTY STREAK!', 'SKY SHIFTING TO TWILIGHT', `+${pts}`, 'fever');
  }

  // Eject cycling Bonus Drops ('lucky' | 'fever' | 'popper') every 3rd–4th hit!
  if (state.hits % 3 === 0 && state.progress < 0.78) {
    const kind = ORB_CYCLE[state.orbSeq % ORB_CYCLE.length];
    state.orbSeq++;
    pinata.spawnBonusOrb(kind);
    if (kind === 'fever') setCoach('⭐ SLASH THE GOLDEN FEVER STAR FOR ALL-CRITS!');
    else if (kind === 'popper') setCoach('🎉 SLASH THE PARTY POPPER FOR 3× FIREWORKS!');
    else setCoach('🧧 SLASH THE FLYING 2027 LUCKY ORB FOR +500!');
  } else if (state.progress >= 0.85) {
    state.phase = 'finale';
    state.countdownStep = 3;
    terrace.setCelebrationPhase(0.92);
    audio.countdownGong(3);
    showCallout('FINAL 3 · 2 · 1!!', 'gold');
    showRewardMedal('✨', 'MIDNIGHT COUNTDOWN!', 'SMASH 3 TIMES TO SHATTER 2026', '', 'fever');
    setCoach('⚡ FINAL COUNTDOWN — SMASH 3 TIMES INTO 2027!!');
  } else if (state.progress > 0.35 && state.feverTimer <= 0) {
    setCoach('AIM FOR THE ORBITING GOLD RING FOR ×3 CRIT!');
  }

  updateHUD();
}

function catchBonusOrb(orb) {
  const res = pinata.popBonusOrb(orb);
  if (!res) return;
  const { pos, kind } = res;

  state.bonusCatches++;
  state.combo++;
  state.maxCombo = Math.max(state.maxCombo, state.combo);
  state.comboTimer = 2.0;
  state.hitStop = 0.048;
  cam.shake = 0.32;
  audio.bonusCatch(kind);
  terrace.spawnHitBurst(pos, true);

  if (kind === 'fever') {
    const pts = 800;
    state.score += pts;
    state.feverCharge = Math.min(100, state.feverCharge + 30);
    terrace.spawnFirework(pos.x * 1.4, 4.9, -10.5, 1);
    addScreenBurst(pos.x, pos.y, pos.z, '#ffe452', 100);
    spawnFlyingStars(pos.x, pos.y, pos.z, 16);
    addPopup(pos.x, pos.y + 0.4, pos.z, '⭐ FEVER STAR! +800', '#ffe458', 1.26);
    activateFeverFrenzy(3.8);
  } else if (kind === 'popper') {
    const pts = 650;
    state.score += pts;
    state.progress = Math.min(0.84, state.progress + 0.10);
    state.feverCharge = Math.min(100, state.feverCharge + 28);
    state.fx.pink = 0.85;
    [-2.8, 0, 2.8].forEach((fx, i) => {
      scheduleTimer(() => {
        terrace.spawnFirework(fx, 4.4 + i * 0.4, -10.5, i);
        audio.fireworkPop();
      }, i * 140);
    });
    addScreenBurst(pos.x, pos.y, pos.z, '#38f4e8', 100);
    spawnFlyingStars(pos.x, pos.y, pos.z, 15);
    addPopup(pos.x, pos.y + 0.4, pos.z, '🎉 PARTY POPPER! +650', '#78faff', 1.24);
    showCallout('TRIPLE POP!!', 'cyan');
    showRewardMedal('🎉', 'PARTY POPPER BLAST!', '3× AERIAL FIREWORKS + BOOST', '+650', 'popper');
  } else {
    const pts = 500;
    state.score += pts;
    state.feverCharge = Math.min(100, state.feverCharge + 36);
    state.progress = Math.min(0.84, state.progress + 0.08);
    state.fx.gold = 0.85;
    terrace.spawnFirework(pos.x * 1.4, 4.8, -10.5, 2);
    addScreenBurst(pos.x, pos.y, pos.z, '#ff5c7a', 96);
    spawnFlyingStars(pos.x, pos.y, pos.z, 14);
    addPopup(pos.x, pos.y + 0.4, pos.z, '🧧 LUCKY CATCH! +500', '#ffe458', 1.24);
    showCallout('LUCKY CATCH!!', 'gold');
    showRewardMedal('🧧', '2027 LUCKY BONUS!', '+36% MEGA BASH CHARGE', '+500', 'lucky');
  }
  updateHUD();
}

// -------- POINTER SWIPE / TAP / MULTI-STYLE POST-FINALE FIREWORKS --------
function screenToNdc(cx, cy) {
  const r = stageEl.getBoundingClientRect();
  ndc.x = ((cx - r.left) / r.width) * 2 - 1;
  ndc.y = -((cy - r.top) / r.height) * 2 + 1;
  return { sx: cx - r.left, sy: cy - r.top };
}

function probeHit(cx, cy, dx, dy, isTap = false) {
  const { sx, sy } = screenToNdc(cx, cy);
  raycaster.setFromCamera(ndc, camera);

  const orbMeshes = pinata.getBonusOrbMeshes();
  if (orbMeshes.length) {
    const oHits = raycaster.intersectObjects(orbMeshes, false);
    if (oHits.length) {
      catchBonusOrb(oHits[0].object.userData.bonusOrb);
      return true;
    }
  }

  const now = performance.now();
  if (now - state.pointer.lastHitAt < 140) return false;
  const cW = pinata.getWorldCenter();
  const cS = worldToScreen(cW.x, cW.y, cW.z);
  if (Math.hypot(sx - cS.x, sy - cS.y) < 110) {
    state.pointer.lastHitAt = now;
    hitPinata(isTap ? (Math.random() < 0.5 ? -1 : 1) : dx, isTap ? -0.6 : dy, sx, sy, false);
    return true;
  }
  return false;
}

stageEl.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  audio.ensure();
  audio.startMusic();
  const { sx, sy } = screenToNdc(e.clientX, e.clientY);

  // Interactive Multi-Style New Year Sky Fireworks during Finale!
  if (state.phase === 'celebrate') {
    state.skyTapCount++;
    const fx = ndc.x * 4.5;
    const fy = Math.max(2.0, ndc.y * 4.2 + 2.8);
    if (state.skyTapCount % 4 === 0) {
      terrace.spawn2027SkyFirework();
    } else {
      terrace.spawnFirework(fx, fy, -10.5, state.skyTapCount % 3);
    }
    audio.fireworkPop();
    addScreenBurst(fx, fy, -10.5, '#ffe458', 72);
    return;
  }

  state.pointer.down = true;
  state.pointer.id = e.pointerId;
  state.pointer.lx = e.clientX;
  state.pointer.ly = e.clientY;
  stageEl.setPointerCapture?.(e.pointerId);
  slashPts.push({ x: sx, y: sy, life: 0.26 });

  probeHit(e.clientX, e.clientY, (Math.random() < 0.5 ? -1 : 1), -0.4, true);
});

stageEl.addEventListener('pointermove', (e) => {
  if (!state.pointer.down || e.pointerId !== state.pointer.id || state.phase === 'celebrate') return;
  const dx = e.clientX - state.pointer.lx;
  const dy = e.clientY - state.pointer.ly;
  const speed = Math.hypot(dx, dy);
  if (speed < 4) return;
  state.pointer.lx = e.clientX;
  state.pointer.ly = e.clientY;

  const { sx, sy } = screenToNdc(e.clientX, e.clientY);
  slashPts.push({ x: sx, y: sy, life: 0.26 });
  if (slashPts.length > 24) slashPts.shift();
  if (speed > 26 && Math.random() < 0.25) audio.slashWhoosh();

  probeHit(e.clientX, e.clientY, dx, dy, false);
});

function endPointer(e) {
  if (e && state.pointer.id !== null && e.pointerId !== state.pointer.id) return;
  state.pointer.down = false;
  state.pointer.id = null;
}
stageEl.addEventListener('pointerup', endPointer);
stageEl.addEventListener('pointercancel', endPointer);

feverBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (state.feverCharge < 100 || state.phase === 'celebrate') return;
  audio.ensure();
  state.feverCharge = 0;
  showCallout('MEGA BASH!!', 'gold');
  showRewardMedal('⚡', 'TRIPLE WHIRLWIND BASH!', '3× INSTANT CRIT SLASHES', '+1050', 'fever');
  [0, 140, 280].forEach((ms, i) => {
    scheduleTimer(() => {
      if (state.phase === 'celebrate') return;
      const c = pinata.getWorldCenter();
      const s = worldToScreen(c.x, c.y, c.z);
      hitPinata(i % 2 === 0 ? 1.5 : -1.5, -0.5, s.x, s.y, true);
    }, ms);
  });
});

soundBtn.addEventListener('click', () => {
  audio.ensure();
  const muted = audio.toggleMute();
  soundBtn.innerHTML = muted
    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>'
    : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>';
  soundBtn.setAttribute('aria-pressed', String(!muted));
});

replayBtn.addEventListener('click', () => {
  audio.ensure();
  resetMatch();
});

// -------- 2D LUMINOUS GOLDEN / RAINBOW SLASH TRAIL & REWARD FX --------
function draw2DOverlay(dt) {
  fxCtx.clearRect(0, 0, stageW, stageH);

  for (let i = slashPts.length - 1; i >= 0; i--) {
    slashPts[i].life -= dt;
    if (slashPts[i].life <= 0) slashPts.splice(i, 1);
  }
  if (slashPts.length >= 2) {
    const isFever = state.feverTimer > 0;
    fxCtx.save();
    fxCtx.lineCap = 'round';
    fxCtx.lineJoin = 'round';
    for (let i = 1; i < slashPts.length; i++) {
      const a = slashPts[i - 1], b = slashPts[i];
      const frac = i / slashPts.length;
      const alpha = Math.min(1, b.life * 4.5);
      if (isFever) {
        const hue = (performance.now() * 0.45 + i * 24) % 360;
        fxCtx.strokeStyle = `hsla(${hue}, 96%, 62%, ${alpha * 0.95})`;
        fxCtx.lineWidth = 4 + frac * 14;
      } else {
        fxCtx.strokeStyle = `rgba(255, 224, 72, ${alpha * 0.92})`;
        fxCtx.lineWidth = 3 + frac * 11;
      }
      fxCtx.beginPath();
      fxCtx.moveTo(a.x, a.y);
      fxCtx.lineTo(b.x, b.y);
      fxCtx.stroke();

      fxCtx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      fxCtx.lineWidth = 1.5 + frac * 4.8;
      fxCtx.beginPath();
      fxCtx.moveTo(a.x, a.y);
      fxCtx.lineTo(b.x, b.y);
      fxCtx.stroke();
    }
    fxCtx.restore();
  }

  for (let i = screenBursts.length - 1; i >= 0; i--) {
    const b = screenBursts[i];
    b.t += dt * 2.6;
    if (b.t >= 1) { screenBursts.splice(i, 1); continue; }
    const ease = 1 - Math.pow(1 - b.t, 3);
    fxCtx.save();
    fxCtx.globalAlpha = (1 - b.t) * 0.85;
    fxCtx.strokeStyle = b.color;
    fxCtx.lineWidth = (1 - b.t) * 7 + 1.5;
    fxCtx.beginPath();
    fxCtx.arc(b.x, b.y, 10 + ease * b.maxR, 0, Math.PI * 2);
    fxCtx.stroke();
    fxCtx.restore();
  }

  for (let i = flyingStars.length - 1; i >= 0; i--) {
    const s = flyingStars[i];
    s.t += dt / s.dur;
    if (s.t < 0) continue;
    if (s.t >= 1) {
      flyingStars.splice(i, 1);
      audio.coinTick(s.idx);
      scorePill.classList.remove('bump');
      void scorePill.offsetWidth;
      scorePill.classList.add('bump');
      clearTimeout(scorePill._bt);
      scorePill._bt = setTimeout(() => scorePill.classList.remove('bump'), 230);
      continue;
    }
    const u = 1 - s.t;
    const x = u * u * s.x0 + 2 * u * s.t * s.cx + s.t * s.t * s.tx;
    const y = u * u * s.y0 + 2 * u * s.t * s.cy + s.t * s.t * s.ty;
    fxCtx.save();
    fxCtx.translate(x, y);
    fxCtx.rotate(s.t * 7);
    const sc = 0.85 + Math.sin(s.t * Math.PI) * 0.42;
    fxCtx.scale(sc, sc);
    fxCtx.fillStyle = '#ffe24d';
    fxCtx.strokeStyle = '#162844';
    fxCtx.lineWidth = 2.2;
    fxCtx.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? 9 : 4.2;
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
      if (k === 0) fxCtx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else fxCtx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    fxCtx.closePath();
    fxCtx.fill();
    fxCtx.stroke();
    fxCtx.restore();
  }

  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.life += dt;
    if (p.life >= p.ttl) { popups.splice(i, 1); continue; }
    const k = p.life / p.ttl;
    p.y += p.vy * dt * (1 - k * 0.55);
    const alpha = k > 0.72 ? (1 - k) / 0.28 : 1;
    const pop = k < 0.16 ? 0.68 + (k / 0.16) * 0.44 : 1.0;

    fxCtx.save();
    fxCtx.globalAlpha = Math.max(0, alpha);
    fxCtx.font = `900 ${Math.round(18 * p.scale * pop)}px "Trebuchet MS", system-ui, sans-serif`;
    fxCtx.textAlign = 'center';
    fxCtx.lineJoin = 'round';
    fxCtx.lineWidth = 5.5;
    fxCtx.strokeStyle = 'rgba(18, 36, 66, 0.96)';
    fxCtx.strokeText(p.text, p.x, p.y);
    fxCtx.fillStyle = p.color;
    fxCtx.fillText(p.text, p.x, p.y);
    fxCtx.restore();
  }
}

// -------- MAIN 60 FPS RENDER LOOP --------
let lastTime = performance.now();
let totalTime = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state.hitStop > 0) {
    state.hitStop = Math.max(0, state.hitStop - rawDt);
    postfx.render(scene, camera, state.fx, reducedMotion);
    draw2DOverlay(rawDt * 0.25);
    return;
  }

  const dt = rawDt;
  totalTime += dt;

  state.fx.gold = Math.max(0, state.fx.gold - dt * 1.15);
  state.fx.pink = Math.max(0, state.fx.pink - dt * 1.35);
  state.fx.flash = Math.max(0, state.fx.flash - dt * 2.4);
  cam.shake = Math.max(0, cam.shake - dt * 1.85);
  cam.zoom = Math.max(0, cam.zoom - dt * 1.8);

  if (state.feverTimer > 0 && state.phase !== 'celebrate') {
    state.feverTimer = Math.max(0, state.feverTimer - dt);
    if (state.feverTimer === 0) {
      audio.setFever(false);
      updateHUD();
    }
  }

  if (state.comboTimer > 0 && state.phase !== 'celebrate') {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
      updateHUD();
    }
  }

  if (state.displayScore < state.score) {
    state.displayScore = Math.min(state.score, state.displayScore + Math.max(18, Math.ceil((state.score - state.displayScore) * dt * 14)));
    scoreVal.textContent = String(state.displayScore);
  }

  if (state.resultAnim.active) {
    const r = state.resultAnim;
    r.cur = Math.min(r.target, r.cur + Math.max(36, Math.ceil((r.target - r.cur) * dt * 7.5)));
    resScore.textContent = String(r.cur);
    if (r.cur >= r.target) r.active = false;
  }

  if (state.finaleFw.left > 0) {
    state.finaleFw.timer -= dt;
    if (state.finaleFw.timer <= 0) {
      state.finaleFw.left--;
      state.finaleFw.timer = 0.52;
      terrace.spawnFirework((Math.random() - 0.5) * 6.8, 3.6 + Math.random() * 2.2, -10.8, state.finaleFw.left % 3);
      if (state.finaleFw.left === 2) terrace.spawn2027SkyFirework();
    }
  }

  pinata.update(dt);
  terrace.update(dt, camera);

  const targetLookY = state.phase === 'celebrate' ? 0.35 : 1.35;
  const effDist = cam.dist - cam.zoom * 0.85 + (state.phase === 'celebrate' ? 0.85 : 0);
  const sx = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 0.44 : 0;
  const sy = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 0.34 : 0;
  camera.position.set(
    Math.sin(totalTime * 0.35) * 0.18 + sx,
    cam.height + (state.phase === 'celebrate' ? 0.2 : 0) + sy,
    effDist
  );
  camera.lookAt(0, targetLookY, 0);

  postfx.render(scene, camera, state.fx, reducedMotion);
  draw2DOverlay(dt);
}

resetMatch();
requestAnimationFrame(tick);
