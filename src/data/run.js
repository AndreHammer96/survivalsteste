import { ENEMIES } from './enemies.js';
import { WAVES } from './waves.js';
import { MAPS } from './maps.js';
import { DIFFICULTIES } from './difficulties.js';

/** Monta inimigos e ondas de uma partida, sem alterar os dados originais. */
export function buildRun(mapId, difficultyId, mods = {}) {
  const base = DIFFICULTIES[difficultyId], times = k => base[k] * (mods[k] || 1);
  const d = { ...base, hp: times('hp'), damage: times('damage'), speed: times('speed'), count: times('count') };
  const map = { ...MAPS[mapId], inset: mods.inset || 0 };
  const types = Object.fromEntries(Object.entries(ENEMIES).map(([id, e]) => [id, { ...e,
    hp: e.hp * map.power * (e.boss ? d.boss : d.hp), damage: e.damage * (1 + (map.power - 1) * .6) * d.damage,
    speed: e.speed * d.speed, xp: Math.round(e.xp * d.xp) }]));
  const stages = WAVES.terrao.map((s, i) => ({ ...s,
    max: Math.min(78, Math.round(s.max * d.count)), interval: s.interval / d.count,
    types: map.enemy ? { ...s.types, [map.enemy]: i + 2 } : s.types,
    name: i === 4 ? types[map.boss].name : i === 2 ? types[map.mini].name : s.name,
    boss: i === 4 ? map.boss : i === 2 ? map.mini : undefined, final: i === 4, at: s.at }));
  for (const s of stages) for (const k of ['duration', 'at']) if (s[k]) s[k] *= mods.duration || 1;
  types.extra_gigante = { ...types.gigante };
  return { map, types, stages };
}
