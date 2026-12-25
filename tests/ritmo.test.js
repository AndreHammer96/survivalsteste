import test from 'node:test';
import assert from 'node:assert/strict';
import { ObjectiveManager } from '../src/objectives/ObjectiveManager.js';
import { EventBus } from '../src/core/EventBus.js';
import { MAPS } from '../src/data/maps.js';

test('quatro eventos, aos 2, 4, 6 e 8 minutos', () => {
  const bus = new EventBus(), m = new ObjectiveManager(bus, () => .01), starts = [];
  const game = { player: { x: 1700, y: 1000, radius: 20 }, map: MAPS.terrao, health: { lives: 5 },
    enemies: { spawn() {}, pool: { each() {}, items: [] } }, combat: { balls: { each() {} } } };
  bus.on('objectiveStart', () => starts.push(Math.round(m.clock)));
  for (let s = 0; s < 900; s++) m.update(1, game);
  assert.deepEqual(starts, [120, 240, 360, 480]);
});
