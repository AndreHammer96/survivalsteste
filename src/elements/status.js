const DURATION = 3;
export const CLEAN = { burn: 0, poison: 0, slow: 0, weaken: 0, vulnerable: 0, statusTime: 0, tint: null };

/** Aplica os efeitos de um golpe. Chefões sofrem metade da lentidão e não congelam. */
export function applyEffects(e, fx, damage, combat) {
  for (const k of ['burn', 'poison', 'slow', 'weaken', 'vulnerable']) if (fx[k]) e[k] = Math.max(e[k] || 0, fx[k]);
  if (e.cfg.boss) e.slow = Math.min(e.slow, .2);
  e.statusTime = DURATION; e.tint = fx.color;
  if (fx.freeze && !e.cfg.boss && Math.random() < fx.freeze) e.stun = 1;
  const near = (range, max) => (combat.enemies?.pool.items || [])
    .filter(o => o !== e && o.active && !o.dying && Math.hypot(o.x - e.x, o.y - e.y) < range).slice(0, max);
  const splash = o => { // dano secundário não repete os efeitos em cadeia
    for (let i = 1; i < 4; i++) combat.particles.get({ x: e.x + (o.x - e.x) * i / 4, y: e.y + (o.y - e.y) * i / 4, vx: 0, vy: 0, life: .25, color: fx.color });
    combat.hit(o, damage * .5, 0, 0);
  };
  if (fx.chain) near(170, fx.chain).forEach(splash);
  if (fx.explode && Math.random() < fx.explode) { combat.burst(e.x, e.y, fx.color, 16); near(90, 8).forEach(splash); }
}

export function tickStatus(e, dt, combat) {
  if (!(e.statusTime > 0)) return;
  e.hp -= (e.burn + e.poison) * dt;
  if ((e.statusTime -= dt) <= 0) Object.assign(e, CLEAN);
  if (e.hp <= 0) combat.kill(e);
}
