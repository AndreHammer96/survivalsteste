import test from 'node:test';
import assert from 'node:assert/strict';
import { EventBus } from '../src/core/EventBus.js';
import { WaveManager } from '../src/waves/WaveManager.js';
import { ExperienceSystem } from '../src/progression/ExperienceSystem.js';

test('XP de abate colado no jogador fica visível antes de ser coletada', () => {
  const x = new ExperienceSystem(new EventBus(), { heartChance: 0, lives: 5 }, () => .5), p = { x: 0, y: 0, radius: 20 };
  x.drop({ x: 30, y: 0, xp: 5 });
  x.update(.3, p, { lives: 5 }); assert.equal(x.gems.count, 1);
  for (let i = 0; i < 60; i++) x.update(1 / 60, p, { lives: 5 });
  assert.equal(x.xp, 5);
});
test('chefão só surge depois de reunir os inimigos', () => {
  const w = new WaveManager([{ boss: 'gigante' }], new EventBus(), { update() {}, spawnAt: () => ({}) });
  const map = { width: 2000, height: 1000 };
  w.update(1, { x: 0, y: 0 }, map); assert.ok(w.gathering); assert.deepEqual(w.spot, { x: 1000, y: 500 });
  w.update(4, { x: 0, y: 0 }, map); assert.ok(w.boss && !w.gathering);
});
