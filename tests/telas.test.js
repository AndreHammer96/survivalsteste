import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('telas com [hidden] ficam realmente escondidas', () =>
  assert.match(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /\[hidden\]\{display:none!important\}/));
