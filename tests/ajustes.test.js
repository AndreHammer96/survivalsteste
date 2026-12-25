import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/data/objectives.json' with { type: 'json' };
import { ObjectiveManager } from '../src/objectives/ObjectiveManager.js';
import { InfiniteModeManager } from '../src/infinite/InfiniteModeManager.js';
import { HealthSystem } from '../src/combat/HealthSystem.js';
import { EventBus } from '../src/core/EventBus.js';
import { MAPS } from '../src/data/maps.js';
import { CHARACTERS } from '../src/data/characters.js';

test('evento sem dano falha no primeiro golpe e conclui se ileso', () => {
  for (const hit of [true, false]) {
    const bus = new EventBus(), m = new ObjectiveManager(bus), health = new HealthSystem(CHARACTERS.padrao, bus);
    const g = { player: { x: 1700, y: 1000 }, map: MAPS.terrao, enemies: { spawn() {} }, health };
    let result; bus.on('objectiveEnd', e => result = e.success);
    m.start(data.find(d => d.id === 'sobrevivencia'), g);
    if (hit) health.damage(1);
    m.update(1, g); if (!hit) m.update(20, g);
    assert.equal(result, !hit);
  }
});
test('no infinito a vida cresce com o nível', () => {
  const m = new InfiniteModeManager();
  assert.equal(m.hpScale(30), 1);
  m.cycle = 1; assert.equal(m.hpScale(30), 1); assert.equal(m.hpScale(40), 1.5);
});
