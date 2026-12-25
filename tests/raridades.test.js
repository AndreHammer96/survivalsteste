import test from 'node:test';
import assert from 'node:assert/strict';
import { validate, UPGRADES } from '../src/data/upgrades.js';
import { LevelUpSystem } from '../src/progression/LevelUpSystem.js';
import { CHARACTERS } from '../src/data/characters.js';

const make = random => {
  const stats = structuredClone(CHARACTERS.padrao);
  return new LevelUpSystem(UPGRADES, CHARACTERS.padrao, stats, { hp: 100, maxHp: 100 }, random);
};
test('cadastro JSON válido e erros detectados', () => {
  assert.deepEqual(validate(), []);
  assert.ok(validate({ rarities: [], general: [{ id: 'x' }, { id: 'x' }], spell: [] }).length);
});
test('sorteio de raridade e valores', () => {
  assert.equal(make(() => 0).roll(), 0); assert.equal(make(() => .999).roll(), 3);
  const l = make(() => .999), regen = UPGRADES.find(u => u.id === 'regen');
  l.apply(regen, l.value(regen, 3)); assert.equal(l.stats.regen, 4);
});
test('melhoria própria do poder só aparece para o tipo compatível', () => {
  const l = make(Math.random);
  l.owned = () => [{ id: 'corpo', name: 'Jogo de corpo', kind: 'area' }];
  const ids = l.choices(99).map(o => o.id);
  assert.ok(ids.includes('mod:corpo:size') && !ids.includes('mod:corpo:count'));
});
test('sempre há uma carta de nível de poder, sem repetir', () => {
  const l = make(Math.random); l.extra = () => [{ id: 'skill:chute', max: Infinity }];
  for (let i = 0; i < 50; i++) assert.equal(l.choices().filter(o => o.id === 'skill:chute').length, 1);
});
