import covenantData from './covenants.json' with { type: 'json' };

export const COVENANTS = covenantData;
/** Junta os efeitos dos modificadores ativos: multiplicadores se acumulam. */
export function combine(ids = []) {
  const out = { hp: 1, damage: 1, speed: 1, count: 1, duration: 1, reward: 1, level: 0 };
  for (const c of COVENANTS.filter(c => ids.includes(c.id))) {
    out.reward *= c.reward; out.level += c.level;
    for (const [k, v] of Object.entries(c.fx)) out[k] = typeof v === 'number' && k in out ? out[k] * v : v;
  }
  return out;
}
