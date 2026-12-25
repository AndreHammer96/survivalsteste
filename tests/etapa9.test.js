import test from 'node:test';
import assert from 'node:assert/strict';
import { SaveSystem } from '../src/save/SaveSystem.js';
import { CHARACTERS } from '../src/data/characters.js';
import { buildStats } from '../src/data/meta.js';

test('contratar e melhorar gastam moedas e persistem', () => {
  const m = new Map(), st = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const s = new SaveSystem(st);
  assert.equal(s.pickCharacter('atacante', 80), false);
  s.addCoins(120);
  assert.ok(s.pickCharacter('atacante', 80)); assert.ok(s.buyUpgrade('hp', 30, 5));
  const d = new SaveSystem(st).data;
  assert.deepEqual([d.coins, d.character, d.meta.hp], [10, 'atacante', 1]);
});
test('melhorias não alteram o personagem original', () => {
  assert.equal(buildStats(CHARACTERS.zagueiro, { hp: 2 }).hp, 170);
  assert.equal(CHARACTERS.zagueiro.hp, 150);
});
