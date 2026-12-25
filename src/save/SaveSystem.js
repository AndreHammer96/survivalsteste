const KEY = 'football-survivors:v1';
const empty = () => ({ unlocked: ['terrao'], completed: [], wins: 0, bestTime: null, bestKills: 0,
  coins: 0, owned: ['padrao'], character: 'padrao', meta: {}, history: [],
  settings: { music: .5, sfx: .75, quality: 'alta', actionKey: 'Space', joySide: 'left', language: 'pt' } });

/** Camada de persistência isolada: troque "storage" para usar um backend. */
export class SaveSystem {
  constructor(storage) { this.storage = storage; this.data = empty(); this.load(); }
  load() {
    try { this.data = { ...empty(), ...JSON.parse(this.storage.getItem(KEY)) }; } catch { /* sem save: usa o padrão */ }
  }
  spend(cost) {
    if (this.data.coins < cost) return false;
    this.data.coins -= cost; return true;
  }
  addCoins(n) { this.data.coins += n; const c = this.data.counters ??= {}; c.coins = (c.coins || 0) + n; this.write(); }
  pickCharacter(id, price) {
    const d = this.data;
    if (!d.owned.includes(id)) { if (!this.spend(price)) return false; d.owned.push(id); }
    d.character = id; this.write(); return true;
  }
  buyUpgrade(id, cost, max) {
    const level = this.data.meta[id] || 0;
    if (level >= max || !this.spend(cost)) return false;
    this.data.meta[id] = level + 1; this.write(); return true;
  }
  refund(amount) { this.data.coins += amount; this.data.meta = {}; this.write(); }
  addHistory(entry) { this.data.history = [entry, ...this.data.history].slice(0, 8); this.write(); }
  write() {
    try { this.storage.setItem(KEY, JSON.stringify(this.data)); return true; } catch { return false; }
  }
  /** Guarda o maior valor de cada recorde. */
  record(run) {
    const r = this.data.records ??= {};
    for (const [k, v] of Object.entries(run)) r[k] = Math.max(r[k] || 0, v);
    return this.write();
  }
  completeMap(id, next, { time, kills }) {
    const d = this.data;
    d.completed = [...new Set([...d.completed, id])];
    if (next) d.unlocked = [...new Set([...d.unlocked, next])];
    d.wins++;
    d.bestTime = d.bestTime === null ? time : Math.min(d.bestTime, time);
    d.bestKills = Math.max(d.bestKills, kills);
    return this.write();
  }
}
