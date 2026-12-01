// LUMEN REEF — main.js: one job, the game loop and the state machine.
// Modes: title -> play -> pause -> over. R restarts instantly from
// anywhere. ?shot=play|start|brave|end renders one deterministic scene
// for screenshots and then stops the loop.
import { CONFIG } from './config.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { buildShotScene } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotKind = params.get('shot');
const shotSeed = Number(params.get('seed') || 7);

const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sounds = new SoundBank();
input.onFirstGesture = () => sounds.unlock();

let world;
let mode;
let best = 0;
let last = performance.now();

function fit() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  // The reef fills the window: playfield bounds follow the viewport, so a
  // tall desktop window is reef all the way down, not empty water.
  CONFIG.width = w;
  CONFIG.height = h;
  renderer.resize(w, h);
}
window.addEventListener('resize', fit);
fit();

function events() {
  return {
    pearl: (res) => sounds.pearl(res.chain),
    gold: () => sounds.goldPearl(),
    brave: () => sounds.brave(),
    dash: () => sounds.dash(),
    hit: () => sounds.hit(),
    waveClear: () => sounds.waveClear(),
    gameOver: (w) => {
      best = Math.max(best, w.score);
      sounds.gameOver();
    },
  };
}

function startGame() {
  world = new World((Math.random() * 0xffffffff) >>> 0);
  world.best = best;
  mode = 'play';
}

function announce() {
  if (!statusEl) return;
  if (mode === 'title') statusEl.textContent = 'Lumen Reef. Press Enter to dive.';
  else if (mode === 'over') statusEl.textContent = `Game over. Final score ${world.score}. Press R to restart.`;
  else statusEl.textContent = `Score ${world.score}. Tide ${world.tide}. Lives ${world.lives}.`;
}

if (shotKind) {
  // Screenshot mode: one deterministic frame, then signal readiness.
  const scene = buildShotScene(shotKind, shotSeed);
  world = scene.world;
  mode = scene.mode;
  fit();
  renderer.render(world, mode);
  announce();
  window.__shotReady = true;
} else {
  world = new World((Math.random() * 0xffffffff) >>> 0);
  world.best = best;
  mode = 'title';

  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'r') {
      startGame();
      announce();
      return;
    }
    if (k === 'p' && (mode === 'play' || mode === 'pause')) {
      mode = mode === 'play' ? 'pause' : 'play';
      announce();
      return;
    }
    if (mode === 'title' && (k === 'Enter' || k === ' ')) {
      startGame();
      announce();
      return;
    }
    if (mode === 'over' && (k === 'Enter' || k === ' ')) {
      startGame();
      announce();
    }
  });
  canvas.addEventListener('pointerdown', () => {
    if (mode === 'title' || mode === 'over') {
      startGame();
      announce();
    }
  });

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (mode === 'play') {
      const dead = world.update(dt, input, events());
      if (dead) {
        best = Math.max(best, world.score);
        world.best = best;
        mode = 'over';
        announce();
      }
    } else {
      // Title / pause / over: keep the reef alive behind the overlay.
      world.time += dt;
      for (const b of world.bubbles) {
        b.y -= b.speed * dt;
        if (b.y < -6) b.y = CONFIG.height + 6;
      }
      input.takeDash();
      input.takeAnyKey();
    }
    renderer.render(world, mode);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
