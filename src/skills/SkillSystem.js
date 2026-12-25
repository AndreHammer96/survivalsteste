import { SKILLS, MAX_SKILL_LEVEL, slotsFor } from '../data/skills.js';
import { Pool } from '../core/Pool.js';

export class SkillSystem {
  rings = new Pool(30);
  constructor(ctx) { Object.assign(this, ctx); this.reset(); }
  reset() { this.levels = {}; this.timers = {}; this.mods = {}; this.dash = this.spin = null; this.rings.clear(); this.minions = []; }

  /** Opções para a tela de nível: respeita nível máximo e requisitos. */
  options(playerLevel = Infinity) {
    const owned = Object.keys(this.levels), free = owned.length < slotsFor(playerLevel);
    const replaced = owned.map(id => SKILLS[id].replaces);
    return Object.entries(SKILLS).filter(([id, s]) => {
      const lv = this.levels[id] || 0;
      if (lv >= MAX_SKILL_LEVEL || replaced.includes(id)) return false;
      if (s.quest && this.unlocked && !this.unlocked(s.quest)) return false; // liberada por quest
      if (!Object.entries(s.requires || {}).every(([need, min]) => this.levels[need] >= min || this.levels[id])) return false;
      return lv || (!s.signature && (free || s.replaces)); // a evolução ocupa o lugar de outro poder
    }).map(([id, s]) => {
      const lv = this.levels[id] || 0;
      return { id: `skill:${id}`, max: Infinity, text: s.text, unlock: !lv && !s.replaces,
        name: lv ? `${s.name}, nível ${lv + 1}` : `Novo: ${s.name}`,
        apply: () => {
          if (s.replaces) { delete this.levels[s.replaces]; delete this.timers[s.replaces]; }
          this.levels[id] = lv + 1; this.timers[id] ??= 0;
        } };
    });
  }
  values(id) {
    const s = SKILLS[id], l = this.levels[id] - 1, st = this.stats, b = this.base;
    const m = this.mods[id] || {}, up = k => 1 + (m[k] || 0), area = up('size') + (st.area || 0);
    const v = { ...s, level: l + 1,
      damage: s.damage * (1 + .18 * l) * st.damage / b.damage * (['aimed', 'bomb', 'radial'].includes(s.kind) ? 1 + (st.kickBonus || 0) : 1),
      cooldown: s.cooldown * (1 - .04 * l) * st.attack.cooldown / b.attack.cooldown,
      range: s.range * (1 + .04 * l) * st.attack.range / b.attack.range,
      radius: s.radius * (1 + .06 * l), duration: s.duration * (1 + .06 * l),
      count: s.count + l + st.attack.count - 1 + (m.count || 0) };
    v.damage *= up('damage'); v.cooldown *= 1 - Math.min(.6, m.cooldown || 0);
    v.range *= up('range'); v.radius *= area; v.duration *= up('duration');
    v.speed = 520 * up('speed'); v.extra = m.count || 0;
    v.count0 = (s.count || 0) + Math.floor(l / 3) + v.extra; // usado pelas bolas em órbita
    return v;
  }
  addMod(id, stat, value) { const m = this.mods[id] ??= {}; m[stat] = (m[stat] || 0) + value; }
  cooldownLeft(id) { return Math.max(0, this.timers[id] || 0); }

  /** Carrinho é a única habilidade acionada pelo jogador. */
  activate() {
    if (!this.levels.carrinho || this.cooldownLeft('carrinho') > 0 || this.health.dead) return;
    const v = this.values('carrinho'), a = this.player.angle;
    this.timers.carrinho = v.cooldown;
    this.dash = { t: v.duration, a, damage: v.damage, hits: new Set(), fx: this.elements?.effects('carrinho', v.level) };
    this.health.invulnerable = Math.max(this.health.invulnerable, v.duration + .15);
  }
  around(x, y, radius, fn) {
    for (const e of this.enemies.pool.items) {
      if (!e.active || e.dying) continue;
      const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
      if (d < radius + e.radius) fn(e, dx / d, dy / d);
    }
  }
  ring(r, color) { this.rings.get({ x: this.player.x, y: this.player.y, r, color, life: .3 }); }

  cast(id) {
    const v = this.values(id), p = this.player, c = this.combat;
    const fx = this.elements?.effects(id, v.level) || null;
    const target = () => this.enemies.nearest(p.x, p.y, v.range);
    const shoot = (a, extra) => c.fire(p.x, p.y, a, v.speed, v.range, v.damage, { ...extra, fx, ...(fx && { color: fx.color }) });
    if (v.kind === 'aimed' || v.kind === 'bomb') {
      const t = target();
      if (!t) return false;
      const a = Math.atan2(t.y - p.y, t.x - p.x);
      const balls = this.stats.attack.count + v.extra;
      for (let i = 0; i < balls; i++)
        shoot(a + (i - (balls - 1) / 2) * .22, v.kind === 'bomb' ? { r: 13, blast: v.radius, color: '#ff7a1a' }
          : { r: 14, pierce: v.pierce ?? Math.floor(v.level / 3) + (v.signature ? 1 : 0), color: '#ffd23f' });
      p.kick(a);
    } else if (v.kind === 'boomerang') {
      const t = target();
      if (!t) return false;
      const a = Math.atan2(t.y - p.y, t.x - p.x), trip = v.range / v.speed;
      for (let i = 0; i <= v.extra; i++) shoot(a + i * .5, { r: 12, pierce: 99, back: trip, life: trip * 2 });
    } else if (['orbit', 'summon', 'trap'].includes(v.kind)) {
      const minion = this.minion(v, fx, target);
      if (!minion) return false;
      this.minions.push(minion);
    } else if (v.kind === 'radial') {
      for (let i = 0; i < v.count; i++) shoot(i / v.count * Math.PI * 2, v.requires ? { r: 13, pierce: 99, color: '#35e0ff' } : {});
    } else if (v.kind === 'area') {
      if (!this.enemies.nearest(p.x, p.y, v.radius + 20)) return false;
      this.around(p.x, p.y, v.radius, (e, dx, dy) => {
        c.hit(e, v.damage, dx, dy, fx); const push = v.push * (1 - (e.cfg.heavy || 0)); e.kx = dx * push; e.ky = dy * push;
        if (v.stunFrom && v.level >= v.stunFrom) e.stun = v.stun;
      });
      this.ring(v.radius, '#ffd23f');
    } else if (v.kind === 'spin') {
      this.spin = { t: v.duration, tick: 0, a: 0, radius: v.radius, damage: v.damage, fx };
    } else if (v.kind === 'shield') {
      this.health.shield = v.duration;
      this.combat.reflectDamage = v.damage;
    }
    return true;
  }
  /** Objetos que continuam agindo: bolas em órbita, mascote e armadilha. */
  minion(v, fx, target) {
    const p = this.player, start = v.kind === 'trap' ? target() : p;
    if (!start) return null;
    const m = { t: v.duration, tick: 0, a: 0, x: start.x, y: start.y };
    const hit = (x, y, r) => this.around(x, y, r, (e, dx, dy) => this.combat.hit(e, v.damage, dx, dy, fx));
    const balls = () => Array.from({ length: v.count0 }, (_, i) => {
      const a = m.a + i / v.count0 * 6.283;
      return [p.x + Math.cos(a) * v.radius, p.y + Math.sin(a) * v.radius];
    });
    m.step = dt => {
      m.a += 4 * dt; const strike = (m.tick -= dt) <= 0;
      if (strike) m.tick = .35;
      if (v.kind === 'orbit') { if (strike) for (const [x, y] of balls()) hit(x, y, 14); }
      else if (v.kind === 'summon') {
        const e = this.enemies.nearest(m.x, m.y, 500) || p, dx = e.x - m.x, dy = e.y - m.y, d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, 330 * dt / d); m.x += dx * k; m.y += dy * k;
        if (strike) hit(m.x, m.y, 30);
      } else {
        this.around(m.x, m.y, v.radius, (e, dx, dy) => { if (!e.cfg.boss) { e.kx = -dx * 120; e.ky = -dy * 120; } });
        if (strike) hit(m.x, m.y, v.radius);
      }
    };
    m.draw = ctx => {
      ctx.font = '26px sans-serif'; ctx.textAlign = 'center';
      if (v.kind === 'orbit') for (const [x, y] of balls()) ctx.fillText('⚽', x, y + 9);
      else {
        if (v.kind === 'trap') { ctx.strokeStyle = '#b45cff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(m.x, m.y, v.radius, m.a, m.a + 5); ctx.stroke(); }
        ctx.fillText(v.icon, m.x, m.y + 9);
      }
      ctx.textAlign = 'left';
    };
    return m;
  }
  update(dt) {
    this.minions = this.minions.filter(m => { m.step(dt); return (m.t -= dt) > 0; });
    for (const id in this.levels) {
      this.timers[id] -= dt;
      if (this.timers[id] > 0 || SKILLS[id].kind === 'dash') continue;
      this.timers[id] = this.cast(id) ? this.values(id).cooldown : .2;
    }
    const p = this.player, d = this.dash, s = this.spin;
    if (d) {
      p.x += Math.cos(d.a) * 750 * dt; p.y += Math.sin(d.a) * 750 * dt; this.map.resolve(p); p.kick(d.a);
      this.around(p.x, p.y, p.radius + 14, (e, dx, dy) => { if (!d.hits.has(e)) { d.hits.add(e); this.combat.hit(e, d.damage, dx, dy, d.fx); } });
      if ((d.t -= dt) <= 0) this.dash = null;
    }
    if (s) {
      p.kick(s.a += dt * 20);
      if ((s.tick -= dt) <= 0) { s.tick = .25; this.around(p.x, p.y, s.radius, (e, dx, dy) => this.combat.hit(e, s.damage, dx, dy, s.fx)); this.ring(s.radius, '#3ddc97'); }
      if ((s.t -= dt) <= 0) this.spin = null;
    }
    this.rings.each(r => { if ((r.life -= dt) <= 0) r.active = false; });
  }
  draw(ctx) {
    for (const m of this.minions) m.draw(ctx);
    const circle = (x, y, r, color, width) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); };
    this.rings.each(r => circle(r.x, r.y, r.r * (1 - r.life * 2), r.color, r.life * 30));
    if (this.health.shield > 0) circle(this.player.x, this.player.y, 38, '#8fe9ff', 6);
  }
}
