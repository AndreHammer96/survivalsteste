import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRun } from '../src/data/run.js';
import { MAPS } from '../src/data/maps.js';
import { ENEMIES } from '../src/data/enemies.js';
import { MapManager } from '../src/maps/MapManager.js';

test('três mapas com chefões próprios e todos os tipos válidos', () => {
  const ctx = new Proxy({}, { get: () => () => {}, set: () => true }), bosses = new Set();
  for (const id of Object.keys(MAPS)) {
    const r = buildRun(id, 'normal');
    for (const s of r.stages) for (const t of [...Object.keys(s.types), s.boss].filter(Boolean)) assert.ok(r.types[t], t);
    bosses.add(r.stages[2].boss).add(r.stages[4].boss);
    new MapManager(r.map).draw(ctx, { x: -200, y: -200, w: 4000, h: 3000 }, 1);
  }
  assert.equal(bosses.size, 6);
});
test('dificuldade altera valores sem mudar os dados originais', () => {
  const f = buildRun('terrao', 'facil'), h = buildRun('terrao', 'dificil');
  assert.ok(f.types.torcedor.hp < h.types.torcedor.hp && f.types.torcedor.xp > h.types.torcedor.xp);
  assert.ok(f.stages[0].max < h.stages[0].max);
  assert.equal(ENEMIES.torcedor.hp, 20);
});
