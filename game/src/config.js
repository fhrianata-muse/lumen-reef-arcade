// LUMEN REEF — config.js: one job, every tunable number of the game.
// Palette: deep-sea dark + amber pearls + magenta urchins + cyan player.
// Nothing here is copied from any commercial game; all names are original.
export const CONFIG = {
  width: 1280,
  height: 480,
  playerRadius: 20,
  playerSpeed: 340,
  dashSpeed: 920,
  dashTime: 0.14,
  dashCooldown: 1.2,
  pearlRadius: 11,
  goldPearlRadius: 13,
  urchinRadius: 22,
  pearlValue: 10,
  goldPearlValue: 30,
  braveBonus: 25,
  chainMax: 8,
  livesStart: 3,
  pearlsPerWave: 8,
  pearlLifetime: 14,
  colors: {
    deepTop: '#06283d',
    deepBottom: '#020a14',
    reef: '#0a2e26',
    reefDark: '#061f1a',
    sand: '#123f33',
    pearl: '#ffc53d',
    pearlCore: '#fff3c4',
    goldPearl: '#ff9d00',
    urchin: '#ff3d7a',
    urchinSpike: '#ffd7e6',
    player: '#35f0d0',
    playerCore: '#eafffa',
    hudPanel: 'rgba(4,12,20,0.82)',
    hudText: '#f2f5f9',
    hudMuted: '#a9b5c6',
    danger: '#ff5a5a',
    chain: '#7ef0c1',
  },
};

// Wave table: wave n -> urchins, current speed, gold-pearl chance, pearl target.
// Readable escalation: each tide adds 2 urchins and a little speed.
export function waveSpec(tide) {
  const n = Math.max(1, tide | 0);
  return {
    tide: n,
    urchins: Math.min(5 + (n - 1) * 2, 22),
    current: 14 + (n - 1) * 6,
    urchinSpeed: 26 + (n - 1) * 7,
    goldChance: Math.min(0.12 + (n - 1) * 0.03, 0.3),
    pearlsToClear: CONFIG.pearlsPerWave + (n - 1) * 2,
    label: n === 1 ? 'TIDE 1 — arus tenang' : n === 2 ? 'TIDE 2 — arus naik' : n === 3 ? 'TIDE 3 — arus kencang' : `TIDE ${n} — arus ganas`,
  };
}

export const DEATH_REASONS = {
  urchin: 'Duri landak — lentera pecah',
  swarm: 'Dikerubung landak — cahaya padam',
};
