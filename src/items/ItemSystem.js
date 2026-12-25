import { Pool } from '../core/Pool.js';

export const ITEMS = {
  escudo:     { name: 'Escudo', icon: '🛡️', color: '#8fe9ff', time: 6 },
  velocidade: { name: 'Velocidade', icon: '⚡', color: '#ffe135', time: 8, boost: { speed: 1.35 } },
  forca:      { name: 'Força', icon: '💪', color: '#ff6b6b', time: 10, boost: { damage: 1.5 } },
  bola:       { name: 'Bola especial', icon: '⚽', color: '#ffffff', time: 10, boost: { balls: 2 } },
};

export class ItemSystem {
  drops = new Pool(10);
  constructor(bus, stats, random = Math.random) {
    Object.assign(this, { bus, stats, random });
    this.reset();
    bus.on('kill', k => { if (k.boss || random() < .006 + stats.heartChance) this.spawn(k.x, k.y - 20); });
  }
  reset() { this.drops.clear(); this.active = {}; this.apply(); }
  spawn(x, y) {
    const ids = Object.keys(ITEMS);
    return this.drops.get({ x, y, id: ids[this.random() * ids.length | 0], life: 20 });
  }
  apply() {
    const boost = { speed: 1, damage: 1, balls: 0 };
    for (const id in this.active) Object.assign(boost, ITEMS[id].boost);
    this.stats.boost = boost;
  }
  update(dt, player, health) {
    for (const id in this.active) if ((this.active[id] -= dt) <= 0) delete this.active[id];
    this.drops.each(d => {
      if ((d.life -= dt) <= 0) d.active = false;
      else if (Math.hypot(d.x - player.x, d.y - player.y) < player.radius + 16) {
        d.active = false;
        if (d.id === 'escudo') health.shield = Math.max(health.shield, ITEMS.escudo.time);
        else this.active[d.id] = ITEMS[d.id].time;
        this.bus.emit('pickup', { x: d.x, y: d.y, color: ITEMS[d.id].color });
      }
    });
    this.apply();
  }
  draw(ctx, time) {
    this.drops.each(d => {
      const y = d.y + Math.sin(time * 4 + d.x) * 4;
      ctx.fillStyle = ITEMS[d.id].color; ctx.beginPath(); ctx.arc(d.x, y, 16 + Math.sin(time * 8), 0, 7); ctx.fill();
      ctx.font = '20px sans-serif'; ctx.fillStyle = '#000'; ctx.textAlign = 'center';
      ctx.fillText(ITEMS[d.id].icon, d.x, y + 7); ctx.textAlign = 'left';
    });
  }
}
