import test from 'node:test';
import assert from 'node:assert/strict';
import { EventBus } from '../src/core/EventBus.js';
import { WaveManager } from '../src/waves/WaveManager.js';
import { WAVES } from '../src/data/waves.js';
import { ENEMIES } from '../src/data/enemies.js';
import { EnemyController } from '../src/enemies/EnemyController.js';
import { EnemySpawner } from '../src/enemies/EnemySpawner.js';
import { MAPS } from '../src/data/maps.js';

test('mini boss na etapa 3 e boss final aos 10 minutos', () => {
  const bus = new EventBus(), en = new EnemyController(ENEMIES), w = new WaveManager(WAVES.terrao, bus, new EnemySpawner(en));
  const run = s => w.update(s, { x: 1200, y: 700 }, MAPS.terrao, { w: 1280, h: 720 });
  run(150); run(150); assert.equal(w.index, 2);
  run(5); assert.equal(w.boss.type, 'gigante');
  bus.emit('kill', { type: 'gigante' }); run(1); assert.equal(w.index, 3);
  run(292); assert.equal(w.index, 3);
  run(2); assert.equal(w.index, 4);
});
test('todos os inimigos das ondas existem e atualizam', () => {
  for (const s of WAVES.terrao) for (const t of Object.keys(s.types)) assert.ok(ENEMIES[t]);
  const en = new EnemyController(ENEMIES);
  Object.keys(ENEMIES).forEach((t, i) => en.spawn(t, 700 + i * 60, 500));
  const combat = { throwObject() {}, burst() {} };
  for (let i = 0; i < 400; i++) en.update(1 / 60, { x: 900, y: 650, radius: 20 }, { resolve() {} }, { damage() {} }, combat);
  en.pool.each(e => assert.ok(Number.isFinite(e.x + e.y)));
});
