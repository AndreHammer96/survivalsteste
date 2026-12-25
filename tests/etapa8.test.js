import test from 'node:test';
import assert from 'node:assert/strict';
import { InfiniteModeManager } from '../src/infinite/InfiniteModeManager.js';
import { SaveSystem } from '../src/save/SaveSystem.js';
import { buildRun } from '../src/data/run.js';

test('cada ciclo fica mais difícil e conta os concluídos', () => {
  const run = buildRun('terrao', 'normal'), m = new InfiniteModeManager(); m.reset(run);
  const a = m.next(), b = m.next();
  for (const k of ['hp', 'damage']) assert.ok(run.types.capitao[k] < a.types.capitao[k] && a.types.capitao[k] < b.types.capitao[k]);
  assert.ok(b.stages[0].max > run.stages[0].max && b.stages[0].interval < run.stages[0].interval);
  assert.equal(m.completed, 1); assert.equal(m.cycle, 2);
});
test('recorde guarda o maior valor', () => {
  const s = new SaveSystem({ getItem: () => null, setItem() {} });
  s.record({ score: 50, cycles: 2 }); s.record({ score: 10, cycles: 3 });
  assert.deepEqual(s.data.records, { score: 50, cycles: 3 });
});
