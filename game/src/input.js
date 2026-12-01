// LUMEN REEF — input.js: one job, keyboard + mouse + touch input.
// WASD/arrows swim, Space/click/tap dashes, R restarts, P pauses,
// Enter starts. Dash is consumed once per press so it answers in the
// same frame it is pressed.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, active: false };
    this.dashQueued = false;
    this.anyKeyQueued = false;
    this.onFirstGesture = null;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) {
        this.anyKeyQueued = true;
        if (e.key === ' ' || e.key === 'Spacebar') this.dashQueued = true;
      }
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      if (this.onFirstGesture) this.onFirstGesture();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left;
      this.mouse.y = e.clientY - r.top;
      this.mouse.active = true;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left;
      this.mouse.y = e.clientY - r.top;
      this.mouse.active = true;
      this.dashQueued = true;
      this.anyKeyQueued = true;
      if (this.onFirstGesture) this.onFirstGesture();
    });
    window.addEventListener('blur', () => this.keys.clear());
  }

  axis() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('w') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('s') || this.keys.has('ArrowDown')) y += 1;
    return { x, y };
  }

  pressed(code) {
    return this.keys.has(code);
  }

  takeDash() {
    const d = this.dashQueued;
    this.dashQueued = false;
    return d;
  }

  takeAnyKey() {
    const k = this.anyKeyQueued;
    this.anyKeyQueued = false;
    return k;
  }
}
