import spellData from './spells.json' with { type: 'json' };

export const SKILLS = spellData;
export const MAX_SKILL_LEVEL = 10;
export const MAX_SLOTS = 4;
/** 1 poder no início e mais um nos níveis 5, 10 e 15. */
export const slotsFor = level => Math.min(MAX_SLOTS, 1 + Math.floor(level / 5));
export const SKILL_ICONS = Object.fromEntries(Object.entries(SKILLS).map(([id, s]) => [id, s.icon]));
