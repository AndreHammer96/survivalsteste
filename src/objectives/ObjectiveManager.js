import objectiveData from '../data/objectives.json' with { type: 'json' };

const EVERY = 120, MAX_EVENTS = 4, LEVELS = 3; // aos 2, 4, 6 e 8 minutos
const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;

export class ObjectiveManager {
  constructor(bus, random = Math.random) {
    Object.assign(this, { bus, random });
    this.reset();
    bus.on('kill', k => {
      const o = this.active;
      if (!o) return;
      if (o.type === 'kills' || (o.type === 'targets' && k.type === o.enemy) ||
          (o.type === 'zoneKill' && near(k, o.zone, o.radius))) o.progress++;
    });
  }
  reset() { this.active = null; this.clock = this.count = 0; }
  /** Ponto aleatório no campo, perto do jogador. */
  spot(player, map, dist) {
    const a = this.random() * Math.PI * 2, clamp = (v, max) => Math.max(150, Math.min(max - 150, v));
    return { x: clamp(player.x + Math.cos(a) * dist, map.width), y: clamp(player.y + Math.sin(a) * dist, map.height) };
  }
  start(def, { player, map, enemies, health }) {
    const o = this.active = { ...def, progress: 0, left: def.time, hits: health.hits || 0, zone: null, points: [], inside: new Set() };
    if (o.radius) o.zone = this.spot(player, map, 330);
    if (o.type === 'collect') o.points = Array.from({ length: o.goal }, () => this.spot(player, map, 200 + this.random() * 600));
    if (o.type === 'gates') {
      const dir = player.x < map.width / 2 ? 1 : -1;
      o.points = Array.from({ length: o.goal }, (_, i) => ({ x: player.x + dir * (160 + i * 120), y: Math.max(120, Math.min(map.height - 120, player.y + (i % 2 ? 90 : -90))) }));
    }
    if (o.type === 'targets') for (let i = 0; i < o.goal; i++) {
      const p = this.spot(player, map, 420);
      enemies.spawn(o.enemy, p.x, p.y);
    }
    if (o.type === 'survive') for (let i = 0; i < 12; i++) { // pressão: cerco extra
      const p = this.spot(player, map, 420);
      enemies.spawn('torcedor', p.x, p.y);
    }
    this.bus.emit('objectiveStart', o);
  }
  update(dt, game) {
    const o = this.active, { player, enemies, combat, health } = game;
    this.clock += dt;
    if (!o) {
      if (game.blocked || this.count >= MAX_EVENTS || this.clock < EVERY * (this.count + 1)) return;
      this.count++;
      const list = objectiveData.filter(d => !d.ball || game.hasBall);
      this.start(list[this.random() * list.length | 0], game);
      return;
    }
    o.left -= dt;
    if (o.type === 'collect') {
      o.points = o.points.filter(p => !near(p, player, player.radius + 22));
      o.progress = o.goal - o.points.length;
    } else if (o.type === 'gates') {
      if (o.points[0] && near(o.points[0], player, 55)) { o.points.shift(); o.progress++; }
    } else if (o.type === 'zone') {
      if (near(o.zone, player, o.radius)) o.progress = Math.min(o.goal, o.progress + dt);
    } else if (o.type === 'survive') o.progress = o.time - o.left;
    else if (o.type === 'defend') {
      enemies.pool.each(e => { if (!e.dying && near(e, o.zone, o.radius)) o.inside.add(e); });
      o.progress = o.inside.size;
    } else if (o.type === 'goals') combat.balls.each(b => {
      if (near(b, o.zone, o.radius) && !o.inside.has(b.hits)) { o.inside.add(b.hits); o.progress++; }
    });

    const lost = (o.type === 'survive' && (health.hits || 0) > o.hits) || (o.type === 'defend' && o.progress >= o.goal);
    const won = !lost && (o.type === 'defend' ? o.left <= 0 : o.progress >= o.goal - 1e-6);
    if (won || lost || o.left <= 0) this.finish(won, enemies);
  }
  finish(success, enemies) {
    const o = this.active;
    if (o.enemy) enemies.pool.each(e => { if (e.type === o.enemy && !e.dying) e.active = false; });
    this.active = null;
    this.bus.emit('objectiveEnd', { objective: o, success, levels: success ? LEVELS : 0 });
  }
  draw(ctx, time, player, enemies) {
    const o = this.active;
    if (!o) return;
    const circle = (p, r, fill, stroke) => { ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.strokeStyle = stroke; ctx.lineWidth = 6; ctx.stroke(); };
    if (o.zone) {
      circle(o.zone, o.radius, '#35e0ff33', '#35e0ff');
      if (o.type === 'zone') { ctx.beginPath(); ctx.arc(o.zone.x, o.zone.y, o.radius - 14, -1.57, -1.57 + o.progress / o.goal * 6.283); ctx.strokeStyle = '#8dff9a'; ctx.lineWidth = 14; ctx.stroke(); }
    }
    ctx.font = '30px sans-serif'; ctx.textAlign = 'center';
    o.points.forEach((p, i) => {
      circle(p, 24 + Math.sin(time * 6) * 2, null, i === 0 && o.type === 'gates' ? '#8dff9a' : '#ffd23f');
      ctx.fillStyle = '#000'; ctx.fillText(o.icon, p.x, p.y + 11);
    });
    ctx.textAlign = 'left';
  }
}
