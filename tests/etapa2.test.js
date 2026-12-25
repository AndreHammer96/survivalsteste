import test from 'node:test';
import assert from 'node:assert/strict';
import { EventBus } from '../src/core/EventBus.js';
import { HealthSystem } from '../src/combat/HealthSystem.js';
import { CombatSystem } from '../src/combat/CombatSystem.js';
import { EnemyController } from '../src/enemies/EnemyController.js';
import { EnemySpawner } from '../src/enemies/EnemySpawner.js';
import { ENEMIES } from '../src/data/enemies.js';
import { CHARACTERS } from '../src/data/characters.js';
import { MAPS } from '../src/data/maps.js';

test('cinco vidas, invulnerabilidade e morte', () => {
  const bus = new EventBus(); let dead = 0; bus.on('dead', () => dead++);
  const h = new HealthSystem(CHARACTERS.padrao, bus);
  h.damage(100); assert.equal(h.lives, 4); assert.equal(h.damage(100), false);
  for (let i = 0; i < 4; i++) { h.update(3); h.damage(100); }
  assert.ok(h.dead); assert.equal(dead, 1);
});
test('chute derrota inimigo e emite XP', () => {
  const bus = new EventBus(); let xp = 0; bus.on('kill', k => xp += k.xp);
  const c = new CombatSystem(bus, CHARACTERS.padrao), en = new EnemyController(ENEMIES);
  en.spawn('torcedor', 150, 100);
  c.fire(100, 100, 0, 600, 300, 30);
  for (let i = 0; i < 120; i++) c.update(1 / 60, { x: 100, y: 100, radius: 20, kick() {} }, en, { damage() {} });
  assert.equal(c.kills, 1); assert.equal(xp, 5);
});
test('pool limitado e reutilizado; spawn longe do jogador', () => {
  const en = new EnemyController(ENEMIES, 2);
  en.spawn('torcedor', 0, 0); const b = en.spawn('torcedor', 0, 0);
  assert.equal(en.spawn('torcedor', 0, 0), null);
  b.active = false; assert.equal(en.spawn('seguranca', 0, 0), b);
  const s = new EnemySpawner(en);
  for (let i = 0; i < 200; i++) {
    const p = s.position({ x: 30, y: 30 }, MAPS.terrao, 600);
    if (p) assert.ok(Math.hypot(p.x - 30, p.y - 30) >= 350);
  }
  assert.equal(s.pick({ torcedor: 1 }), 'torcedor');
});
