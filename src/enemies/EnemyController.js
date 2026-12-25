import { Pool } from '../core/Pool.js';
import { CLEAN } from '../elements/status.js';

export class EnemyController {
  constructor(types, max = 100) { this.types = types; this.pool = new Pool(max); }
  spawn(type, x, y) {
    const c = this.types[type];
    return this.pool.get({ type, cfg: c, x, y, radius: c.radius, hp: c.hp, maxHp: c.hp, haste: 1, windup: 0, charge: 0, chargeAngle: 0, angle: 0,
      phase: 0, flash: 0, dying: 0, cooldown: 1.5, attack: 0, ...CLEAN, stun: 0, kx: 0, ky: 0 });
  }
  update(dt, player, map, health, combat) {
    this.pool.each(e => {
      if (e.dying > 0) { if ((e.dying -= dt) <= 0) e.active = false; return; }
      const dx = player.x - e.x, dy = player.y - e.y, d = Math.hypot(dx, dy) || 1;
      let a = Math.atan2(dy, dx), move = 1;
      if (this.target) { // sendo sugado para onde o chefão vai surgir
        const tx = this.target.x - e.x, ty = this.target.y - e.y, td = Math.hypot(tx, ty) || 1;
        const step = td > 90 ? Math.max(e.cfg.speed * 2, td / 2) * dt : 0;
        e.x += tx / td * step; e.y += ty / td * step; e.angle = Math.atan2(ty, tx); e.phase += dt * 20;
        map.resolve(e);
        return;
      }
      const ai = e.cfg.ai;
      if (e.cfg.boss) e.stun = 0;
      e.angle = a;
      const stunned = e.stun > 0;
      if (stunned) e.stun -= dt;
      if (e.cfg.ai === 'flank' && d > 90) a += .9;               // cerca antes de fechar
      if (e.cfg.ai === 'ranged') {
        move = d > 300 ? 1 : d < 200 ? -1 : 0;
        if (!stunned && (e.cooldown -= dt) <= 0 && d < 420) {
          combat.throwObject(e, dx / d, dy / d); e.cooldown = 2.5; e.attack = .3;
        }
      }
      if (ai === 'charge' && !stunned) { // avisa (parado, piscando) e depois dá o carrinho
        if (e.charge > 0) { e.charge -= dt; a = e.angle = e.chargeAngle; move = 4.5; }
        else if (e.windup > 0) {
          move = 0; e.flash = Math.sin(e.windup * 40) > 0 ? .05 : 0;
          if ((e.windup -= dt) <= 0) { e.charge = .5; e.chargeAngle = a; }
        } else if ((e.cooldown -= dt) <= 0 && d < e.cfg.reach) { e.windup = .6; e.cooldown = 3.5; }
      }
      if (ai === 'referee' && !stunned && (e.cooldown -= dt) <= 0 && d < 400) { // leque de cartões
        for (const off of [-.3, 0, .3]) combat.throwObject(e, Math.cos(a + off), Math.sin(a + off));
        e.cooldown = 3.5; e.attack = .3;
      }
      if (ai === 'mascot') {
        a += Math.sin(e.phase * .4) * 1.1;
        if (!stunned && (e.cooldown -= dt) <= 0) { // anima e cura a torcida próxima
          this.pool.each(o => {
            if (o !== e && !o.dying && !o.cfg.boss && Math.hypot(o.x - e.x, o.y - e.y) < 160) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * .25);
          });
          combat.burst(e.x, e.y, '#3ddc97', 16); e.cooldown = 4;
        }
      }
      if (stunned || ai === 'still') move = 0;
      if (ai === 'flee') a += d < 380 ? Math.PI : Math.PI / 2;
      move *= map.slowAt?.(e.x, e.y) ?? 1;
      e.x += (Math.cos(a) * e.cfg.speed * e.haste * (1 - (e.slow || 0)) * move + e.kx) * dt;
      e.y += (Math.sin(a) * e.cfg.speed * e.haste * (1 - (e.slow || 0)) * move + e.ky) * dt;
      e.kx *= .85; e.ky *= .85;
      e.flash = Math.max(0, e.flash - dt); e.attack = Math.max(0, e.attack - dt);
      e.phase += dt * e.cfg.speed * .1;
      map.resolve(e);
      if (!stunned && d < e.radius + player.radius && e.cfg.damage) { e.attack = .3; health.damage(e.cfg.damage * (1 - (e.weaken || 0))); }
    });
    this.separate();
  }
  separate() {
    const list = this.pool.items;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a.active || a.dying) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (!b.active || b.dying) continue;
        const dx = b.x - a.x, dy = b.y - a.y, min = a.radius + b.radius, d2 = dx * dx + dy * dy;
        if (d2 >= min * min || !d2) continue;
        const d = Math.sqrt(d2), k = (min - d) / d / 2;
        a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k;
      }
    }
  }
  nearest(x, y, range) {
    let best = null, dist = range;
    this.pool.each(e => {
      const d = Math.hypot(e.x - x, e.y - y);
      if (!e.dying && d < dist) { best = e; dist = d; }
    });
    return best;
  }
  draw(ctx, view) {
    const oval = (c, x, y, rx, ry) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke(); };
    this.pool.each(e => {
      if (e.x < view.x - 40 || e.x > view.x + view.w + 40 || e.y < view.y - 40 || e.y > view.y + view.h + 40) return;
      const s = e.radius / 17 * (e.dying ? e.dying / .3 : 1), swing = Math.sin(e.phase) * 8;
      const tone = c => e.flash > 0 ? '#fff' : c;
      ctx.save(); ctx.translate(e.x, e.y); ctx.scale(s, s); ctx.rotate(e.angle + (e.dying ? (.3 - e.dying) * 12 : 0));
      ctx.strokeStyle = '#2b1608'; ctx.lineWidth = 2.5;
      oval('#222', swing, -8, 8, 5); oval('#222', -swing, 8, 8, 5);
      oval(tone('#c98559'), e.attack ? 18 : -swing * .5, -19, 6, 5);
      oval(tone('#c98559'), swing * .5, 19, 6, 5);
      oval(tone(e.cfg.shirt), 0, 0, 11, 19);
      oval(tone('#e0a878'), 2, 0, 13, 13);
      if (e.type === 'seguranca') { ctx.fillStyle = '#000'; ctx.fillRect(9, -10, 5, 20); }
      else if (e.type === 'mascote') { oval(tone(e.cfg.shirt), -4, -13, 8, 8); oval(tone(e.cfg.shirt), -4, 13, 8, 8); oval(tone(e.cfg.shirt), -2, 0, 12, 12); }
      else { oval(e.type === 'bandeirinha' ? '#111' : e.cfg.shirt, -3, 0, 9, 12); }
      if (e.type === 'bandeirinha') { ctx.fillStyle = '#ff5400'; ctx.fillRect(8, 20, 18, 12); }
      if (e.type === 'juiz') { ctx.fillStyle = '#ffd000'; ctx.fillRect(14, 17, 9, 13); }
      if (e.cfg.crest) { ctx.fillStyle = e.cfg.crest; ctx.fillRect(-4, -20, 9, 8); ctx.fillStyle = '#e5383b'; ctx.fillRect(-14, -3, 22, 6); }
      ctx.fillStyle = '#000'; ctx.fillRect(11, -6, 3, 3); ctx.fillRect(11, 3, 3, 3);
      ctx.restore();
      if (e.cfg.showHp && !e.dying) { // vida acima da cabeça
        const w = 56, x = e.x - w / 2, y = e.y - e.radius - 18;
        ctx.fillStyle = '#000c'; ctx.fillRect(x - 2, y - 2, w + 4, 11);
        ctx.fillStyle = '#ff3b3b'; ctx.fillRect(x, y, w * Math.max(0, e.hp / e.maxHp), 7);
      }
      if (e.tint && !e.dying) { ctx.strokeStyle = e.tint; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.radius + 5, 0, 7); ctx.stroke(); }
    });
  }
}
