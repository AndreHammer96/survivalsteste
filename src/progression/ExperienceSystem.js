import { Pool } from '../core/Pool.js';
import { xpNeeded } from '../data/upgrades.js';

export class ExperienceSystem {
  gems = new Pool(200);
  constructor(bus, stats, random = Math.random) {
    Object.assign(this, { stats, random });
    this.reset();
    bus.on('kill', k => this.drop(k));
  }
  reset() { this.gems.clear(); this.level = 1; this.xp = 0; this.bonus = 0; }
  get needed() { return xpNeeded(this.level); }
  get canLevel() { return this.bonus > 0 || this.xp >= this.needed; }
  levelUp() {
    if (this.bonus > 0) this.bonus--; else this.xp -= this.needed; // bônus de objetivo não gasta XP
    this.level++;
  }
  drop({ x, y, xp, boss }) {
    if (!this.gems.get({ x, y, xp, heart: false, ball: false, pulled: false, wait: .6 })) {
      const g = this.gems.items.find(i => !i.heart && !i.ball); // pool cheio: soma num item existente
      if (g) g.xp += xp;
    }
    if (boss || this.random() < this.stats.heartChance) this.gems.get({ x: x + 20, y, xp: 0, heart: true, ball: false, pulled: false, wait: 0 });
    if (this.random() < .003) this.gems.get({ x: x - 20, y, xp: 0, heart: false, ball: true, pulled: false, wait: .6 }); // bolona
  }
  update(dt, player, health) {
    this.gems.each(g => {
      const dx = player.x - g.x, dy = player.y - g.y, d = Math.hypot(dx, dy);
      if (g.wait > 0) { g.wait -= dt; return; }
      // coração só é coletado se houver vida para recuperar
      if (g.heart && health.lives >= this.stats.lives) return;
      if (d < (this.stats.pickup || 90)) g.pulled = true;
      if (d < player.radius + 8) {
        g.active = false;
        if (g.heart) health.lives++;
        else if (g.ball) this.gems.each(o => { if (!o.heart) o.pulled = o.fast = true; }); // suga toda a XP
        else this.xp += g.xp * (1 + (this.stats.xpGain || 0));
        g.fast = false;
      } else if (g.pulled) {
        const k = Math.min(1, (g.fast ? 1600 : 420) * dt / d); g.x += dx * k; g.y += dy * k;
      }
    });
  }
  draw(ctx, time) {
    this.gems.each(g => {
      const y = g.y + Math.sin(time * 5 + g.x) * 2;
      if (g.heart) { ctx.fillStyle = '#ff3b52'; ctx.font = '26px sans-serif'; ctx.fillText('♥', g.x - 10, y + 8); return; }
      if (g.ball) {
        ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(g.x, y, 22 + Math.sin(time * 8) * 2, 0, 7); ctx.fill();
        ctx.font = '30px sans-serif'; ctx.fillText('⚽', g.x - 15, y + 11); return;
      }
      ctx.fillStyle = g.xp >= 20 ? '#ff6bf0' : '#35e0ff'; ctx.strokeStyle = '#0b3550'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(g.x, y - 8); ctx.lineTo(g.x + 6, y); ctx.lineTo(g.x, y + 8); ctx.lineTo(g.x - 6, y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    });
  }
}
