import upgradeData from './upgrades.json' with { type: 'json' };

export const xpNeeded = level => 50 + level * 25 + level ** 2 * 5;
export const { rarities: RARITIES, general: UPGRADES, spell: SPELL_UPGRADES } = upgradeData;

/** Retorna a lista de problemas do cadastro (vazia = válido). */
export function validate(data = upgradeData) {
  const errors = [];
  for (const group of ['rarities', 'general', 'spell']) {
    const ids = new Set();
    for (const item of data[group]) {
      if (!item.id || ids.has(item.id)) errors.push(`${group}: id ausente ou repetido (${item.id})`);
      ids.add(item.id);
      if (!item.name?.[0]) errors.push(`${group}.${item.id}: sem nome`);
      if (group === 'rarities') { if (!(item.weight > 0)) errors.push(`${item.id}: peso inválido`); continue; }
      if (!(item.max > 0) || (!item.values && !(item.scale > 0))) errors.push(`${item.id}: max, values ou scale inválido`);
      if (item.values && item.values.length !== data.rarities.length) errors.push(`${item.id}: um valor por raridade`);
    }
  }
  return errors;
}
