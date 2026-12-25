import test from 'node:test';
import assert from 'node:assert/strict';
import { SkillSystem } from '../src/skills/SkillSystem.js';
import { slotsFor } from '../src/data/skills.js';
import { CHARACTERS } from '../src/data/characters.js';

test('poder próprio por personagem', () =>
  assert.equal(new Set(Object.values(CHARACTERS).map(c => c.startSkill)).size, 5));
test('novo poder só nos níveis 5, 10 e 15, no máximo 4', () => {
  assert.deepEqual([1, 4, 5, 10, 15, 40].map(slotsFor), [1, 1, 2, 3, 4, 4]);
  const s = new SkillSystem({}), news = lv => s.options(lv).filter(o => o.unlock);
  s.levels.chute = 1;
  assert.equal(news(4).length, 0); assert.ok(news(5).length >= 3);
  Object.assign(s.levels, { corpo: 1, bomba: 1, drible: 1 });
  assert.equal(news(40).length, 0);
});
