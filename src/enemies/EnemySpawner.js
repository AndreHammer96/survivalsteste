export class EnemySpawner {
  timer = 0;
  constructor(enemies, random = Math.random) { this.enemies = enemies; this.random = random; }
  reset() { this.timer = 0; }
  pick(types) {
    const list = Object.entries(types);
    let r = this.random() * list.reduce((n, [, w]) => n + w, 0);
    return (list.find(([, w]) => (r -= w) < 0) ?? list[0])[0];
  }
  position(player, map, dist) {
    for (let i = 0; i < 12; i++) {
      const a = this.random() * Math.PI * 2;
      const x = Math.max(30, Math.min(map.width - 30, player.x + Math.cos(a) * dist));
      const y = Math.max(30, Math.min(map.height - 30, player.y + Math.sin(a) * dist));
      if (Math.hypot(x - player.x, y - player.y) >= 350) return { x, y };
    }
    return null;
  }
  spawnAt(type, stage, player, map, view, spot) {
    const p = spot || this.position(player, map, Math.hypot(view.w, view.h) / 2 + 40);
    const e = p && this.enemies.spawn(type, p.x, p.y);
    if (e) e.hp = e.maxHp = e.hp * stage.hp * (this.hpScale || 1);
    return e;
  }
  update(dt, stage, player, map, view) {
    if ((this.timer -= dt) > 0) return;
    this.timer = stage.interval;
    if (this.enemies.pool.count < stage.max) this.spawnAt(this.pick(stage.types), stage, player, map, view);
  }
}
