import test from 'node:test';
import assert from 'node:assert/strict';
import { direction } from '../src/input/InputManager.js';
import { MapManager } from '../src/maps/MapManager.js';
import { PlayerController } from '../src/player/PlayerController.js';
import { CameraController } from '../src/camera/CameraController.js';
import { MAPS } from '../src/data/maps.js';
import { CHARACTERS } from '../src/data/characters.js';

const map = new MapManager(MAPS.terrao);
test('diagonal normalizada e teclas duplicadas', () => {
  const d = direction(['KeyW', 'KeyD', 'ArrowUp']);
  assert.ok(Math.abs(Math.hypot(d.x, d.y) - 1) < 1e-9);
  assert.equal(d.x, -d.y);
});
test('joystick limitado a 1', () => assert.equal(direction([], { ox: 0, oy: 0, x: 500, y: 0 }).x, 1));
test('não sai do campo', () => {
  const e = { x: -50, y: 9999, radius: 20 }; map.resolve(e);
  assert.deepEqual([e.x, e.y], [20, MAPS.terrao.height - 20]);
});
test('colide com pneu e trave', () => {
  const e = { x: 601, y: 350, radius: 20 }; map.resolve(e);
  assert.ok(Math.hypot(e.x - 600, e.y - 350) >= 54 - 1e-9);
  const t = { x: 50, y: MAPS.terrao.rects[0].y + 6, radius: 20 }; map.resolve(t);
  assert.ok(t.y <= MAPS.terrao.rects[0].y - 20 || t.y >= MAPS.terrao.rects[0].y + 30);
});
test('jogador corre, anda e para', () => {
  const p = new PlayerController(CHARACTERS.padrao, 1000, 500);
  p.update(.1, { direction: { x: 1, y: 0 }, walking: false }, map);
  assert.equal(p.x, 1023); assert.equal(p.anim, 'run');
  p.update(.1, { direction: { x: 1, y: 0 }, walking: true }, map); assert.equal(p.anim, 'walk');
  p.update(.1, { direction: { x: 0, y: 0 } }, map); assert.equal(p.anim, 'idle');
});
test('câmera segue e respeita a borda; desenho executa', () => {
  const c = new CameraController(); c.resize(1280, 720);
  c.follow({ x: 1200, y: 700 }, MAPS.terrao); assert.ok(Math.abs(c.x + c.w / 2 - 1200) < 1e-9);
  c.follow({ x: 0, y: 0 }, MAPS.terrao); assert.equal(c.x, -220);
  const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
  map.draw(ctx, c, 1); new PlayerController(CHARACTERS.padrao, 0, 0).draw(ctx);
});
