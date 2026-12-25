import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

test('o HTML gerado compila sem erros', () => {
  execFileSync(process.execPath, [new URL('../build.js', import.meta.url).pathname]);
  const html = readFileSync(new URL('../FootballSurvivors.html', import.meta.url), 'utf8');
  assert.doesNotThrow(() => new Function(html.split('<script>')[1].split('</script>')[0]));
});
