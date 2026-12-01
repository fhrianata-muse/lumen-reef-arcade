// LUMEN REEF — shots.js: one job, deterministic staged scenes for the
// screenshots (?shot=play|start|brave|end&seed=N). Each scene is built
// from the real World/Renderer with a fixed seed and hand-placed entities,
// then rendered once — a real render of the game's own code, never edited
// or composited. Live play never uses these scenes.
import { CONFIG } from './config.js';
import { World } from './world.js';

function placePearl(world, x, y, gold) {
  world.pearls.push({ x, y, gold: !!gold, age: 2, life: 20, bob: x * 0.01, r: gold ? CONFIG.goldPearlRadius : CONFIG.pearlRadius });
}

function placeUrchin(world, x, y, vx, vy) {
  world.urchins.push({
    x, y, r: CONFIG.urchinRadius, vx: vx || 0, vy: vy || 0,
    phase: x * 0.01, spin: 0.3, nearMissed: false, grazed: false,
  });
}

export function buildShotScene(kind, seed) {
  const world = new World(seed || 7);
  world.best = 2310;
  world.time = 12.5;
  if (kind === 'start') {
    world.score = 0;
    world.lives = 3;
    world.tide = 1;
    world.pearls = [];
    world.urchins = [];
    placePearl(world, 300, 200, false);
    placePearl(world, 420, 150, false);
    placePearl(world, 900, 180, true);
    placePearl(world, 1020, 260, false);
    placeUrchin(world, 760, 300, -12, 6);
    placeUrchin(world, 1120, 170, 10, -8);
    world.player.x = 640;
    world.player.y = 300;
    world.time = 12.0; // blink phase on: PRESS ENTER shows in the shot
    return { world, mode: 'title' };
  }
  if (kind === 'brave') {
    world.score = 2310;
    world.lives = 2;
    world.tide = 5;
    world.chain = 6;
    world.chainBest = 6;
    world.braveCount = 4;
    world.pearls = [];
    world.urchins = [];
    placePearl(world, 760, 190, true);
    placePearl(world, 300, 150, false);
    placePearl(world, 480, 320, false);
    placePearl(world, 1040, 300, false);
    placeUrchin(world, 700, 210, -16, 8);
    placeUrchin(world, 980, 150, 12, 6);
    placeUrchin(world, 220, 300, 10, -6);
    placeUrchin(world, 560, 130, -8, 10);
    world.player.x = 620;
    world.player.y = 250;
    world.player.vx = 420;
    world.player.face = 1;
    world.player.dashTime = 0.1;
    world.floater(620, 200, 'BRAVE +25', '#7ef0c1');
    world.floater(760, 150, '+180 EMAS', '#ff9d00');
    world.banner = '';
    world.bannerTime = 0;
    return { world, mode: 'play' };
  }
  if (kind === 'end') {
    world.score = 1870;
    world.lives = 0;
    world.tide = 4;
    world.chain = 0;
    world.chainBest = 7;
    world.braveCount = 3;
    world.deathReason = 'Duri landak — lentera pecah';
    world.pearls = [];
    world.urchins = [];
    placePearl(world, 300, 180, false);
    placeUrchin(world, 940, 280, -10, 6);
    placeUrchin(world, 1120, 160, 8, -8);
    world.player.x = 640;
    world.player.y = 300;
    world.banner = '';
    world.bannerTime = 0;
    world.time = 12.0; // blink phase on: PRESS R shows in the shot
    return { world, mode: 'over' };
  }
  // Default: 'play' — dense mid-tide action, the cover.
  world.score = 1240;
  world.lives = 3;
  world.tide = 3;
  world.chain = 4;
  world.chainBest = 5;
  world.braveCount = 2;
  world.pearls = [];
  world.urchins = [];
  placePearl(world, 280, 160, false);
  placePearl(world, 430, 280, false);
  placePearl(world, 780, 150, true);
  placePearl(world, 980, 260, false);
  placePearl(world, 1120, 150, false);
  placePearl(world, 560, 360, false);
  placeUrchin(world, 720, 180, -18, 8);
  placeUrchin(world, 900, 330, 14, -6);
  placeUrchin(world, 180, 300, 12, 8);
  placeUrchin(world, 1060, 380, -10, -8);
  placeUrchin(world, 640, 380, 8, 6);
  world.player.x = 600;
  world.player.y = 250;
  world.player.vx = 200;
  world.player.face = 1;
  world.floater(430, 250, '+40', '#ffc53d');
  world.banner = 'TIDE 3 — arus kencang';
  world.bannerTime = 1.0;
  return { world, mode: 'play' };
}
