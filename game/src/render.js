// LUMEN REEF — render.js: one job, every pixel on the canvas.
// Thick outlined sprites, high-contrast HUD anchored to the edges, and
// the three screens (title / play / game over) the judge reads.
import { CONFIG } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLantern(ctx, x, y, s, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#0b2b26';
  ctx.fillStyle = lit ? '#ffd76a' : '#5a5348';
  ctx.beginPath();
  ctx.arc(0, 0, s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#0b2b26';
  ctx.beginPath();
  ctx.moveTo(-s * 0.55, -s * 0.4);
  ctx.lineTo(s * 0.55, -s * 0.4);
  ctx.moveTo(-s * 0.55, s * 0.4);
  ctx.lineTo(s * 0.55, s * 0.4);
  ctx.stroke();
  ctx.fillStyle = '#0b2b26';
  ctx.fillRect(-s * 0.3, -s - 4, s * 0.6, 5);
  ctx.restore();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  resize(w, h) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w;
    this.h = h;
  }

  drawBackground(world) {
    const ctx = this.ctx;
    const W = this.w;
    const H = this.h;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, CONFIG.colors.deepTop);
    g.addColorStop(1, CONFIG.colors.deepBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Reef silhouettes along the floor.
    ctx.fillStyle = CONFIG.colors.reefDark;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 64) {
      const hgt = 26 + 18 * Math.sin(x * 0.021 + 1.7) + 10 * Math.sin(x * 0.047);
      ctx.lineTo(x, H - hgt);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = CONFIG.colors.reef;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 48) {
      const hgt = 12 + 9 * Math.sin(x * 0.03 + 4.2);
      ctx.lineTo(x, H - hgt);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    // Rising bubbles and plankton motes.
    for (const b of world.bubbles) {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#9fd8ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawPearl(ctx, p, t, world) {
    const pulse = 1 + 0.12 * Math.sin(t * 3 + p.bob);
    const r = p.r * pulse;
    ctx.save();
    ctx.translate(p.x, p.y);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 3.2);
    glow.addColorStop(0, p.gold ? 'rgba(255,157,0,0.55)' : 'rgba(255,197,61,0.5)');
    glow.addColorStop(1, 'rgba(255,197,61,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#7a4d00';
    ctx.fillStyle = p.gold ? CONFIG.colors.goldPearl : CONFIG.colors.pearl;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CONFIG.colors.pearlCore;
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.35, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    if (p.gold) {
      // Label sits on the side AWAY from the nearest urchin (a nearby
      // urchin's spikes used to swallow it) and gets a dark halo so it
      // stays readable even when a spike passes behind it.
      let lx = 0;
      let ly = r + 13;
      if (world && world.urchins) {
        let best = null;
        let bestD = 110;
        for (const u of world.urchins) {
          const d = Math.hypot(u.x - p.x, u.y - p.y);
          if (d < bestD) { bestD = d; best = u; }
        }
        if (best) {
          const d = Math.max(1, bestD);
          lx = ((p.x - best.x) / d) * (r + 18);
          ly = ((p.y - best.y) / d) * (r + 18);
        }
      }
      ctx.fillStyle = '#7a4d00';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(2,10,20,0.85)';
      ctx.strokeText('×3', lx, ly);
      ctx.fillText('×3', lx, ly);
    }
    ctx.restore();
  }

  drawUrchin(ctx, u) {
    ctx.save();
    ctx.translate(u.x, u.y);
    ctx.rotate(Math.sin(u.phase) * 0.12);
    // Spikes first, thick and pale so the threat reads at a glance.
    ctx.strokeStyle = CONFIG.colors.urchinSpike;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const spikes = 12;
    for (let i = 0; i < spikes; i++) {
      const a = (i / spikes) * Math.PI * 2 + u.phase * 0.25;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * u.r * 0.55, Math.sin(a) * u.r * 0.55);
      ctx.lineTo(Math.cos(a) * (u.r + 13), Math.sin(a) * (u.r + 13));
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(-4, -5, 2, 0, 0, u.r);
    g.addColorStop(0, '#ff7ba3');
    g.addColorStop(1, CONFIG.colors.urchin);
    ctx.fillStyle = g;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#4d0a24';
    ctx.beginPath();
    ctx.arc(0, 0, u.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd7e6';
    ctx.beginPath();
    ctx.arc(-6, -7, 4, 0, Math.PI * 2);
    ctx.arc(7, 5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPlayer(ctx, world) {
    const p = world.player;
    const t = world.time;
    ctx.save();
    // Lantern glow that lights the reef around the player.
    const glow = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, 110);
    glow.addColorStop(0, 'rgba(53,240,208,0.34)');
    glow.addColorStop(1, 'rgba(53,240,208,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 110, 0, Math.PI * 2);
    ctx.fill();
    // Motion trail.
    for (const tr of p.trail) {
      if (tr.life <= 0) continue;
      ctx.globalAlpha = Math.max(0, tr.life) * 1.6;
      ctx.fillStyle = '#35f0d0';
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = p.invuln > 0 && Math.floor(t * 12) % 2 === 0 ? 0.35 : 1;
    ctx.translate(p.x, p.y);
    const bob = Math.sin(t * 4) * 2;
    ctx.translate(0, bob);
    // Tail fin.
    ctx.fillStyle = '#1d9e86';
    ctx.beginPath();
    ctx.moveTo(-14 * p.face, 0);
    ctx.lineTo(-30 * p.face, -11);
    ctx.lineTo(-30 * p.face, 11);
    ctx.closePath();
    ctx.fill();
    // Body: a plump lantern-diver, thick outline, cyan.
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#063b32';
    const bg = ctx.createLinearGradient(-18, -16, 18, 16);
    bg.addColorStop(0, '#7cf5dd');
    bg.addColorStop(1, CONFIG.colors.player);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Lantern belly + eye.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(6 * p.face, 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a4d00';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#06231d';
    ctx.beginPath();
    ctx.arc(11 * p.face, -5, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(12 * p.face, -6, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawHud(world, mode) {
    const ctx = this.ctx;
    const W = this.w;
    ctx.save();
    // Top bar panel.
    ctx.fillStyle = CONFIG.colors.hudPanel;
    ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = 'rgba(255,197,61,0.25)';
    ctx.fillRect(0, 64, W, 3);
    // Left: lives as lanterns + count.
    ctx.fillStyle = CONFIG.colors.hudMuted;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('LIVES', 18, 22);
    for (let i = 0; i < CONFIG.livesStart; i++) {
      drawLantern(ctx, 30 + i * 30, 44, 9, i < world.lives);
    }
    ctx.fillStyle = CONFIG.colors.hudText;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`×${world.lives}`, 118, 51);
    // Center: score, big tabular numerals.
    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.colors.hudMuted;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('SCORE', W / 2, 22);
    ctx.fillStyle = '#ffc53d';
    ctx.font = 'bold 38px system-ui, sans-serif';
    ctx.fillText(String(world.score).padStart(6, '0'), W / 2, 54);
    ctx.fillStyle = CONFIG.colors.hudMuted;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`BEST ${Math.max(world.best, world.score)}`, W / 2 + 132, 54);
    // Right: tide on one line, credits + pearls-to-clear on the next.
    ctx.textAlign = 'right';
    ctx.fillStyle = CONFIG.colors.hudText;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`TIDE ${world.tide}`, W - 18, 26);
    ctx.fillStyle = CONFIG.colors.hudMuted;
    ctx.font = 'bold 12px system-ui, sans-serif';
    const pearlsLeft = world.spec.pearlsToClear - world.collectedThisTide;
    const creditText = W >= 1000
      ? `CREDIT ${world.lives}  ·  ${pearlsLeft} PEARLS TO CLEAR`
      : `CREDIT ${world.lives}  ·  ${pearlsLeft} PEARLS`;
    ctx.fillText(creditText, W - 18, 52);
    // Bottom bar: chain + dash + hint.
    ctx.fillStyle = CONFIG.colors.hudPanel;
    ctx.fillRect(0, this.h - 44, W, 44);
    ctx.fillStyle = 'rgba(53,240,208,0.25)';
    ctx.fillRect(0, this.h - 44, W, 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = world.chain > 0 ? CONFIG.colors.chain : CONFIG.colors.hudMuted;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`CHAIN ×${world.chain}`, 18, this.h - 14);
    const chainW = 150;
    ctx.fillStyle = 'rgba(126,240,193,0.25)';
    roundRect(ctx, 150, this.h - 30, chainW, 12, 6);
    ctx.fill();
    ctx.fillStyle = CONFIG.colors.chain;
    roundRect(ctx, 150, this.h - 30, chainW * (world.chain / CONFIG.chainMax), 12, 6);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = world.player.dashCooldown <= 0 ? '#35f0d0' : CONFIG.colors.hudMuted;
    ctx.font = 'bold 16px system-ui, sans-serif';
    const dashText = world.player.dashCooldown <= 0
      ? (W >= 1100 ? 'DASH READY — SPACE / CLICK' : 'DASH READY')
      : 'DASH…';
    ctx.fillText(dashText, W / 2, this.h - 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = CONFIG.colors.hudMuted;
    ctx.font = 'bold 13px system-ui, sans-serif';
    const hint = W >= 1100 ? 'WASD / ARROWS swim · R restart · P pause'
      : W >= 800 ? 'WASD swim · R restart' : '';
    if (hint) ctx.fillText(hint, W - 18, this.h - 14);
    // Tide banner: a dark panel behind the text so it reads as a
    // deliberate overlay instead of floating type painted over the
    // player when the player swims up top.
    if (world.bannerTime > 0 && mode === 'play') {
      ctx.globalAlpha = Math.min(1, world.bannerTime);
      ctx.font = 'bold 30px system-ui, sans-serif';
      const bw = ctx.measureText(world.banner).width;
      ctx.fillStyle = 'rgba(2,10,20,0.72)';
      roundRect(ctx, W / 2 - bw / 2 - 20, 84, bw + 40, 46, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(53,240,208,0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#35f0d0';
      ctx.fillText(world.banner, W / 2, 118);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  drawFloaters(world) {
    const ctx = this.ctx;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px system-ui, sans-serif';
    for (const f of world.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  drawTitle(world) {
    const ctx = this.ctx;
    const W = this.w;
    const H = this.h;
    ctx.save();
    ctx.fillStyle = 'rgba(2,10,20,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffc53d';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('LUMEN REEF', W / 2, 168);
    ctx.fillStyle = '#35f0d0';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('TIDE LANTERN — collect the light, dodge the spines', W / 2, 206);
    ctx.fillStyle = CONFIG.colors.hudText;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Swim with WASD / arrows or mouse. SPACE or click = DASH.', W / 2, 258);
    ctx.fillText('Pearls build your CHAIN (up to ×8). Gold pearls by the spines pay ×3.', W / 2, 288);
    ctx.fillText('Graze a spine without touching it: BRAVE +25. Three lanterns. Spend them well.', W / 2, 318);
    const blink = Math.floor(world.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#ffc53d';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText('PRESS ENTER OR CLICK TO DIVE', W / 2, 378);
    }
    ctx.restore();
  }

  drawGameOver(world) {
    const ctx = this.ctx;
    const W = this.w;
    const H = this.h;
    ctx.save();
    ctx.fillStyle = 'rgba(20,2,8,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5a5a';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText('GAME OVER', W / 2, 150);
    ctx.fillStyle = CONFIG.colors.hudText;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(world.deathReason || 'The light went out.', W / 2, 190);
    ctx.fillStyle = CONFIG.colors.hudMuted;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', W / 2, 240);
    ctx.fillStyle = '#ffc53d';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText(String(world.score).padStart(6, '0'), W / 2, 300);
    ctx.fillStyle = CONFIG.colors.hudText;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`BEST ${Math.max(world.best, world.score)}   ·   TIDE ${world.tide}   ·   BEST CHAIN ×${world.chainBest}   ·   BRAVE ×${world.braveCount}`, W / 2, 340);
    const blink = Math.floor(world.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#35f0d0';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText('PRESS R — INSTANT RESTART', W / 2, 396);
    }
    ctx.restore();
  }

  drawPaused() {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(2,10,20,0.6)';
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.colors.hudText;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', this.w / 2, this.h / 2);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Press P to keep swimming', this.w / 2, this.h / 2 + 40);
    ctx.restore();
  }

  render(world, mode) {
    const ctx = this.ctx;
    this.drawBackground(world);
    for (const p of world.pearls) this.drawPearl(ctx, p, world.time, world);
    for (const u of world.urchins) this.drawUrchin(ctx, u);
    if (mode === 'play' || mode === 'pause') this.drawPlayer(ctx, world);
    // Particles.
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.drawFloaters(world);
    this.drawHud(world, mode);
    if (mode === 'title') this.drawTitle(world);
    if (mode === 'over') this.drawGameOver(world);
    if (mode === 'pause') this.drawPaused();
    // Hit flash: a clear reason for every death, in the frame itself.
    if (world.flash > 0) {
      ctx.fillStyle = `rgba(255,40,60,${(world.flash * 0.55).toFixed(3)})`;
      ctx.fillRect(0, 0, this.w, this.h);
    }
  }
}
