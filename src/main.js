import * as THREE from 'three';
import './style.css';
import { CartoonWorld } from './world.js';
import { CartoonBird } from './bird.js';
import { PipeManager } from './pipes.js';
import { CartoonParticles } from './particles.js';
import { CartoonAudio } from './audio.js';

// ============ PHYSICS & GAME CONSTANTS ============
const GRAVITY = 28.5;
const FLAP_VELOCITY = 10.6;
const MAX_FALL_SPEED = -17.5;
const BASE_FORWARD_SPEED = 16.5;
const MAX_FORWARD_SPEED = 24.0;
const GROUND_Y = 0.72;
const CEILING_Y = 20.0;
const START_Y = 8.2;
const STORAGE_KEY = 'flappy-ellie-3d-best';

const CAMERA_MODES = ['3rd', '1st', 'side'];
const DEFAULT_CAMERA = '3rd';
const CAMERA_LABELS = {
  '3rd': '3RD',
  '1st': '1ST',
  side: 'SIDE',
};

// ============ DOM ELEMENTS ============
const canvas = document.getElementById('game-canvas');
const touchScreen = window.matchMedia('(pointer: coarse)').matches;
const hudEl = document.getElementById('hud');
const hudScoreEl = document.getElementById('hud-score');
const hudBestEl = document.getElementById('hud-best');
const scoreToastEl = document.getElementById('score-toast');
const reticleEl = document.getElementById('reticle');
const startScreenEl = document.getElementById('start-screen');
const gameoverScreenEl = document.getElementById('gameover-screen');
const finalScoreEl = document.getElementById('final-score');
const finalBestEl = document.getElementById('final-best');
const newBestBannerEl = document.getElementById('new-best-banner');
const medalBadgeEl = document.getElementById('medal-badge');
const medalIconEl = document.getElementById('medal-icon');
const medalTitleEl = document.getElementById('medal-title');
const medalSubEl = document.getElementById('medal-sub');
const flashOverlayEl = document.getElementById('flash-overlay');
const btnPlay = document.getElementById('btn-play');
const btnRestart = document.getElementById('btn-restart');
const btnMute = document.getElementById('btn-mute');
const muteIconEl = document.getElementById('mute-icon');
const btnCamera = document.getElementById('btn-camera');
const cameraLabelEl = document.getElementById('camera-label');
// Share the same controls and camera state on both menus.
btnRestart.before(startScreenEl.querySelector('.view-selector').cloneNode(true));
const viewPills = document.querySelectorAll('.view-pill');

// ============ THREE.JS SETUP ============
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9be2ff, 48, 175);

const camera = new THREE.PerspectiveCamera(
  72,
  window.innerWidth / window.innerHeight,
  0.1,
  360
);
scene.add(camera);

// ============ GAME MODULES ============
// Render Ellie once for the menu using the same model and WebGL context as the game.
function drawPortrait(bird) {
  const portrait = document.getElementById('ellie-portrait');
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0xfff9e6);
  const lens = new THREE.OrthographicCamera(-1.5, 1.5, 0.8, -0.8, 0.1, 10);
  lens.position.set(1.12, 0.85, -5);
  lens.lookAt(0, 0.025, 0);
  const key = new THREE.DirectionalLight(0xfff4eb, 1.65);
  key.position.set(-3, 6, -3);
  studio.add(new THREE.HemisphereLight(0xfffaff, 0xad9bd4, 1.15), key, bird.bodyGroup);
  bird.update(0, 0.2, 0, true);
  bird.bodyGroup.rotation.z = 0.12;
  renderer.setSize(portrait.width, portrait.height, false);
  renderer.render(studio, lens);
  portrait.getContext('2d').drawImage(canvas, 0, 0);
}

const bird = new CartoonBird();
drawPortrait(bird);
const world = new CartoonWorld(scene);
if (touchScreen) world.dirLight.shadow.mapSize.set(1024, 1024);
camera.add(bird.fpRig);
scene.add(bird.bodyGroup);

const pipes = new PipeManager(scene);
const particles = new CartoonParticles(scene);
const audio = new CartoonAudio();

// ============ GAME STATE ============
let state = 'start'; // 'start' | 'playing' | 'gameover'
let cameraMode = DEFAULT_CAMERA;
let score = 0;
let bestScore = 0;
try {
  bestScore = Number(localStorage.getItem(STORAGE_KEY)) || 0;
} catch {
  // Storage may be blocked in a private or embedded browser.
}
let playerY = START_Y;
let playerZ = 0;
let velocityY = 0;
let cameraPitch = 0;
let cameraRoll = 0;
let shakeAmount = 0;
let gameOverCooldown = 0;
let elapsed = 0;

hudBestEl.textContent = String(bestScore);

// ============ RESPONSIVE VIEWPORT FRAMING ============
function getViewportProfile() {
  const aspect = camera.aspect;
  const isPortrait = aspect < 0.85;
  const isUltraWide = aspect > 2.0; // Landscape iPhone / Duo spanning
  return { isPortrait, isUltraWide };
}

function getBaseFov() {
  const { isPortrait, isUltraWide } = getViewportProfile();
  if (cameraMode === 'side') {
    return isPortrait ? 58 : 48;
  }
  if (cameraMode === '1st') {
    return isPortrait ? 84 : isUltraWide ? 68 : 74;
  }
  // 3rd person default
  return isPortrait ? 78 : isUltraWide ? 62 : 68;
}

function setCameraMode(mode, playSound = true) {
  cameraMode = mode;
  bird.setCameraMode(mode);
  cameraLabelEl.textContent = CAMERA_LABELS[mode];
  reticleEl.classList.toggle('hidden', mode !== '1st');

  viewPills.forEach((pill) => {
    const selected = pill.dataset.view === mode;
    pill.classList.toggle('active', selected);
    pill.setAttribute('aria-pressed', String(selected));
  });

  if (playSound) audio.playClick();
}

function cycleCameraMode() {
  const idx = CAMERA_MODES.indexOf(cameraMode);
  const next = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length];
  setCameraMode(next, true);
}

// Initialize default 3rd-person mode silently
setCameraMode(DEFAULT_CAMERA, false);

// ============ HELPERS ============
function triggerFlash() {
  flashOverlayEl.classList.add('flash');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      flashOverlayEl.classList.remove('flash');
    });
  });
}

function showScoreToast(text) {
  scoreToastEl.textContent = text;
  scoreToastEl.classList.remove('show');
  void scoreToastEl.offsetWidth;
  scoreToastEl.classList.add('show');
}

function updateMedalUI(finalScore) {
  medalBadgeEl.className = 'medal';
  if (finalScore >= 50) {
    medalBadgeEl.classList.add('medal-platinum');
    medalIconEl.textContent = '👑';
    medalTitleEl.textContent = 'Sky Legend!';
    medalSubEl.textContent = 'Platinum Wings Unlocked';
  } else if (finalScore >= 30) {
    medalBadgeEl.classList.add('medal-gold');
    medalIconEl.textContent = '🥇';
    medalTitleEl.textContent = 'Golden Flyer!';
    medalSubEl.textContent = 'Reach 50 for Platinum';
  } else if (finalScore >= 15) {
    medalBadgeEl.classList.add('medal-silver');
    medalIconEl.textContent = '🥈';
    medalTitleEl.textContent = 'Silver Glider!';
    medalSubEl.textContent = 'Reach 30 for Gold';
  } else if (finalScore >= 5) {
    medalBadgeEl.classList.add('medal-bronze');
    medalIconEl.textContent = '🥉';
    medalTitleEl.textContent = 'Bronze Flapper!';
    medalSubEl.textContent = 'Reach 15 for Silver';
  } else {
    medalBadgeEl.classList.add('medal-none');
    medalIconEl.textContent = '🪶';
    medalTitleEl.textContent = 'Keep Flapping!';
    medalSubEl.textContent = 'Reach 5 for Bronze';
  }
}

function startGame() {
  audio.playClick();
  state = 'playing';
  score = 0;
  playerY = START_Y;
  playerZ = 0;
  velocityY = 0;
  cameraPitch = 0;
  cameraRoll = 0;
  shakeAmount = 0;

  bird.setExploded(false);
  world.reset();
  pipes.reset();
  particles.clear();

  hudScoreEl.textContent = '0';
  hudBestEl.textContent = String(bestScore);
  startScreenEl.classList.add('hidden');
  gameoverScreenEl.classList.add('hidden');
  hudEl.classList.remove('hidden');

  audio.startMusic();
  doFlap();
}

function doFlap() {
  if (state !== 'playing') return;
  velocityY = FLAP_VELOCITY;
  cameraRoll = (Math.random() > 0.5 ? 1 : -1) * 0.045;
  bird.triggerFlap();
  audio.playFlap();
}

function triggerGameOver() {
  if (state === 'gameover') return;
  state = 'gameover';
  gameOverCooldown = 0.55;
  shakeAmount = 0.72;

  // Bird explodes instantly in a big cartoon puff of feathers!
  bird.setExploded(true);
  particles.burstFeatherExplosion(0, playerY, playerZ);

  audio.stopMusic();
  audio.playBonk();
  triggerFlash();

  const isNewBest = score > bestScore;
  if (isNewBest) {
    bestScore = score;
    try {
      localStorage.setItem(STORAGE_KEY, String(bestScore));
    } catch {
      // Keep the session high score even when storage isn't available.
    }
  }

  finalScoreEl.textContent = String(score);
  finalBestEl.textContent = String(bestScore);
  hudBestEl.textContent = String(bestScore);
  newBestBannerEl.classList.toggle('hidden', !isNewBest);
  updateMedalUI(score);

  // Let the player enjoy the feather puff explosion before showing the Game Over card
  setTimeout(() => {
    if (state === 'gameover') {
      gameoverScreenEl.classList.remove('hidden');
    }
  }, 620);
}

function toggleMute() {
  const muted = audio.toggleMute();
  muteIconEl.textContent = muted ? '🔇' : '🔊';
  if (!muted && state === 'playing') {
    audio.startMusic();
  }
}

// ============ INPUT HANDLERS ============
btnPlay.addEventListener('click', (e) => {
  e.stopPropagation();
  startGame();
});

btnRestart.addEventListener('click', (e) => {
  e.stopPropagation();
  startGame();
});

btnCamera.addEventListener('click', (e) => {
  e.stopPropagation();
  cycleCameraMode();
});

btnMute.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleMute();
});

viewPills.forEach((pill) => {
  pill.addEventListener('click', (e) => {
    e.stopPropagation();
    setCameraMode(pill.dataset.view, true);
  });
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;

  if (e.code === 'KeyC') {
    cycleCameraMode();
    return;
  }
  if (e.code === 'KeyM') {
    toggleMute();
    return;
  }

  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (state === 'start') {
      startGame();
    } else if (state === 'playing') {
      doFlap();
    } else if (state === 'gameover' && gameOverCooldown <= 0) {
      startGame();
    }
  }
});

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (state === 'playing') {
    doFlap();
  } else if (state === 'gameover' && gameOverCooldown <= 0) {
    startGame();
  }
});

function handleResize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;

  // On a segmented display, extend the scenery beyond the playable panel.
  const style = getComputedStyle(canvas);
  const panelWidth = parseFloat(style.getPropertyValue('--segment-width')) || w;
  const panelHeight = parseFloat(style.getPropertyValue('--segment-height')) || h;
  camera.setViewOffset(panelWidth, panelHeight, 0, 0, w, h);

  // Bound GPU work when a phone unfolds or a tablet runs at high pixel density.
  const limit = touchScreen ? Math.sqrt(1500000 / (w * h)) : 2;
  renderer.setDrawingBufferSize(w, h, Math.min(window.devicePixelRatio, 2, limit));
}

handleResize();
new ResizeObserver(handleResize).observe(canvas);
for (const axis of ['horizontal', 'vertical']) {
  window.matchMedia(`(${axis}-viewport-segments: 2)`).addEventListener('change', handleResize);
}

// ============ MAIN LOOP ============
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  elapsed += dt;

  if (state === 'start') {
    playerZ -= 10 * dt;
    playerY = START_Y + Math.sin(elapsed * 2.4) * 0.85;
    cameraPitch = Math.cos(elapsed * 2.4) * 0.08;
    cameraRoll = Math.sin(elapsed * 1.2) * 0.025;

    for (const p of pipes.pipes) {
      p.group.visible = false;
    }
    bird.update(dt, elapsed, 0, true);
  } else if (state === 'playing') {
    for (const p of pipes.pipes) {
      p.group.visible = true;
    }

    const forwardSpeed = Math.min(
      MAX_FORWARD_SPEED,
      BASE_FORWARD_SPEED + score * 0.12
    );

    playerZ -= forwardSpeed * dt;
    velocityY = Math.max(MAX_FALL_SPEED, velocityY - GRAVITY * dt);
    playerY += velocityY * dt;

    if (playerY > CEILING_Y) {
      playerY = CEILING_Y;
      velocityY = Math.min(0, velocityY);
    }

    if (playerY <= GROUND_Y) {
      playerY = GROUND_Y;
      triggerGameOver();
    }

    if (state === 'playing') {
      const { hit, scoredPipe } = pipes.checkPlayer(playerY, playerZ);
      if (scoredPipe) {
        score++;
        hudScoreEl.textContent = String(score);
        hudScoreEl.classList.remove('pop');
        void hudScoreEl.offsetWidth;
        hudScoreEl.classList.add('pop');
        setTimeout(() => hudScoreEl.classList.remove('pop'), 130);

        world.setScore(score);
        audio.playScore(score);
        // In first person the burst would spawn directly on the lens.
        if (cameraMode !== '1st') particles.burstScore(0, scoredPipe.gapY, scoredPipe.z - 0.5);

        if (score % 10 === 0) {
          showScoreToast(`★ ${score}! ★`);
        } else {
          showScoreToast('+1');
        }
      }
      if (hit) {
        triggerGameOver();
      }
    }

    const targetPitch = THREE.MathUtils.clamp(velocityY * 0.036, -0.52, 0.36);
    cameraPitch = THREE.MathUtils.lerp(cameraPitch, targetPitch, Math.min(1, dt * 10));
    cameraRoll = THREE.MathUtils.lerp(cameraRoll, 0, Math.min(1, dt * 6));

    const baseFov = getBaseFov();
    const fovBoost =
      cameraMode === 'side'
        ? 0
        : Math.max(0, velocityY) * 0.28 + (forwardSpeed - BASE_FORWARD_SPEED) * 0.35;
    camera.fov = THREE.MathUtils.lerp(camera.fov, baseFov + fovBoost, Math.min(1, dt * 6));
    camera.updateProjectionMatrix();

    bird.update(dt, elapsed, velocityY, false);
  } else if (state === 'gameover') {
    gameOverCooldown = Math.max(0, gameOverCooldown - dt);
    shakeAmount = Math.max(0, shakeAmount - dt * 2.1);
  }

  world.update(dt, playerZ, elapsed, cameraMode, camera.aspect);
  if (state !== 'start') pipes.update(dt, playerZ, elapsed, cameraMode);

  // Smooth FOV update on start/gameover too (e.g., when switching views or rotating phone)
  if (state !== 'playing') {
    camera.fov = THREE.MathUtils.lerp(camera.fov, getBaseFov(), Math.min(1, dt * 8));
    camera.updateProjectionMatrix();
  }

  particles.update(dt);

  // Position camera & 3D bird body
  const shakeX = (Math.random() - 0.5) * shakeAmount;
  const shakeY = (Math.random() - 0.5) * shakeAmount;
  const { isPortrait } = getViewportProfile();

  bird.bodyGroup.position.set(0, playerY, playerZ);
  bird.bodyGroup.rotation.set(cameraPitch * 0.9, 0, cameraRoll);

  if (cameraMode === '1st') {
    // Keep the wingtips in the corners on narrower displays.
    bird.fpWings.scale.x = THREE.MathUtils.clamp(camera.aspect * 0.9, 0.52, 1.2);
    camera.position.set(shakeX, playerY + shakeY, playerZ);
    camera.rotation.order = 'YXZ';
    camera.rotation.set(cameraPitch, 0, cameraRoll);
  } else if (cameraMode === 'side') {
    // Classic left-to-right 2.5D Flappy Bird side view!
    const sideDist = isPortrait ? 24 : 18.5;
    const lookAhead = Math.min(isPortrait ? 4.5 : 7.5, camera.aspect * 8);
    const camY = THREE.MathUtils.clamp(playerY * 0.35 + 6.4, 7.2, 12.2);
    camera.position.set(sideDist + shakeX, camY + shakeY, playerZ - lookAhead);
    camera.lookAt(0, camY - 0.2, playerZ - lookAhead);
  } else {
    // Default 3rd-person chase cam behind Ellie
    const chaseDist = isPortrait ? 6.6 : 5.6;
    const chaseHeight = isPortrait ? 1.7 : 1.45;
    camera.position.set(shakeX, playerY + chaseHeight + shakeY, playerZ + chaseDist);
    camera.lookAt(0, playerY + 0.25, playerZ - 8.5);
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
