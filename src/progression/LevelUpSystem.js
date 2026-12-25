import { RARITIES, SPELL_UPGRADES } from '../data/upgrades.js';

const PERCENT_BASE = ['speed', 'damage', 'pickup']; // somam uma fração do valor original

export class LevelUpSystem {
  taken = {};
  banned = new Set();
  reserved = null;
  uses = { reroll: 0, ban: 0, reserve: 0 };
  owned = () => [];      // poderes em uso: [{ id, name, kind }]
  addMod = () => {};
  lang = () => 0;
  constructor(upgrades, base, stats, health, random = Math.random, extra = () => []) {
    Object.assign(this, { upgrades, base, stats, health, random, extra });
  }
  reset() {
    this.taken = {}; this.banned = new Set(); this.reserved = null;
    this.uses = { reroll: this.stats.rerolls || 0, ban: this.stats.bans || 0, reserve: this.stats.reserves || 0 };
  }
  spend(kind) { if (!(this.uses?.[kind] > 0)) return false; this.uses[kind]--; return true; }
  ban(u) { if (!this.spend('ban')) return false; this.banned.add(u.id); if (this.reserved?.id === u.id) this.reserved = null; return true; }
  reserve(u) { if (!this.spend('reserve')) return false; this.reserved = u; return true; }
  /** Sorte aumenta o peso de tudo que não é Comum. */
  roll() {
    const weights = RARITIES.map((r, i) => r.weight * (i ? 1 + (this.stats.luck || 0) : 1));
    let n = this.random() * weights.reduce((a, b) => a + b, 0);
    return Math.max(0, weights.findIndex(w => (n -= w) < 0));
  }
  value(u, r) { return u.values ? u.values[r] : RARITIES[r].bonus * u.scale; }
  option(u, id, name, apply) {
    const r = this.roll(), v = this.value(u, r), l = this.lang();
    const shown = u.percent || !u.values ? Math.round(v * 100) : v;
    return { id, rarity: RARITIES[r], icon: u.icon, max: u.max, value: v,
      name: name || u.name[l], text: u.text[l].replace('{v}', shown), apply: () => apply(v) };
  }
  apply(u, v) {
    const s = this.stats;
    if (u.stat === 'hp') { this.health.maxHp += v; this.health.hp += v; }
    else if (u.stat === 'cooldown') s.attack.cooldown *= 1 - v;
    else if (u.stat === 'luck') { s.luck += v; s.heartChance += .003; }
    else if (PERCENT_BASE.includes(u.stat)) s[u.stat] += this.base[u.stat] * v;
    else s[u.stat] = (s[u.stat] || 0) + v;
    if (u.stat === 'dodge' || u.stat === 'reduce') s[u.stat] = Math.min(.6, s[u.stat]);
  }
  cards = 3;
  choices(n = this.cards) {
    const extra = this.extra(), unlock = extra.filter(o => o.unlock), l = this.lang();
    const free = id => max => (this.taken[id] || 0) < max;
    // vaga de poder aberta: o sorteio traz somente poderes novos
    let open = unlock;
    if (!unlock.length) {
      const general = this.upgrades.filter(u => free(u.id)(u.max))
        .map(u => () => this.option(u, u.id, null, v => this.apply(u, v)));
      const spells = this.owned().flatMap(spell => SPELL_UPGRADES
        .filter(u => (!u.kinds || u.kinds.includes(spell.kind)) && free(`mod:${spell.id}:${u.id}`)(u.max))
        .map(u => () => ({ ...this.option(u, `mod:${spell.id}:${u.id}`, `${spell.name}: ${u.name[l]}`,
          v => this.addMod(spell.id, u.id, v)), spell: spell.id })));
      open = [...extra.map(o => () => o), ...general, ...spells];
    }
    const pool = [...open], out = [], allowed = o => !this.banned?.has(o.id) && !out.some(x => x.id === o.id);
    // carta guardada volta primeiro (menos quando o sorteio é só de poderes novos)
    if (this.reserved && !unlock.length) out.push(this.reserved);
    // uma das cartas é sempre o nível de um poder, para as infusões serem alcançáveis
    const ups = unlock.length ? [] : extra;
    if (ups.length) {
      const up = ups[this.random() * ups.length | 0];
      if (allowed(up)) out.push(up);
      pool.splice(pool.findIndex(p => typeof p === 'function' && p() === up), 1);
    }
    while (out.length < n && pool.length) {
      const [pick] = pool.splice(this.random() * pool.length | 0, 1);
      const option = typeof pick === 'function' ? pick() : pick;
      if (allowed(option)) out.push(option);
    }
    return out;
  }
  choose(u) {
    this.taken[u.id] = (this.taken[u.id] || 0) + 1;
    if (this.reserved?.id === u.id) this.reserved = null;
    u.apply(this.stats, this.health, this.base);
  }
}
