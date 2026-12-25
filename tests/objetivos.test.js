import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/data/objectives.json' with { type: 'json' };
import { ObjectiveManager } from '../src/objectives/ObjectiveManager.js';
import { ExperienceSystem } from '../src/progression/ExperienceSystem.js';
import { EnemyController } from '../src/enemies/EnemyController.js';
import { ENEMIES } from '../src/data/enemies.js';
import { MAPS } from '../src/data/maps.js';
import { EventBus } from '../src/core/EventBus.js';

const game = () => ({ player: { x: 1700, y: 1000, radius: 20 }, map: MAPS.terrao, enemies: new EnemyController(ENEMIES),
  combat: { balls: { each() {} } }, health: { lives: 5 } });
test('todos os objetivos iniciam e expiram sem erro', () => {
  for (const def of data) {
    const m = new ObjectiveManager(new EventBus()), g = game(); let ended;
    m.bus.on('objectiveEnd', e => ended = e);
    m.start(def, g); m.update(def.time + 1, g);
    assert.ok(ended, def.id); assert.equal(m.active, null);
  }
});
test('concluir dá 3 níveis sem gastar XP', () => {
  const bus = new EventBus(), m = new ObjectiveManager(bus), g = game(), x = new ExperienceSystem(bus, {});
  bus.on('objectiveEnd', e => x.bonus += e.levels);
  m.start(data.find(d => d.id === 'bolas'), g);
  for (const p of [...m.active.points]) { Object.assign(g.player, p); m.update(.1, g); }
  while (x.canLevel) x.levelUp();
  assert.deepEqual([x.level, x.xp], [4, 0]);
});
