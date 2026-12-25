const KEYS = { KeyW: [0,-1], ArrowUp: [0,-1], KeyS: [0,1], ArrowDown: [0,1],
  KeyA: [-1,0], ArrowLeft: [-1,0], KeyD: [1,0], ArrowRight: [1,0] };
export const JOY_RADIUS = 60;

/** Vetor de direção com comprimento máximo 1 (diagonal normalizada). */
export function direction(codes, joy) {
  if (joy) {
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy);
    if (d < 8) return { x: 0, y: 0 };
    const k = Math.min(d, JOY_RADIUS) / JOY_RADIUS / d;
    return { x: dx * k, y: dy * k };
  }
  let x = 0, y = 0;
  const seen = new Set();
  for (const c of codes) {
    const v = KEYS[c];
    if (!v || seen.has(`${v}`)) continue; // W + seta para cima não conta em dobro
    seen.add(`${v}`); x += v[0]; y += v[1];
  }
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len };
}

export class InputManager {
  keys = new Set();
  joy = null;
  actionKey = 'Space';
  joySide = 'left';
  constructor(bus, target, win) {
    win.addEventListener('keydown', e => {
      if (KEYS[e.code]) e.preventDefault();
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) bus.emit('togglePause');
      if (e.code === this.actionKey && !e.repeat) bus.emit('action');
      this.keys.add(e.code);
    });
    win.addEventListener('keyup', e => this.keys.delete(e.code));
    win.addEventListener('blur', () => { this.reset(); bus.emit('blur'); });
    target.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' || this.joy || (e.clientX > win.innerWidth / 2) !== (this.joySide === 'right')) return;
      target.setPointerCapture(e.pointerId);
      this.joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
    });
    target.addEventListener('pointermove', e => {
      if (this.joy?.id === e.pointerId) { this.joy.x = e.clientX; this.joy.y = e.clientY; }
    });
    const end = e => { if (this.joy?.id === e.pointerId) this.joy = null; };
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', end);
  }
  reset() { this.keys.clear(); this.joy = null; }
  get walking() { return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'); }
  get direction() { return direction(this.keys, this.joy); }
}
