import test from 'node:test';
import assert from 'node:assert/strict';
import { EventBus } from '../src/core/EventBus.js';
import { WaveManager } from '../src/waves/WaveManager.js';
import { BossSystem } from '../src/boss/BossSystem.js';
import { SaveSystem } from '../src/save/SaveSystem.js';

test('derrotar o boss final gera uma única vitória', () => {
  const bus = new EventBus(); let wins = 0; bus.on('victory', () => wins++);
  const w = new WaveManager([{ boss: 'capitao' }], bus, { update() {}, spawnAt: () => ({}) });
  w.update(1); assert.equal(wins, 0);
  bus.emit('kill', { type: 'capitao' }); w.update(1); w.update(1); assert.equal(wins, 1);
});
test('boss muda de fase', () => {
  let shots = 0;
  const b = new BossSystem({ burst() {}, throwObject: () => shots++ }, { spawnAt() {} });
  const e = { active: true, hp: 100, maxHp: 100, x: 0, y: 0, cfg: { damage: 30 } };
  b.update(5, e, {}, { x: 1, y: 0 }); assert.equal(shots, 3);
  e.hp = 20; b.update(5, e, {}, { x: 1, y: 0 }); assert.equal(b.phase, 3); assert.ok(e.haste > 1 && shots > 3);
});
test('save persiste, desbloqueia e tolera falha', () => {
  const m = new Map(), st = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  new SaveSystem(st).completeMap('terrao', 'grama', { time: 300, kills: 9 });
  assert.deepEqual(new SaveSystem(st).data.unlocked, ['terrao', 'grama']);
  assert.equal(new SaveSystem(undefined).completeMap('terrao', 'grama', { time: 1, kills: 1 }), false);
});
