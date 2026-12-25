import test from 'node:test';
import assert from 'node:assert/strict';
import { EventBus } from '../src/core/EventBus.js';
import { ExperienceSystem } from '../src/progression/ExperienceSystem.js';
import { LevelUpSystem } from '../src/progression/LevelUpSystem.js';
import { UPGRADES, xpNeeded } from '../src/data/upgrades.js';
import { CHARACTERS } from '../src/data/characters.js';

const player = { x: 0, y: 0, radius: 20 };
test('fórmula de XP e coleta sobe de nível', () => {
  assert.equal(xpNeeded(1), 80); assert.equal(xpNeeded(2), 120);
  const bus = new EventBus(), x = new ExperienceSystem(bus, { heartChance: 0, lives: 5 });
  bus.emit('kill', { x: 10, y: 0, xp: 85 }); x.update(.6, player, { lives: 5 }); x.update(.1, player, { lives: 5 });
  assert.ok(x.canLevel); x.levelUp(); assert.deepEqual([x.level, x.xp], [2, 5]);
});
test('coração recupera uma vida', () => {
  const x = new ExperienceSystem(new EventBus(), { heartChance: 1, lives: 5 }, () => 0), h = { lives: 3 };
  x.drop({ x: 0, y: 0, xp: 1 }); x.update(.1, player, h); assert.equal(h.lives, 4);
});
test('três opções, sem repetir e sem as que estão no máximo', () => {
  const stats = structuredClone(CHARACTERS.padrao);
  const l = new LevelUpSystem(UPGRADES, CHARACTERS.padrao, stats, { hp: 100, maxHp: 100 });
  assert.equal(new Set(l.choices()).size, 3);
  for (const u of UPGRADES) l.taken[u.id] = u.max;
  assert.equal(l.choices().length, 0);
});
