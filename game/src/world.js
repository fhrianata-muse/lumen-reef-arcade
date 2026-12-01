// LUMEN REEF — world.js: one job, the whole game state and its rules.
// Collect pearls (chain multiplier), dodge urchins (lose a lantern),
// near-miss pays BRAVE, gold pearls near urchins pay 3x, tides escalate.
// Pure logic: no drawing, no DOM, no audio calls except through hooks.
import { CONFIG, waveSpec, DEATH_REASONS } from './config.js';
import { makeRng, range, chance } from './random.js';

export class World {
  constructor(seed) {
    this.rng = makeRng(seed >>> 0 || 1);
    this.reset();
  }

  reset() {
    const W = CONFIG.width;
    const H = CONFIG.height;
    this.score = 0;
    this.best = 0;
    this.lives = CONFIG.livesStart;
    this.chain = 0;
    this.chainBest = 0;
    this.tide = 1;
    this.spec = waveSpec(1);
    this.collectedThisTide = 0;
    this.time = 0;
    this.flash = 0;
    this.banner = '';
    this.bannerTime = 0;
    this.deathReason = '';
    this.deaths = 0;
    this.braveCount = 0;
    this.goldCount = 0;
    this.player = {
      x: W / 2, y: H / 2 + 40, vx: 0, vy: 0,
      face: 1, dashTime: 0, dashCooldown: 0, invuln: 0, trail: [],
    };
    this.pearls = [];
    this.urchins = [];
    this.particles = [];
    this.floaters = [];
    this.bubbles = [];
    for (let i = 0; i < 26; i++) {
      this.bubbles.push({
        x: range(this.rng, 0, W), y: range(this.rng, 0, H),
        r: range(this.rng, 1, 3.5), speed: range(this.rng, 8, 26),
        wobble: range(this.rng, 0, Math.PI * 2),
      });
    }
    this.startTide(1);
    this.spawnPearl(true);
    this.spawnPearl(true);
    this.spawnPearl(true);
  }

  startTide(n) {
    this.tide = n;
    this.spec = waveSpec(n);
    this.collectedThisTide = 0;
    this.banner = this.spec.label;
    this.bannerTime = 2.2;
    // Rebuild the urchin field for this tide, away from the player.
    // spawnUrchin(false) enforces >=190px from the player so no urchin
    // can sit on the spawn point (reviewer run186: 19/500 seeds had an
    // urchin <40px away = unavoidable frame-1 death).
    this.urchins = [];
    for (let i = 0; i < this.spec.urchins; i++) this.spawnUrchin(false);
  }

  spawnUrchin(anywhere) {
    const W = CONFIG.width;
    const H = CONFIG.height;
    let x;
    let y;
    let tries = 0;
    do {
      x = range(this.rng, 40, W - 40);
      y = range(this.rng, 90, H - 90);
      tries++;
    } while (!anywhere && tries < 40 && Math.hypot(x - this.player.x, y - this.player.y) < 190);
    const sp = this.spec.urchinSpeed * range(this.rng, 0.7, 1.3);
    this.urchins.push({
      x, y, r: CONFIG.urchinRadius,
      vx: range(this.rng, -sp, sp), vy: range(this.rng, -sp * 0.6, sp * 0.6),
      phase: range(this.rng, 0, Math.PI * 2),
      spin: range(this.rng, -0.9, 0.9),
      nearMissed: false, grazed: false,
    });
  }

  spawnPearl(initial) {
    const W = CONFIG.width;
    const H = CONFIG.height;
    const gold = chance(this.rng, this.spec.goldChance);
    let x;
    let y;
    let tries = 0;
    if (gold && this.urchins.length > 0) {
      // Gold pearls grow next to danger: the risk pays 3x. Pick a random
      // urchin and plant the pearl just outside its spikes.
      const u = this.urchins[Math.floor(this.rng() * this.urchins.length)];
      const ang = range(this.rng, 0, Math.PI * 2);
      x = u.x + Math.cos(ang) * (u.r + 46);
      y = u.y + Math.sin(ang) * (u.r + 46);
      x = Math.max(30, Math.min(W - 30, x));
      y = Math.max(80, Math.min(H - 80, y));
    } else {
      do {
        x = range(this.rng, 40, W - 40);
        y = range(this.rng, 90, H - 80);
        tries++;
      } while (tries < 12 && this.urchins.some((u) => Math.hypot(u.x - x, u.y - y) < u.r + 26));
    }
    this.pearls.push({
      x, y, gold, age: 0,
      life: CONFIG.pearlLifetime * (initial ? 1.6 : 1),
      bob: range(this.rng, 0, Math.PI * 2),
      r: gold ? CONFIG.goldPearlRadius : CONFIG.pearlRadius,
    });
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = range(this.rng, 0, Math.PI * 2);
      const s = range(this.rng, speed * 0.3, speed);
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: range(this.rng, 0.35, 0.8), maxLife: 0.8,
        r: range(this.rng, 2, 5), color,
      });
    }
  }

  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, color: color || '#f2f5f9', life: 1.1, maxLife: 1.1 });
  }

  collectPearl(p, index) {
    const mult = Math.min(this.chain + 1, CONFIG.chainMax);
    this.chain = mult;
    this.chainBest = Math.max(this.chainBest, this.chain);
    const value = (p.gold ? CONFIG.goldPearlValue : CONFIG.pearlValue) * mult;
    this.score += value;
    if (p.gold) this.goldCount++;
    this.collectedThisTide++;
    this.burst(p.x, p.y, p.gold ? CONFIG.colors.goldPearl : CONFIG.colors.pearl, p.gold ? 16 : 9, 150);
    this.floater(p.x, p.y - 18, `+${value}${p.gold ? ' EMAS' : ''}`, p.gold ? '#ff9d00' : '#ffc53d');
    this.pearls.splice(index, 1);
    return { value, gold: p.gold, chain: this.chain };
  }

  hitUrchin(u) {
    this.lives -= 1;
    this.deaths += 1;
    this.chain = 0;
    this.flash = 0.45;
    // The death reason must match what actually happened: a lone urchin
    // hit reads as a single-urchin death; "swarm" only when a second
    // urchin really is right next to the player at the moment of impact.
    const nearCount = this.urchins.filter(
      (o) => Math.hypot(o.x - this.player.x, o.y - this.player.y) < 120,
    ).length;
    this.deathReason = nearCount >= 2 ? DEATH_REASONS.swarm : DEATH_REASONS.urchin;
    this.burst(this.player.x, this.player.y, '#ff5a5a', 22, 260);
    this.burst(this.player.x, this.player.y, '#35f0d0', 10, 180);
    this.player.invuln = 2.0;
    // Knock the player away from the urchin so the hit reads clearly.
    const dx = this.player.x - u.x;
    const dy = this.player.y - u.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    this.player.vx = (dx / d) * 420;
    this.player.vy = (dy / d) * 420;
    // The offending urchin drifts off; a fresh one keeps the field full.
    const i = this.urchins.indexOf(u);
    if (i >= 0) this.urchins.splice(i, 1);
    this.spawnUrchin(false);
    return this.lives <= 0;
  }

  update(dt, input, events) {
    this.time += dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt);
    if (this.bannerTime > 0) this.bannerTime = Math.max(0, this.bannerTime - dt);
    const p = this.player;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);

    // --- steering: keyboard, or mouse when the mouse moved recently ---
    const ax = input.axis();
    let mx = ax.x;
    let my = ax.y;
    if (mx === 0 && my === 0 && input.mouse.active) {
      const dx = input.mouse.x - p.x;
      const dy = input.mouse.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 14) { mx = dx / d; my = dy / d; }
    }
    const mag = Math.hypot(mx, my);
    if (mag > 0) { mx /= Math.max(1, mag); my /= Math.max(1, mag); }

    if (input.takeDash() && p.dashCooldown <= 0 && mag > 0) {
      p.dashTime = CONFIG.dashTime;
      p.dashCooldown = CONFIG.dashCooldown;
      events.dash();
    }
    const speed = p.dashTime > 0 ? CONFIG.dashSpeed : CONFIG.playerSpeed;
    if (p.dashTime > 0) p.dashTime = Math.max(0, p.dashTime - dt);
    const tx = mx * speed;
    const ty = my * speed;
    // Same-frame response: velocity snaps toward the target, no lag.
    p.vx += (tx - p.vx) * Math.min(1, dt * 14);
    p.vy += (ty - p.vy) * Math.min(1, dt * 14);
    p.x = Math.max(24, Math.min(CONFIG.width - 24, p.x + p.vx * dt));
    p.y = Math.max(76, Math.min(CONFIG.height - 68, p.y + p.vy * dt));
    if (Math.abs(p.vx) > 20) p.face = p.vx > 0 ? 1 : -1;
    p.trail.unshift({ x: p.x, y: p.y, life: 0.25 });
    if (p.trail.length > 14) p.trail.pop();
    for (const t of p.trail) t.life -= dt;

    // --- current: the tide pushes everything gently sideways ---
    const current = Math.sin(this.time * 0.35) * this.spec.current;

    // --- pearls ---
    for (let i = this.pearls.length - 1; i >= 0; i--) {
      const pearl = this.pearls[i];
      pearl.age += dt;
      pearl.y += Math.sin(this.time * 1.4 + pearl.bob) * 8 * dt;
      pearl.x += current * 0.12 * dt;
      if (pearl.age > pearl.life) { this.pearls.splice(i, 1); continue; }
      const d = Math.hypot(pearl.x - p.x, pearl.y - p.y);
      if (d < pearl.r + CONFIG.playerRadius + 4) {
        const res = this.collectPearl(pearl, i);
        if (res.gold) events.gold(res); else events.pearl(res);
      }
    }
    while (this.pearls.length < 6) this.spawnPearl(false);

    // --- urchins: drift, wobble, near-miss pays BRAVE ---
    let dead = false;
    for (const u of this.urchins) {
      u.phase += dt;
      u.x += (u.vx + current * 0.5) * dt + Math.cos(u.phase * 1.7) * 12 * dt;
      u.y += u.vy * dt + Math.sin(u.phase * 1.3) * 10 * dt;
      if (u.x < u.r + 8) { u.x = u.r + 8; u.vx = Math.abs(u.vx); }
      if (u.x > CONFIG.width - u.r - 8) { u.x = CONFIG.width - u.r - 8; u.vx = -Math.abs(u.vx); }
      if (u.y < 84) { u.y = 84; u.vy = Math.abs(u.vy); }
      if (u.y > CONFIG.height - u.r - 48) { u.y = CONFIG.height - u.r - 48; u.vy = -Math.abs(u.vy); }
      const d = Math.hypot(u.x - p.x, u.y - p.y);
      if (!u.grazed && d < u.r + CONFIG.playerRadius + 46 && d > u.r + CONFIG.playerRadius + 2) {
        u.grazed = true;
      } else if (u.grazed && !u.nearMissed && d > u.r + CONFIG.playerRadius + 60) {
        u.nearMissed = true;
        this.score += CONFIG.braveBonus;
        this.braveCount++;
        this.floater(p.x, p.y - 30, `BRAVE +${CONFIG.braveBonus}`, '#7ef0c1');
        this.burst(p.x, p.y, '#7ef0c1', 8, 120);
        events.brave();
      }
      if (d < u.r + CONFIG.playerRadius - 2) {
        if (p.invuln <= 0 && !dead) {
          dead = this.hitUrchin(u);
          if (dead) events.gameOver(this); else events.hit();
        }
      }
    }

    // --- particles / floaters / bubbles ---
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94; pt.vy *= 0.94;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
    for (const b of this.bubbles) {
      b.y -= b.speed * dt;
      b.x += Math.sin(this.time + b.wobble) * 6 * dt;
      if (b.y < -6) { b.y = CONFIG.height + 6; b.x = range(this.rng, 0, CONFIG.width); }
    }

    // --- tide clear ---
    if (!dead && this.collectedThisTide >= this.spec.pearlsToClear) {
      const bonus = 50 * this.tide;
      this.score += bonus;
      this.floater(p.x, p.y - 40, `TIDE CLEAR +${bonus}`, '#35f0d0');
      events.waveClear();
      this.startTide(this.tide + 1);
    }
    return dead;
  }
}
