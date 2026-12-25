export class PlayerController {
  constructor(config, x, y) {
    Object.assign(this, { config, x, y, radius: config.radius, angle: 0, phase: 0, anim: 'idle' });
  }
  kick(angle) { this.kicking = .2; this.kickAngle = angle; }
  update(dt, input, map) {
    this.kicking = Math.max(0, (this.kicking || 0) - dt);
    const dir = input.direction, ox = this.x, oy = this.y;
    const speed = this.config.speed * (this.config.boost?.speed || 1) * (this.config.scrollSpeed || 1) * (map.slowAt?.(this.x, this.y) ?? 1) * (input.walking ? this.config.walkFactor : 1);
    this.x += dir.x * speed * dt;
    this.y += dir.y * speed * dt;
    map.resolve(this);
    const moved = Math.hypot(this.x - ox, this.y - oy) / (dt || 1);
    this.anim = moved < 5 ? 'idle' : moved < this.config.speed * .6 ? 'walk' : 'run';
    if (dir.x || dir.y) this.angle = Math.atan2(dir.y, dir.x);
    this.phase += dt * { idle: 2, walk: 8, run: 14 }[this.anim];
  }
  draw(ctx, flash = 0, invulnerable = 0, dying = 0) {
    const { shirt, shorts, skin, hair } = this.config.colors;
    const swing = this.anim === 'idle' ? 0 : Math.sin(this.phase) * (this.anim === 'run' ? 14 : 8);
    const breath = this.anim === 'idle' ? Math.sin(this.phase) * .8 : 0;
    const oval = (c, x, y, rx, ry) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke();
    };
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.fillStyle = '#0004'; ctx.beginPath(); ctx.ellipse(4, 7, 24, 22, 0, 0, 7); ctx.fill();
    if (invulnerable > 0 && Math.sin(invulnerable * 30) < 0) ctx.globalAlpha = .4;
    if (dying) ctx.scale(1 - dying * .4, 1 - dying * .4);
    ctx.rotate((this.kicking > 0 ? this.kickAngle : this.angle) + dying * 9);                        // frente do sprite = +x
    ctx.strokeStyle = '#2b1608'; ctx.lineWidth = 3;
    oval('#222', this.kicking > 0 ? 22 : swing, -9, 11, 7); oval('#222', -swing, 9, 11, 7);   // chuteiras
    oval(shorts, -3, 0, 11, 17);
    oval(skin, -swing * .7, -23, 7, 6); oval(skin, swing * .7, 23, 7, 6); // mãos
    oval(flash > 0 ? '#ff4d4d' : shirt, 0, 0, 13 + breath, 23 + breath);
    oval(skin, 3, 0, 16, 16);                      // cabeça grande
    oval(hair, -1, 0, 12, 15);
    oval('#fff', 14, -6, 3, 4); oval('#fff', 14, 6, 3, 4);
    ctx.fillStyle = '#000'; ctx.fillRect(14, -7, 3, 3); ctx.fillRect(14, 4, 3, 3);
    ctx.restore();
  }
}
