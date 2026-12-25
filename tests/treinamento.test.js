import test from 'node:test';
import assert from 'node:assert/strict';
import { META, buildStats, spent, costOf } from '../src/data/meta.js';
import { SaveSystem } from '../src/save/SaveSystem.js';
import { LevelUpSystem } from '../src/progression/LevelUpSystem.js';
import { UPGRADES } from '../src/data/upgrades.js';
import { CHARACTERS } from '../src/data/characters.js';

test('20 melhorias aplicam valores válidos e o reembolso devolve tudo', () => {
  assert.equal(Object.keys(META).length, 20);
  const all = Object.fromEntries(Object.keys(META).map(id => [id, 5]));
  const s = buildStats(CHARACTERS.padrao, all);
  assert.ok(Object.values(s).every(v => typeof v !== 'number' || Number.isFinite(v)));
  assert.deepEqual([s.lives, s.respawn, s.rerolls], [10, .75, 5]);
  const save = new SaveSystem(); save.addCoins(500);
  for (let l = 0; l < 2; l++) save.buyUpgrade('hp', costOf('hp', l), 5);
  assert.equal(spent(save.data.meta), 90);
  save.refund(spent(save.data.meta)); assert.deepEqual([save.data.coins, save.data.meta], [500, {}]);
});
test('reescolha, bloqueio e reserva têm limite', () => {
  const stats = buildStats(CHARACTERS.padrao, { ban: 1, reserve: 1 });
  const l = new LevelUpSystem(UPGRADES, CHARACTERS.padrao, stats, {}); l.reset();
  const [a, b] = l.choices();
  assert.ok(l.reserve(b)); assert.ok(l.ban(a)); assert.ok(!l.ban(b)); assert.ok(!l.spend('reroll'));
  for (let i = 0; i < 30; i++) { const ids = l.choices().map(o => o.id); assert.ok(ids.includes(b.id) && !ids.includes(a.id)); }
});
