import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/data/scrolls.json' with { type: 'json' };
import { ScrollManager } from '../src/scrolls/ScrollManager.js';
import { RARITIES } from '../src/data/upgrades.js';
import { EventBus } from '../src/core/EventBus.js';

test('10 scrolls, três opções, sem repetir e zerados na nova partida', () => {
  const bus = new EventBus(), stats = { luck: 0 }, health = { hp: 10, maxHp: 100 };
  const m = new ScrollManager(bus, stats, health);
  assert.equal(data.length, 10);
  const found = m.options(RARITIES, () => 0, [], 0);
  assert.equal(found.length, 3); assert.ok(found.every(s => s.id !== 'explosiva'));
  m.take({ id: 'vampiro', value: 3 }); m.take({ id: 'ultima', value: .25 });
  for (let i = 0; i < 10; i++) bus.emit('kill', {});
  assert.equal(health.hp, 13);
  m.update(.1, { x: 0, y: 0, radius: 20 }); assert.equal(stats.scrollDamage, 1.25);
  bus.emit('kill', { boss: true, x: 0, y: 0 }); assert.ok(m.update(.1, { x: 0, y: 0, radius: 20 }));
  m.reset(); assert.deepEqual([m.owned, stats.scrollDamage], [{}, 1]);
});
