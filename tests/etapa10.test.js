import test from 'node:test';
import assert from 'node:assert/strict';
import { t, setLanguage } from '../src/ui/i18n.js';
import { SKILLS } from '../src/data/skills.js';
import { CHARACTERS } from '../src/data/characters.js';

test('habilidades, melhorias e personagens têm inglês', () => {
  setLanguage('en');
  for (const x of Object.values(SKILLS)) { assert.notEqual(t(x.name), x.name); assert.notEqual(t(x.text), x.text); }
  for (const c of Object.values(CHARACTERS)) assert.notEqual(t(c.role), c.role);
  assert.equal(t('Fim de jogo! Derrotados: 3'), 'Game over! Defeated: 3');
  setLanguage('pt'); assert.equal(t('Jogar'), 'Jogar');
});
