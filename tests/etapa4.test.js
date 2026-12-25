import test from 'node:test';
import assert from 'node:assert/strict';
import { SkillSystem } from '../src/skills/SkillSystem.js';
import { SKILLS } from '../src/data/skills.js';
import { CombatSystem } from '../src/combat/CombatSystem.js';
import { EnemyController } from '../src/enemies/EnemyController.js';
import { HealthSystem } from '../src/combat/HealthSystem.js';
import { EventBus } from '../src/core/EventBus.js';
import { ENEMIES } from '../src/data/enemies.js';
import { CHARACTERS as C } from '../src/data/characters.js';

function setup() {
  const bus = new EventBus(), stats = structuredClone(C.padrao);
  const combat = new CombatSystem(bus, stats), enemies = new EnemyController(ENEMIES), health = new HealthSystem(stats, bus);
  const player = { x: 500, y: 500, radius: 20, angle: 0, kick() {} };
  const skills = new SkillSystem({ stats, base: C.padrao, player, health, combat, enemies, map: { resolve() {} } });
  const take = (id, n = 1) => { while (n--) skills.options().find(o => o.id === `skill:${id}`).apply(); };
  return { skills, combat, enemies, health, player, take };
}
test('níveis até 10 e combinação exige 5 + 5', () => {
  const { skills, take } = setup(), has = id => skills.options().some(o => o.id === `skill:${id}`);
  take('chute', 5); take('chuva', 4); assert.ok(!has('tempestade'));
  take('chuva'); assert.ok(has('tempestade'));
  take('chute', 5); assert.ok(!has('chute'));
});
for (const id of Object.keys(SKILLS).filter(k => k !== 'tempestade' && k !== 'defesa'))
  test(`${id} causa dano`, () => {
    const t = setup(); if (SKILLS[id].signature) { t.skills.levels[id] = 1; t.skills.timers[id] = 0; } else t.take(id);
    const e = t.enemies.spawn('seguranca', 560, 500);
    t.skills.activate();
    for (let i = 0; i < 90; i++) { t.skills.update(1 / 60); t.combat.cooldown = 9; t.combat.update(1 / 60, t.player, t.enemies, t.health); }
    assert.ok(e.hp < ENEMIES.seguranca.hp);
  });
test('defesa absorve dano', () => {
  const t = setup(); t.take('defesa'); t.skills.update(.1);
  assert.equal(t.health.damage(50), false);
});
