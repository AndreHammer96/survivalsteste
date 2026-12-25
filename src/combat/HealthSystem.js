export class HealthSystem {
  constructor(config, bus) { Object.assign(this, { config, bus }); this.reset(); }
  reset() {
    this.hp = this.maxHp = this.config.hp; this.lives = this.config.lives;
    this.invulnerable = this.flash = this.shield = this.hits = 0;
  }
  get dead() { return this.lives <= 0; }
  update(dt) {
    this.shield = Math.max(0, this.shield - dt);
    if (!this.dead) this.hp = Math.min(this.maxHp, this.hp + (this.config.regen || 0) * dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt); this.flash = Math.max(0, this.flash - dt); }
  damage(amount) {
    if (this.dead || this.invulnerable > 0 || this.shield > 0) return false;
    if (Math.random() < (this.config.dodge || 0)) { this.invulnerable = .4; return false; } // esquiva
    this.hp -= amount * (1 - (this.config.reduce || 0)); this.invulnerable = .5; this.flash = .2; this.hits++;
    this.bus.emit('sfx', 'hurt');
    if (this.hp <= 0) {
      this.lives--;
      if (this.dead) { this.hp = 0; this.bus.emit('dead'); }
      else { this.hp = this.maxHp; this.invulnerable = 2.5; this.bus.emit('lifeLost'); }
    }
    return true;
  }
}
