import test from 'node:test';
import assert from 'node:assert/strict';
import { COVENANTS, combine } from '../src/data/covenants.js';
import { buildRun } from '../src/data/run.js';
import { MapManager } from '../src/maps/MapManager.js';

test('10 modificadores acumulam dificuldade e recompensa', () => {
  assert.equal(COVENANTS.length, 10);
  const mods = combine(['pesado', 'morte', 'reduzido']);
  assert.ok(mods.reward > 2.8 && Math.abs(mods.damage - 2.24) < 1e-9);
  const hard = buildRun('terrao', 'normal', mods), e = { x: 0, y: 0, radius: 20 };
  assert.ok(hard.types.torcedor.damage > buildRun('terrao', 'normal').types.torcedor.damage * 2);
  new MapManager(hard.map).resolve(e); assert.deepEqual([e.x, e.y], [620, 620]);
});
