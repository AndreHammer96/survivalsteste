import questData from '../data/quests.json' with { type: 'json' };

export const QUESTS = questData;
export const CATEGORIES = { mission: ['Mapas', 'Missions'], wizards: ['Personagens', 'Characters'], spells: ['Poderes', 'Spells'],
  outfits: ['Uniformes', 'Outfits'], scrolls: ['Scrolls', 'Scrolls'], ascension: ['Evolução', 'Ascension'], misc: ['Diversas', 'Misc'] };

/** Progresso permanente: nunca é zerado quando a partida acaba. */
export class QuestManager {
  onComplete = () => {};
  constructor(save) {
    this.save = save;
    const d = save.data;
    d.counters ??= {}; d.questLog ??= []; d.skins ??= []; d.equipped ??= {}; d.difficulties ??= [];
  }
  done(id) { return this.save.data.questLog.some(q => q.id === id); }
  progress(quest) {
    const value = quest.stat === 'main' ? this.save.data.questLog.filter(q => q.id !== 'lenda').length : this.save.data.counters[quest.stat] || 0;
    return Math.min(quest.target, value);
  }
  state(quest) {
    if (this.done(quest.id)) return 'done';
    if (quest.requires?.some(id => !this.done(id))) return 'locked';
    return this.progress(quest) > 0 ? 'active' : 'available';
  }
  add(stat, n = 1) { const c = this.save.data.counters; c[stat] = (c[stat] || 0) + n; this.check(); }
  /** Para marcas que valem o maior valor (tempo, nível). */
  best(stat, value) { const c = this.save.data.counters; if (value > (c[stat] || 0)) { c[stat] = value; this.check(); } }
  element(id) {
    const used = this.save.data.usedElements ??= [];
    if (!used.includes(id)) { used.push(id); this.best('elements', used.length); }
  }
  check() {
    for (const q of QUESTS) {
      if (this.state(q) === 'locked' || this.done(q.id) || this.progress(q) < q.target) continue;
      const d = this.save.data, r = q.reward;
      d.questLog.push({ id: q.id, date: new Date().toISOString().slice(0, 10) });
      if (r.coins) d.coins += r.coins;
      if (r.character && !d.owned.includes(r.character)) d.owned.push(r.character);
      if (r.skin) d.skins.push(r.skin);
      if (r.difficulty) d.difficulties.push(r.difficulty);
      if (r.title) d.title = r.title;
      this.save.write();
      this.onComplete(q);
    }
  }
}
