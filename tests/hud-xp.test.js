import test from 'node:test';
import assert from 'node:assert/strict';
import { ExperienceSystem } from '../src/progression/ExperienceSystem.js';
import { EventBus } from '../src/core/EventBus.js';

test('bolona suga toda a XP do mapa', () => {
  const x = new ExperienceSystem(new EventBus(), { heartChance: 0, lives: 5 }, () => .5);
  x.drop({ x: 2000, y: 0, xp: 7 });
  x.gems.get({ x: 0, y: 0, xp: 0, ball: true, heart: false });
  for (let i = 0; i < 120; i++) x.update(1 / 60, { x: 0, y: 0, radius: 20 }, { lives: 5 });
  assert.equal(x.xp, 7);
});
