export class WaveManager {
  constructor(stages, bus, spawner) {
    Object.assign(this, { stages, bus, spawner });
    this.reset();
    bus.on('kill', k => { if (k.type === this.stage.boss) this.cleared = true; });
  }
  reset() { this.total = 0; this.enter(0, true); }
  get stage() { return this.stages[this.index]; }
  enter(index, silent) {
    this.index = index; this.elapsed = 0; this.boss = null; this.spot = null; this.gather = 4; this.cleared = this.won = false;
    if (!silent) this.bus.emit('stage', this.stage);
  }
  get gathering() { return !!this.spot && !this.boss; }
  update(dt, player, map, view) {
    if (this.won) return;
    const s = this.stage;
    this.elapsed += dt;
    this.total += dt;
    const last = this.stages.length - 1, at = this.stages[last].at;
    if (at && this.index < last && this.total >= at) { this.enter(last); return; } // hora do boss final
    if (s.boss && !this.boss) {
      if (!this.spot) { // centro do mapa, deslocado se o jogador estiver nele
        const x = map ? map.width / 2 : 0, y = map ? map.height / 2 : 0;
        const near = player && Math.hypot(player.x - x, player.y - y) < 300;
        this.spot = { x: near ? x + 420 : x, y };
      }
      if ((this.gather -= dt) <= 0) this.boss = this.spawner.spawnAt(s.boss, s, player, map, view, this.spot);
    } else this.spawner.update(dt, s, player, map, view);
    const done = s.boss ? this.cleared : this.elapsed >= s.duration;
    if (!done) return;
    if (this.index < this.stages.length - 1) this.enter(this.index + 1);
    else { this.won = true; this.bus.emit('victory'); }
  }
}
