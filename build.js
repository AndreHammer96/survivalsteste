// Gera FootballSurvivors.html (abre com duplo clique) a partir dos módulos.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url)), done = new Set(), parts = [];
function add(file) {
  if (done.has(file)) return;
  done.add(file);
  const code = readFileSync(file, 'utf8')
    .replace(/^import (\w+) from '(.+?\.json)' with \{ type: 'json' \};\r?\n/gm,
      (_, name, dep) => `const ${name} = ${JSON.stringify(JSON.parse(readFileSync(resolve(dirname(file), dep), 'utf8')))};\n`).replace(/^import .*?from '(.+?)';\r?\n/gm, (_, dep) => {
    add(resolve(dirname(file), dep)); return '';
  });
  parts.push(code.replace(/^export /gm, ''));
}
add(resolve(root, 'src/main.js'));
const html = readFileSync(resolve(root, 'index.html'), 'utf8')
  .replace('<script type="module" src="src/main.js"></script>', () => `<script>(() => {\n${parts.join('\n')}})();</script>`);
writeFileSync(resolve(root, 'FootballSurvivors.html'), html);
mkdirSync(resolve(root, 'dist'), { recursive: true });
writeFileSync(resolve(root, 'dist/index.html'), html); // versão para publicar
console.log('FootballSurvivors.html e dist/index.html gerados');
