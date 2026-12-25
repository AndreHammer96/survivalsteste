// Ataques especiais e fases. Movimento e carrinho vêm do EnemyController.
export class BossSystem {
  constructor(combat, spawner) { Object.assign(this, { combat, spawner }); this.reset(); }
  reset() { this.timer = 3; this.phase = 1; }
  update(dt, e, stage, player, map, view) {
    if (!e?.active || e.dying) return;
    const ratio = e.hp / e.maxHp, phase = ratio > .66 ? 1 : ratio > .33 ? 2 : 3;
    if (phase !== this.phase) {
      this.phase = phase; e.haste = 1 + (phase - 1) * .25;
      this.combat.burst(e.x, e.y, '#ff2e2e', 24);
    }
    if ((this.timer -= dt) > 0 || e.windup > 0 || e.charge > 0) return;
    this.timer = 4 - phase * .7;
    const aim = Math.atan2(player.y - e.y, player.x - e.x);
    const shoot = a => this.combat.throwObject(e, Math.cos(a), Math.sin(a), e.cfg.damage * .5);
    this.attacks = (this.attacks || 0) + 1;
    if (phase === 1 || this.attacks % 2) for (let i = -phase; i <= phase; i++) shoot(aim + i * .22); // leque
    else {
      for (let i = 0; i < (e.cfg.spokes || 6) * phase; i++) shoot(aim + i / ((e.cfg.spokes || 6) * phase) * Math.PI * 2);             // roda
      for (let i = 0; i < phase; i++) this.spawner.spawnAt(e.cfg.summon || 'torcedor', stage, player, map, view); // reforços
    }
  }
}
