// Keyboard + mouse input. Arrows/AD bank & pitch, W/S or Shift/Ctrl throttle,
// Q/E or mouse wheel reels the tow cable, mouse position steers when held/moved.
export class Input {
  constructor(canvas, onKey, onClick) {
    this.keys = new Set(); this.mouseX = 0; this.mouseY = 0; this.mouseActive = 0;
    this.wheel = 0;
    addEventListener('keydown', e => {
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) onKey(e.key);
      this.keys.add(e.key.toLowerCase());
    });
    addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('mousemove', e => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
      this.mouseY = ((e.clientY - r.top) / r.height) * 2 - 1;
      this.mouseActive = 2.5; // seconds of mouse-steer authority after a move
    });
    canvas.addEventListener('mousedown', e => {
      const r = canvas.getBoundingClientRect();
      onClick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.wheel += Math.sign(e.deltaY); }, { passive: false });
  }
  axis() { // returns {bank:-1..1, pitch:-1..1, throttle:-1..1, cable:-1..1}
    const k = this.keys;
    let bank = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0);
    let pitch = (k.has('arrowup') ? 1 : 0) - (k.has('arrowdown') ? 1 : 0); // up = climb
    if (this.mouseActive > 0 && bank === 0 && pitch === 0) {
      bank = Math.max(-1, Math.min(1, this.mouseX * 1.4));
      pitch = Math.max(-1, Math.min(1, -this.mouseY * 1.4));
    }
    const throttle = (k.has('w') || k.has('shift') ? 1 : 0) - (k.has('s') || k.has('control') ? 1 : 0);
    let cable = (k.has('e') ? 1 : 0) - (k.has('q') ? 1 : 0); // E lengthens, Q reels in
    if (this.wheel) { cable += this.wheel; this.wheel = 0; }
    return { bank, pitch, throttle, cable };
  }
  tick(dt) { this.mouseActive = Math.max(0, this.mouseActive - dt); }
}
