import test from 'node:test';
import assert from 'node:assert/strict';
import { EventBus } from '../src/core/EventBus.js';
import { ItemSystem, ITEMS } from '../src/items/ItemSystem.js';
import { AudioManager } from '../src/audio/AudioManager.js';

test('os quatro itens aplicam efeito e expiram', () => {
  const stats = { heartChance: 0 }, items = new ItemSystem(new EventBus(), stats), health = { shield: 0 };
  const p = { x: 0, y: 0, radius: 20 };
  for (const id of Object.keys(ITEMS)) { items.drops.get({ x: 0, y: 0, id, life: 9 }); items.update(.01, p, health); }
  assert.ok(health.shield > 0);
  assert.deepEqual(stats.boost, { speed: 1.35, damage: 1.5, balls: 2 });
  items.update(20, p, health);
  assert.deepEqual(stats.boost, { speed: 1, damage: 1, balls: 0 });
});
test('sem WebAudio o jogo segue sem som', () => {
  const a = new AudioManager({ sfx: 1, music: 1 }); a.unlock(); a.play('kick');
});
