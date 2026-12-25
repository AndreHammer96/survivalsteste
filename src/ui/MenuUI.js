import { CHARACTERS } from '../data/characters.js';
import { META, MAX_ENCHANT, costOf, spent, describe } from '../data/meta.js';
import { MAPS } from '../data/maps.js';
import { SKILLS, SKILL_ICONS } from '../data/skills.js';
import { STORIES } from '../data/stories.js';
import { COVENANTS, combine } from '../data/covenants.js';
import { RARITIES } from '../data/upgrades.js';
import { QUESTS, CATEGORIES } from '../quests/QuestManager.js';
import { SKINS } from '../data/skins.js';
import { MapManager } from '../maps/MapManager.js';
import { MAP_INFO } from '../data/mapInfo.js';
import { TAB_HELP } from '../data/tabHelp.js';
import { drawHero } from './HeroArt.js';
import { t, isEnglish } from './i18n.js';

const clock = s => `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
function el(tag, className = '', text = '', ...kids) {
  const node = document.createElement(tag);
  node.className = className; node.textContent = text;
  if (kids.length) node.append(...kids);
  return node;
}

export class MenuUI {
  tab = null;
  constructor({ getMap, setup, play, quests, save, panel, stage, hero, heroName, onMap, onChange }) {
    Object.assign(this, { getMap, setup, play, quests, save, panel, stage, hero, heroName, onMap, onChange });
  }
  toggle(tab) { this.tab = this.tab === tab ? null : tab; this.view = null; this.render(); }
  button(label, action, disabled = false) {
    const b = el('button', '', t(label));
    b.disabled = disabled;
    b.onclick = () => { action(); this.onChange(); this.render(); };
    return b;
  }
  row(text, label, action, disabled) {
    const row = el('div', 'row', '', el('span', '', t(text)));
    if (label) row.append(this.button(label, action, disabled));
    return row;
  }
  characters() {
    const d = this.save.data, id = this.view || d.character, c = CHARACTERS[id], skill = SKILLS[c.startSkill];
    const owned = d.owned.includes(id), using = d.character === id;
    const art = el('canvas'); drawHero(art, this.dressed(id));
    const info = el('div', 'info', '',
      el('h2', '', c.name), el('p', '', STORIES[id][isEnglish() ? 1 : 0]),
      el('div', 'power', '', el('span', 'orb', SKILL_ICONS[c.startSkill]),
        el('div', '', '', el('b', '', t(skill.name)), el('small', '', t(skill.text)))),
      el('small', '', t(`${c.role}. HP ${c.hp}, velocidade ${c.speed}, dano ${c.damage}`)),
      el('small', '', c.passive[isEnglish() ? 1 : 0]),
      el('small', '', t(`Moedas: ${d.coins}`)),
      this.button(using ? 'Em campo' : owned ? 'Escalar' : `Contratar (${c.price})`,
        () => this.save.pickCharacter(id, c.price), using || (!owned && d.coins < c.price)));
    const grid = el('div', 'grid', '', ...Object.entries(CHARACTERS).map(([key, hero]) => {
      const tile = el('button', `tile${key === id ? ' on' : ''}${d.owned.includes(key) ? '' : ' locked'}`);
      const face = el('canvas'); drawHero(face, hero); tile.append(face); tile.title = hero.name;
      tile.onclick = () => { this.view = key; this.render(); };
      return tile;
    }));
    const worn = d.equipped?.[id] || null;
    const skins = el('div', 'grid', '', ...[null, ...Object.keys(SKINS)].map(skin => {
      const open = !skin || d.skins?.includes(skin);
      const tile = el('button', `tile${skin === worn ? ' on' : ''}${open ? '' : ' locked'}`);
      const face = el('canvas'); drawHero(face, this.dressed(id, skin)); tile.append(face);
      tile.title = skin ? SKINS[skin].name[isEnglish() ? 1 : 0] : c.name; tile.disabled = !open;
      tile.onclick = () => { d.equipped[id] = skin; this.save.write(); this.render(); };
      return tile;
    }));
    return el('div', 'sheet', '', art, info, el('div', '', '', grid, el('h3', '', 'Skins'), skins, el('small', '', t('Skins são liberadas por Quests'))));
  }
  dressed(id, skin = this.save.data.equipped?.[id]) {
    const c = CHARACTERS[id];
    return skin && SKINS[skin] ? { ...c, colors: { ...c.colors, ...SKINS[skin].colors } } : c;
  }
  questRows() {
    const lang = isEnglish() ? 1 : 0, label = { locked: '🔒', available: '○', active: '◐', done: '✅' };
    const reward = r => r.coins ? `💰 ${r.coins}` : r.character ? CHARACTERS[r.character].name : r.skin ? SKINS[r.skin].name[lang]
      : r.difficulty ? (lang ? 'Legend difficulty' : 'Dificuldade Lenda') : r.title[lang];
    return [...Object.entries(CATEGORIES).flatMap(([cat, name]) => [el('h3', '', name[lang]),
      ...QUESTS.filter(q => q.cat === cat).map(q => this.row(
        `${label[this.quests.state(q)]} ${q.icon} ${q.name[lang]}: ${q.text[lang]} (${Math.floor(this.quests.progress(q))}/${q.target}). ${reward(q.reward)}`))]),
      el('h3', '', lang ? 'History' : 'Histórico'),
      ...this.save.data.questLog.slice(-5).reverse().map(h => this.row(`${h.date}: ${QUESTS.find(q => q.id === h.id).name[lang]}`))];
  }
  extras() {
    const d = this.save.data, lang = isEnglish() ? 1 : 0;
    if (this.tab === 'covenants') {
      const mods = combine(d.covenants);
      return [this.row(`${lang ? 'Difficulty' : 'Dificuldade'} +${mods.level}, ${lang ? 'coins' : 'moedas'} x${mods.reward.toFixed(2)}`),
        ...COVENANTS.map(c => {
          const on = d.covenants?.includes(c.id), locked = (d.counters?.wins || 0) < (c.wins || 0);
          return this.row(`${c.icon} ${c.name[lang]}: ${c.text[lang]} (+${c.level}, x${c.reward})${locked ? ` 🔒 ${c.wins} ${lang ? 'win(s)' : 'vitória(s)'}` : ''}`,
            on ? 'Desativar' : 'Ativar', () => { d.covenants = on ? d.covenants.filter(x => x !== c.id) : [...(d.covenants || []), c.id]; this.save.write(); }, locked);
        })];
    }
    if (this.tab === 'skills') return Object.values(SKILLS).map(s => {
      const open = !s.quest || this.quests.done(s.quest);
      return this.row(`${open ? s.icon : '🔒'} ${t(s.name)}: ${t(s.text)}${open ? '' : ` (Quest: ${QUESTS.find(q => q.id === s.quest).name[lang]})`}`);
    });
    return [this.row(`Skins: ${d.skins.length}/${Object.keys(SKINS).length}. Quests: ${d.questLog.length}/${QUESTS.length}. ${lang ? 'Elements' : 'Elementos'}: ${d.usedElements?.length || 0}/5`),
      this.row(`${lang ? 'Rarities' : 'Raridades'}: ${RARITIES.map(r => r.name[lang]).join(', ')}`),
      ...d.owned.map(id => this.row(CHARACTERS[id].name))];
  }
  /** Miniatura feita com o próprio desenho do campo. */
  preview(id) {
    const map = MAPS[id], canvas = el('canvas', 'thumb'), ctx = canvas.getContext('2d');
    canvas.width = 360; canvas.height = 220;
    const w = map.width + 80, h = w * 220 / 360, view = { x: -40, y: (map.height - h) / 2, w, h };
    ctx.scale?.(360 / w, 360 / w); ctx.translate?.(-view.x, -view.y);
    new MapManager(map).draw(ctx, view, 0);
    return canvas;
  }
  maps() {
    const d = this.save.data, lang = isEnglish() ? 1 : 0, chosen = this.getMap(), id = this.view || chosen;
    const stars = n => el('span', 'stars', '★'.repeat(n) + '☆'.repeat(3 - n));
    const cards = Object.entries(MAPS).map(([key, m]) => {
      const open = d.unlocked.includes(key);
      const card = el('button', `mapcard${key === id ? ' on' : ''}${open ? '' : ' locked'}`, '', this.preview(key),
        el('b', '', `${open ? '' : '🔒 '}${key === chosen ? '✔ ' : ''}${t(m.name)}`), stars(MAP_INFO[key].stars),
        el('small', '', open ? '' : lang ? 'Beat the previous map' : 'Vença o mapa anterior'));
      card.onclick = () => { this.view = key; this.render(); };
      return card;
    });
    const m = MAPS[id], info = MAP_INFO[id], open = d.unlocked.includes(id), extra = Math.round((m.power - 1) * 100);
    const fact = (title, value) => el('div', '', '', el('small', '', title), el('b', '', value));
    const detail = el('div', 'detail', '', el('h2', '', t(m.name)), this.preview(id), el('p', '', info.text[lang]),
      el('div', 'facts', '', fact(lang ? 'Difficulty' : 'Dificuldade', '★'.repeat(info.stars)),
        fact(lang ? 'Size' : 'Tamanho', info.size[lang]), fact(lang ? 'Ground' : 'Terreno', info.ground[lang])),
      el('p', '', lang ? '🟤 Mud slows everyone; rocks block the way.' : '🟤 O barro deixa todos lentos e as pedras bloqueiam.'),
      el('p', '', extra ? `💪 ${lang ? `Enemies ${extra}% tougher` : `Inimigos ${extra}% mais resistentes`}` : lang ? '💪 Standard enemies' : '💪 Inimigos no padrão'),
      this.button(open ? '▶ Selecionar' : 'bloqueado', () => { this.onMap(id); this.tab = null; }, !open));
    const art = el('canvas', 'mascot'); drawHero(art, this.dressed(d.character));
    return el('div', 'mapsheet', '', art, el('div', 'mapgrid', '', ...cards), detail);
  }
  settings() {
    const s = this.save.data.settings;
    const option = (key, title, values) => {
      const i = values.findIndex(([v]) => v === s[key]);
      return this.row(`${title}: ${values[i]?.[1]}`, 'Mudar', () => { s[key] = values[(i + 1) % values.length][0]; this.save.write(); });
    };
    const volume = [0, .25, .5, .75, 1].map(v => [v, v ? `${v * 100}%` : 'desligado']);
    return [option('music', 'Música', volume), option('sfx', 'Efeitos sonoros', volume),
      option('quality', 'Qualidade gráfica', [['alta', 'alta'], ['baixa', 'baixa (celular fraco)']]),
      option('actionKey', 'Tecla do carrinho', [['Space', 'Espaço'], ['KeyE', 'E'], ['KeyF', 'F']]),
      option('joySide', 'Joystick', [['left', 'à esquerda'], ['right', 'à direita']]),
      ...(this.paused ? [] : [this.row(`Idioma: ${s.language === 'en' ? 'English' : 'Português'}`, 'Mudar', () => {
        s.language = s.language === 'en' ? 'pt' : 'en'; this.save.write(); location.reload();
      })]),
      this.row('Mover: WASD ou setas. Andar: Shift. Pausa: Esc ou P.')];
  }
  rows() {
    if (this.tab === 'settings') return this.settings();
    if (this.tab === 'characters') return [this.characters()];
    if (this.tab === 'quests') return this.questRows();
    if (['covenants', 'skills', 'collection'].includes(this.tab)) return this.extras();
    const d = this.save.data;
    if (this.tab === 'maps') return [this.maps()];
    if (this.tab === 'upgrades') {
      const lang = isEnglish() ? 1 : 0, total = spent(d.meta);
      return [this.row(`Moedas: ${d.coins}`, `Reembolsar (${total})`, () => this.save.refund(total), !total || this.paused),
        ...Object.entries(META).map(([id, u]) => {
          const level = d.meta[id] || 0, cost = costOf(id, level), full = level >= MAX_ENCHANT;
          const now = level ? describe(id, level, lang) : '—', next = full ? '' : ` → ${describe(id, level + 1, lang)}`;
          return this.row(`${u.icon} ${u.name[lang]} ${level}/${MAX_ENCHANT}: ${now}${next}`, full ? 'Máximo' : `Comprar (${cost})`,
            () => this.save.buyUpgrade(id, cost, MAX_ENCHANT), full || d.coins < cost);
        })];
    }
    const r = d.records || {};
    return [
      this.row(`Vitórias: ${d.wins}. Melhor pontuação: ${r.score || 0}. Maior nível: ${r.maxLevel || 0}`),
      this.row(`Maior sobrevivência: ${clock(r.longestTime || 0)}. Mais derrotados: ${r.mostKills || 0}. Ciclos: ${r.cycles || 0}`),
      ...d.history.map(h => this.row(`${h.won ? 'Vitória' : 'Derrota'}: ${MAPS[h.map].name}, ${CHARACTERS[h.character].name}, ${clock(h.time)}, ${h.kills} derrotados`)),
    ];
  }
  render() {
    const d = this.save.data, c = this.dressed(d.character);
    drawHero(this.hero, c); this.heroName.textContent = d.title ? `${c.name} · ${d.title[isEnglish() ? 1 : 0]}` : c.name;
    this.stage.hidden = !!this.tab || !!this.paused;
    this.panel.hidden = !this.tab;
    this.panel.parentElement?.classList?.toggle('tabbed', !!this.tab);
    this.panel.classList?.toggle('wide', this.tab === 'maps');
    for (const id of ['lobby', 'maps', 'characters', 'upgrades', 'skills', 'covenants', 'collection', 'quests', 'stats', 'settings'])
      document.getElementById?.(`tab-${id}`)?.classList?.toggle('on', id === (this.tab || 'lobby'));
    for (const id of ['prev', 'next']) { const b = document.getElementById?.(id); if (b) b.hidden = d.owned.length < 2; }
    // Jogar e as escolhas da partida existem só no lobby (na pausa, "Continuar" permanece)
    this.setup.hidden = !!this.tab || !!this.paused;
    this.play.hidden = !!this.tab && !this.paused;
    if (this.tab) this.panel.replaceChildren(el('p', 'help', TAB_HELP[this.tab][isEnglish() ? 1 : 0]), ...this.rows());
  }
}
