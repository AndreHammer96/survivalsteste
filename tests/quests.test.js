import test from 'node:test';
import assert from 'node:assert/strict';
import { QuestManager, QUESTS } from '../src/quests/QuestManager.js';
import { SaveSystem } from '../src/save/SaveSystem.js';

test('estados, recompensa única e persistência', () => {
  const m = new Map(), st = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const save = new SaveSystem(st), q = new QuestManager(save), precisao = QUESTS.find(x => x.id === 'precisao');
  assert.equal(q.state(precisao), 'locked');
  q.add('kills', 100); assert.equal(q.state(precisao), 'available'); assert.equal(save.data.coins, 60);
  q.add('kills', 1); assert.equal(save.data.coins, 60);
  q.best('time', 600);
  const again = new QuestManager(new SaveSystem(st));
  assert.ok(again.done('artilheiro') && again.save.data.owned.includes('zagueiro'));
});
