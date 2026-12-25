import enchantmentData from './enchantments.json' with { type: 'json' };

export const MAX_ENCHANT = 5;
export const META = Object.fromEntries(enchantmentData.map(e => [e.id, e]));
/** Custo do próximo nível: base × nível desejado. */
export const costOf = (id, level) => META[id].cost * (level + 1);
export const spent = levels => Object.entries(levels).reduce((sum, [id, level]) =>
  sum + (META[id] ? META[id].cost * level * (level + 1) / 2 : 0), 0);
export function describe(id, level, lang) {
  const e = META[id], v = Math.abs(e.per * level);
  return e.text[lang].replace('{v}', Math.round((e.raw ? v : v * 100) * 100) / 100);
}

export function buildStats(character, levels = {}) {
  const stats = { ...structuredClone(character), respawn: 2, coinBonus: 0, rerolls: 0, bans: 0, reserves: 0 };
  for (const [id, level] of Object.entries(levels)) {
    const e = META[id];
    if (!e) continue;
    if (e.mode === 'mult') stats[e.stat] *= 1 + e.per * level;
    else if (e.mode === 'cooldown') stats.attack.cooldown *= 1 - e.per * level;
    else stats[e.stat] += e.per * level;
  }
  return stats;
}
