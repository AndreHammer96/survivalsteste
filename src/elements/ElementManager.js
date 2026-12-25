import elementData from '../data/elements.json' with { type: 'json' };
import infusionData from '../data/infusions.json' with { type: 'json' };

const ELEMENTS = Object.fromEntries(elementData.list.map(e => [e.id, e]));
export const infusionOf = (a, b) => infusionData.find(i => [...i.of].sort().join() === [a, b].sort().join());

/** Guarda os elementos de cada poder durante a partida. */
export class ElementManager {
  chosen = {};
  reset() { this.chosen = {}; }
  /** Primeiro poder que já tem nível para uma infusão e ainda não escolheu. */
  pending(levels, spells) {
    return Object.keys(levels).find(id => spells[id].kind !== 'shield' &&
      (this.chosen[id]?.length || 0) < elementData.levels.filter(l => levels[id] >= l).length);
  }
  choose(spell, element) { (this.chosen[spell] ??= []).push(element); }
  icons(spell) { return (this.chosen[spell] || []).map(e => ELEMENTS[e].icon).join(''); }
  options(spell, lang) {
    const [first] = this.chosen[spell] || [];
    return elementData.list.map(e => {
      const mix = first && infusionOf(first, e.id);
      return { id: e.id, icon: e.icon, color: e.color, name: mix ? mix.name : e.name[lang],
        text: (mix || e).text[lang], tag: mix ? `${ELEMENTS[first].name[lang]} + ${e.name[lang]}` : e.name[lang] };
    });
  }
  effects(spell, level = 1) {
    const [a, b] = this.chosen[spell] || [];
    if (!a) return null;
    const fx = { ...(b ? infusionOf(a, b) : ELEMENTS[a]).effects, color: ELEMENTS[b || a].color };
    for (const k of ['burn', 'poison']) if (fx[k]) fx[k] *= 1 + .15 * (level - 1);
    return fx;
  }
}
