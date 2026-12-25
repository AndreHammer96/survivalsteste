import test from 'node:test';
import assert from 'node:assert/strict';
import { ElementManager, infusionOf } from '../src/elements/ElementManager.js';
import { CombatSystem } from '../src/combat/CombatSystem.js';
import { EnemyController } from '../src/enemies/EnemyController.js';
import { EventBus } from '../src/core/EventBus.js';
import { ENEMIES } from '../src/data/enemies.js';
import { SKILLS } from '../src/data/skills.js';

test('15 combinações e infusões nos níveis 5 e 10', () => {
  const ids = ['fire', 'electric', 'ice', 'poison', 'shadow'];
  assert.equal(new Set(ids.flatMap(a => ids.map(b => infusionOf(a, b).id))).size, 15);
  const m = new ElementManager();
  assert.equal(m.pending({ chute: 4 }, SKILLS), undefined);
  assert.equal(m.pending({ chute: 5 }, SKILLS), 'chute');
  m.choose('chute', 'fire'); assert.equal(m.pending({ chute: 9 }, SKILLS), undefined);
  assert.equal(m.pending({ chute: 10 }, SKILLS), 'chute');
  m.choose('chute', 'ice'); assert.ok(m.effects('chute').burn && m.effects('chute').slow);
});
test('queimadura mata e gera XP; eletricidade salta', () => {
  const bus = new EventBus(); let kills = 0; bus.on('kill', () => kills++);
  const c = new CombatSystem(bus, {}), en = new EnemyController(ENEMIES);
  c.enemies = en;
  const a = en.spawn('torcedor', 0, 0), b = en.spawn('torcedor', 50, 0);
  c.hit(a, 4, 0, 0, { chain: 2, burn: 30 });
  assert.equal(b.hp, 18);
  for (let i = 0; i < 90; i++) c.update(1 / 60, {}, en, {});
  assert.equal(kills, 1);
});
