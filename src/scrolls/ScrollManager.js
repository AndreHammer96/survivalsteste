import scrollData from '../data/scrolls.json' with { type: 'json' };

/** Baús no campo e efeitos dos Scrolls escolhidos (valem só na partida). */
export class ScrollManager {
  constructor(bus, stats, health, random = Math.random) {
    Object.assign(this, { bus, stats, health, random });
    this.reset();
    bus.on('kill', k => {
      this.kills++;
      if (this.owned.vampiro && this.kills % 10 === 0) this.heal(this.owned.vampiro);
      if (k.boss) this.chests.push({ x: k.x, y: k.y });
    });
  }
  reset() {
    this.owned = {}; this.chests = []; this.kills = this.goals = this.clock = this.pulse = 0;
    Object.assign(this.stats, { scrollDamage: 1, scrollSpeed: 1, bossDamage: 0, blast: 0 });
  }
  heal(v) { this.health.hp = Math.min(this.health.maxHp, this.health.hp + v); }
  onLevel() { if (this.owned.folego) this.heal(this.owned.folego); }
  options(rarities, roll, kinds, lang, n = 3) {
    const pool = scrollData.filter(s => !(s.id in this.owned) && (!s.needs || kinds.includes(s.needs))), out = [];
    while (out.length < n && pool.length) {
      const [s] = pool.splice(this.random() * pool.length | 0, 1), r = roll(), v = s.values[r];
      out.push({ id: s.id, value: v, icon: s.icon, rarity: rarities[r], name: s.name[lang], text: s.text[lang].replace('{v}', s.percent ? Math.round(v * 100) : v) });
    }
    return out;
  }
  take({ id, value }) {
    this.owned[id] = value;
    if (id === 'sorte') this.stats.luck += value;
    if (id === 'ouro') this.stats.bossDamage = value;
    if (id === 'explosiva') this.stats.blast = value;
  }
  /** Retorna true quando o jogador abre um baú. */
  update(dt, player, enemies, combat) {
    const o = this.owned;
    this.clock += dt;
    this.stats.scrollDamage = 1 + Math.min(.5, (this.kills / 25 | 0) * (o.artilheiro || 0))
      + (this.health.hp < this.health.maxHp * .35 ? o.ultima || 0 : 0) + this.goals * (o.torcida || 0);
    this.stats.scrollSpeed = this.clock % 20 < 6 ? 1 + (o.veloz || 0) : 1;
    if (o.magnetica && (this.pulse -= dt) <= 0) {
      this.pulse = 5;
      enemies.pool.each(e => {
        const dx = player.x - e.x, dy = player.y - e.y, d = Math.hypot(dx, dy);
        if (e.dying || d > o.magnetica || d < 80) return;
        combat.hit(e, 8, 0, 0); e.kx = dx / d * 400; e.ky = dy / d * 400;
      });
    }
    const i = this.chests.findIndex(c => Math.hypot(c.x - player.x, c.y - player.y) < player.radius + 24);
    if (i < 0) return false;
    this.chests.splice(i, 1);
    return true;
  }
  draw(ctx, time) {
    ctx.font = '38px sans-serif'; ctx.textAlign = 'center';
    for (const c of this.chests) {
      ctx.fillStyle = '#ffd23f55'; ctx.beginPath(); ctx.arc(c.x, c.y, 30 + Math.sin(time * 6) * 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#000'; ctx.fillText('🎁', c.x, c.y + 13);
    }
    ctx.textAlign = 'left';
  }
  icons() { return scrollData.filter(s => s.id in this.owned).map(s => s.icon).join(' '); }
}
