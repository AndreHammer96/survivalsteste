export class InfiniteModeManager {
  constructor() { this.reset(); }
  reset(run = null) { this.base = run; this.cycle = 0; this.completed = 0; this.startLevel = null; }
  get active() { return this.cycle > 0; }
  /** Começa o próximo ciclo, sempre escalando a partir dos valores originais da partida. */
  next() {
    if (this.active) this.completed++;
    const c = ++this.cycle, { types, stages } = this.base;
    return {
      types: Object.fromEntries(Object.entries(types).map(([id, e]) => [id,
        { ...e, hp: e.hp * (1 + .6 * c), damage: e.damage * (1 + .25 * c) }])),
      stages: stages.map(s => ({ ...s, max: Math.min(78, Math.round(s.max * (1 + .2 * c))), interval: s.interval / (1 + .2 * c) })),
    };
  }
  /** +5% de vida por nível ganho desde o começo do modo infinito. */
  hpScale(level) {
    if (!this.active) return 1;
    this.startLevel ??= level;
    return 1 + .05 * Math.max(0, level - this.startLevel);
  }
  score({ time, kills, level }) { return kills * 10 + level * 100 + Math.floor(time) + this.completed * 5000; }
}
