import { EventBus } from './core/EventBus.js';
import { GameManager } from './core/GameManager.js';
import { InputManager, JOY_RADIUS } from './input/InputManager.js';
import { PlayerController } from './player/PlayerController.js';
import { CameraController } from './camera/CameraController.js';
import { MapManager } from './maps/MapManager.js';
import { HealthSystem } from './combat/HealthSystem.js';
import { CombatSystem } from './combat/CombatSystem.js';
import { EnemyController } from './enemies/EnemyController.js';
import { EnemySpawner } from './enemies/EnemySpawner.js';
import { ENEMIES } from './data/enemies.js';
import { ExperienceSystem } from './progression/ExperienceSystem.js';
import { LevelUpSystem } from './progression/LevelUpSystem.js';
import { UPGRADES } from './data/upgrades.js';
import { SkillSystem } from './skills/SkillSystem.js';
import { SKILLS, SKILL_ICONS, MAX_SLOTS } from './data/skills.js';
import { WaveManager } from './waves/WaveManager.js';
import { WAVES } from './data/waves.js';
import { BossSystem } from './boss/BossSystem.js';
import { SaveSystem } from './save/SaveSystem.js';
import { buildRun } from './data/run.js';
import { DIFFICULTIES } from './data/difficulties.js';
import { InfiniteModeManager } from './infinite/InfiniteModeManager.js';
import { MenuUI } from './ui/MenuUI.js';
import { buildStats } from './data/meta.js';
import { AudioManager } from './audio/AudioManager.js';
import { ItemSystem, ITEMS } from './items/ItemSystem.js';
import { Pool } from './core/Pool.js';
import { t, isEnglish, setLanguage, translatePage } from './ui/i18n.js';
import { ElementManager } from './elements/ElementManager.js';
import { ObjectiveManager } from './objectives/ObjectiveManager.js';
import { Crowd } from './maps/Crowd.js';
import { ScrollManager } from './scrolls/ScrollManager.js';
import { RARITIES } from './data/upgrades.js';
import { QuestManager } from './quests/QuestManager.js';
import { SKINS } from './data/skins.js';
import { combine } from './data/covenants.js';
import { MAPS } from './data/maps.js';
import { CHARACTERS } from './data/characters.js';

const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
const bus = new EventBus(), game = new GameManager(bus);
const input = new InputManager(bus, canvas, window);
const map = new MapManager(MAPS.terrao), camera = new CameraController();
const stats = structuredClone(CHARACTERS.padrao); // atributos da partida
const player = new PlayerController(stats, MAPS.terrao.width / 2, MAPS.terrao.height / 2);
let dpr = 1, dying = 0;
const health = new HealthSystem(stats, bus), combat = new CombatSystem(bus, stats);
const experience = new ExperienceSystem(bus, stats);
const levels = new LevelUpSystem(UPGRADES, CHARACTERS.padrao, stats, health, Math.random, () => skills.options(experience.level));
levels.owned = () => Object.keys(skills.levels).map(id => ({ id, name: t(SKILLS[id].name), kind: SKILLS[id].kind }));
levels.addMod = (id, stat, value) => skills.addMod(id, stat, value);
levels.lang = () => isEnglish() ? 1 : 0;
const elements = new ElementManager();
const objectives = new ObjectiveManager(bus), crowd = new Crowd(), scrolls = new ScrollManager(bus, stats, health);
bus.on('objectiveEnd', ({ success, objective }) => {
  if (!success) return;
  scrolls.goals++;
  if (objective.chest) scrolls.chests.push({ x: player.x + 110, y: player.y });
});

function card({ color, icon, title, text, tag }, onClick) {
  const b = document.createElement('button'), orb = document.createElement('span'), name = document.createElement('b');
  const small = document.createElement('small'), label = document.createElement('em');
  b.className = 'card'; b.style.borderColor = orb.style.borderColor = label.style.color = color;
  orb.className = 'orb'; orb.textContent = icon; name.textContent = title; small.textContent = text; label.textContent = tag;
  b.append(orb, name, small, label);
  b.onclick = onClick;
  return b;
}

function openChest() {
  const lang = isEnglish() ? 1 : 0;
  const found = scrolls.options(RARITIES, () => levels.roll(), Object.keys(skills.levels).map(id => SKILLS[id].kind), lang);
  if (!found.length) return;
  game.levelUp();
  audio.play('item');
  $('tools').hidden = true;
  $('leveltitle').textContent = lang ? '🎁 Chest opened! Pick a Scroll' : '🎁 Baú aberto! Escolha um Scroll';
  $('choices').replaceChildren(...found.map(s => card({ color: s.rarity.color, icon: s.icon, title: s.name, text: s.text, tag: s.rarity.name[lang].toUpperCase() },
    () => { scrolls.take(s); quests.add('scrolls'); afterChoice(); })));
}
bus.on('objectiveStart', o => { banner = 2.5; $('banner').textContent = o.name[isEnglish() ? 1 : 0]; audio.play('boss'); });
bus.on('objectiveEnd', ({ success, levels: won }) => {
  experience.bonus += won; banner = 2.5;
  $('banner').textContent = isEnglish() ? (success ? 'Objective complete! +3 levels' : 'Objective failed')
    : (success ? 'Objetivo concluído! +3 níveis' : 'Objetivo perdido');
  if (success) audio.play('victory');
});

/** Depois de uma escolha, abre a infusão pendente ou volta ao jogo. */
function afterChoice() {
  $('tools').hidden = true;
  const spell = elements.pending(skills.levels, SKILLS);
  if (!spell) { game.play(); return; }
  const lang = isEnglish() ? 1 : 0;
  $('leveltitle').textContent = `${lang ? 'Infusion' : 'Infusão'}: ${t(SKILLS[spell].name)}`;
  $('choices').replaceChildren(...elements.options(spell, lang).map(o => card({ color: o.color, icon: o.icon, title: o.name, text: o.text, tag: o.tag },
    () => { elements.choose(spell, o.id); quests.element(o.id); skillKey = ''; afterChoice(); })));
}
const capsules = Array.from({ length: 20 }, () => document.createElement('i'));
$('xpbar').replaceChildren?.(...capsules);
bus.on('action', () => { if (game.state === 'playing') skills.activate(); });
$('action').addEventListener('pointerdown', () => bus.emit('action'));
const enemies = new EnemyController(ENEMIES), spawner = new EnemySpawner(enemies);
const waves = new WaveManager(WAVES.terrao, bus, spawner);
let banner = 0, intro = 0, seenBoss = null, victory = 0;
const bosses = new BossSystem(combat, spawner);
let storage; try { storage = window.localStorage; } catch { /* bloqueado: joga sem salvar */ }
const save = new SaveSystem(storage);
if (save.data.completed.includes('terrao')) $('message').textContent = t(`Terrão concluído! Vitórias: ${save.data.wins}`);
const infinite = new InfiniteModeManager();
function history() {
  save.addHistory({ map: mapId, character: save.data.character, difficulty: difficultyId,
    time: Math.floor(game.time), kills: combat.kills, level: experience.level, won: infinite.active || game.state === 'won' });
}
function record() {
  save.write(); // guarda o progresso das quests
  const coins = Math.floor(combat.kills / 10 * (1 + (stats.coinBonus || 0))) - paidKills; // 1 moeda a cada 10 derrotados
  if (coins > 0) { paidKills += coins; save.addCoins(coins); }
  const run = { time: Math.floor(game.time), kills: combat.kills, level: experience.level };
  save.record({ longestTime: run.time, mostKills: run.kills, maxLevel: run.level, cycles: infinite.completed, score: infinite.score(run) });
}
function nextCycle() {
  const next = infinite.next();
  enemies.types = next.types; waves.stages = limit(next.stages);
  waves.reset(); objectives.reset(); bosses.reset(); seenBoss = null; intro = victory = 0;
  banner = 3; $('banner').textContent = t(`Modo infinito: ciclo ${infinite.cycle}`);
}
bus.on('victory', () => {
  save.addCoins(Math.round(100 * (1 + (stats.coinBonus || 0)))); // recompensa especial do chefão
  if (infinite.active) { nextCycle(); record(); return; } // no infinito o próximo ciclo começa direto
  victory = .001;
  enemies.pool.each(e => combat.burst(e.x, e.y, e.cfg.shirt, 6));
  enemies.pool.clear(); combat.objects.clear();
  save.completeMap(mapId, MAPS[mapId].next, { time: Math.round(game.time), kills: combat.kills });
  fillMaps(mapId);
});
bus.on('stage', s => {
  banner = 3; $('banner').textContent = t(s.name);
});
const skills = new SkillSystem({ stats, base: CHARACTERS.padrao, player, health, combat, enemies, map });

function fill(select, entries, chosen) {
  select.replaceChildren(...entries.map(([value, text, disabled]) => Object.assign(document.createElement('option'), { value, textContent: t(text), disabled })));
  select.value = chosen;
}
const fillMaps = chosen => fill($('mapsel'), Object.entries(MAPS).map(([id, m]) => {
  const open = save.data.unlocked.includes(id);
  return [id, open ? m.name : `${m.name} (bloqueado)`, !open];
}), chosen);
let mapId = 'terrao';
fillMaps(mapId);

$('mapsel').onchange = () => { map.map = MAPS[$('mapsel').value]; };

const fillCharacters = () => fill($('charsel'), save.data.owned.map(id => [id, CHARACTERS[id].name, false]), save.data.character);
fillCharacters();
$('charsel').onchange = () => { save.pickCharacter($('charsel').value, 0); menu.render(); };
const items = new ItemSystem(bus, stats);
const audio = new AudioManager(save.data.settings, window.AudioContext || window.webkitAudioContext);
function applySettings() {
  const s = save.data.settings;
  input.actionKey = s.actionKey; input.joySide = s.joySide;
  $('action').style.right = s.joySide === 'left' ? '24px' : 'auto';
  $('action').style.left = s.joySide === 'left' ? 'auto' : '24px';
  if (lowQuality !== (s.quality === 'baixa')) {
    lowQuality = s.quality === 'baixa';
    combat.particles = new Pool(lowQuality ? 40 : 150);
    resize();
  }
}
const limit = stages => stages.map(s => ({ ...s, max: Math.round(s.max * (lowQuality ? .6 : 1)) }));
addEventListener('pointerdown', () => audio.unlock());
addEventListener('keydown', () => audio.unlock());
bus.on('sfx', name => audio.play(name));
bus.on('kill', () => audio.play('kill'));
bus.on('pickup', p => { combat.burst(p.x, p.y, p.color, 14); audio.play('item'); });
bus.on('dead', () => audio.play('defeat'));
bus.on('victory', () => audio.play('victory'));
bus.on('stage', s => { if (s.boss) audio.play('boss'); });
bus.on('state', s => { audio.playing = s === 'playing'; if (s === 'levelup') audio.play('level'); });

const quests = new QuestManager(save);
const fillDiffs = chosen => fill($('diffsel'), Object.entries(DIFFICULTIES)
  .filter(([id, d]) => !d.locked || save.data.difficulties.includes(id)).map(([id, d]) => [id, d.name, false]), chosen);
let toastTimer;
quests.onComplete = q => {
  $('toast').textContent = `${q.icon} ${isEnglish() ? 'Quest complete' : 'Quest concluída'}: ${q.name[isEnglish() ? 1 : 0]}`;
  $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4000);
  fillDiffs($('diffsel').value || 'normal'); fillCharacters();
};
bus.on('kill', k => { quests.add('kills'); if (k.boss) quests.add('bosses'); });
bus.on('sfx', name => { if (name === 'hit') quests.add('hits'); });
bus.on('victory', () => quests.add('wins'));
bus.on('objectiveEnd', ({ success }) => { if (success) quests.add('objectives'); });
function countGoals() {
  const { width, height } = map.map;
  combat.balls.each(b => {
    if (!b.hits.goal && (b.x < 80 || b.x > width - 80) && Math.abs(b.y - height / 2) < 120) { b.hits.goal = true; quests.add('goals'); }
  });
}
const menu = new MenuUI({ getMap: () => $('mapsel').value || 'terrao', setup: $('setup'), play: $('play'), quests, save, panel: $('panel'), stage: $('stagebox'), hero: $('hero'), heroName: $('heroname'), onChange: () => { fillCharacters(); applySettings(); },
  onMap: id => { $('mapsel').value = id; $('mapsel').onchange(); } });
$('tab-lobby').onclick = () => { menu.tab = null; menu.render(); };
function stepCharacter(dir) {
  const owned = save.data.owned, i = owned.indexOf(save.data.character);
  save.pickCharacter(owned[(i + dir + owned.length) % owned.length], 0);
  fillCharacters(); menu.render();
}
$('prev').onclick = () => stepCharacter(-1);
$('next').onclick = () => stepCharacter(1);
applySettings();
setLanguage(save.data.settings.language);
translatePage(document.body || {});
fillCharacters(); fillMaps(mapId); menu.render();
fillDiffs('normal');
// celular: em pé o jogo pausa e pede para girar
window.matchMedia?.('(orientation: portrait) and (pointer: coarse)').addEventListener('change', e => { if (e.matches) game.pause(); });
for (const tab of ['maps', 'characters', 'upgrades', 'skills', 'covenants', 'collection', 'quests', 'stats', 'settings']) $(`tab-${tab}`).onclick = () => menu.toggle(tab);

let paidKills = 0, difficultyId = 'normal';
let mods = combine(), extraTimer = 0;
skills.unlocked = id => quests.done(id);
bus.on('reset', () => {
  mods = combine(save.data.covenants); extraTimer = mods.extraBoss || 0;
  paidKills = 0; difficultyId = $('diffsel').value || 'normal';
  mapId = $('mapsel').value || 'terrao';
  const run = buildRun(mapId, $('diffsel').value || 'normal', mods);
  infinite.reset(run);
  map.map = run.map; enemies.types = run.types; waves.stages = limit(run.stages);
  $('mapname').textContent = t(run.map.name);
  Object.assign(stats, buildStats(CHARACTERS[save.data.character], mods.noMeta ? {} : save.data.meta));
  stats.coinBonus = (1 + stats.coinBonus) * mods.reward - 1;
  levels.cards = mods.cards || 3;
  Object.assign(stats.colors, SKINS[save.data.equipped[save.data.character]]?.colors);
  experience.reset(); items.reset(); levels.reset(); skills.reset(); elements.reset(); objectives.reset(); scrolls.reset(); skills.elements = elements; combat.enemies = enemies; waves.reset(); bosses.reset(); banner = intro = victory = respawn = 0; seenBoss = null;
  health.reset(); combat.reset(); spawner.reset(); enemies.pool.clear(); dying = 0;
  Object.assign(player, { x: run.map.width / 2, y: run.map.height / 2, kicking: 0 });
  if (stats.startSkill) { skills.levels[stats.startSkill] = 1; skills.timers[stats.startSkill] = 0; }
});
let respawn = 0, skillKey = '';
bus.on('lifeLost', () => {
  respawn = stats.respawn ?? 2;
  combat.objects.clear();
  enemies.pool.each(e => { // afasta quem está perto ao perder uma vida
    const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy) || 1;
    if (d < 250) { e.kx = dx / d * 900; e.ky = dy / d * 900; }
  });
});

function step(dt) {
  if (health.dead) { // animação de derrota antes da tela final
    if ((dying += dt) >= 1.2) game.setState('over');
    return;
  }
  if (respawn > 0) { // jogo parado; depois explode em volta do jogador
    if ((respawn -= dt) <= 0) {
      skills.around(player.x, player.y, 220, (e, dx, dy) => { combat.hit(e, 40, dx, dy); e.kx = dx * 700; e.ky = dy * 700; });
      skills.ring(220, '#ffd23f'); combat.burst(player.x, player.y, '#ff7a1a', 30); audio.play('boom');
      health.invulnerable = 1.5;
    }
    return;
  }
  if (intro > 0) { intro -= dt; return; } // apresentação do chefão
  if (victory) { // comemoração: gira e solta confete
    const before = victory; victory += dt;
    player.kick(victory * 12);
    if ((before * 4 | 0) !== (victory * 4 | 0)) for (const c of ['#ffd23f', '#35e0ff', '#ff6bf0']) combat.burst(player.x, player.y, c, 10);
    combat.particles.each(p => { p.x += p.vx * dt; p.y += p.vy * dt; if ((p.life -= dt) <= 0) p.active = false; });
    if (victory >= 3.5) game.setState('won');
    return;
  }
  game.update(dt);
  const before = { hp: health.hp, lives: health.lives };
  health.update(dt);
  player.update(dt, input, map);
  banner -= dt;
  spawner.hpScale = infinite.hpScale(experience.level);
  waves.update(dt, player, map.map, camera);
  if (victory) return;
  enemies.target = waves.gathering ? waves.spot : null;
  if (waves.boss && waves.boss !== seenBoss) { seenBoss = waves.boss; intro = banner = 3; return; }
  if (waves.stage.final) bosses.update(dt, waves.boss, waves.stage, player, map.map, camera);
  enemies.update(dt, player, map, health, combat);
  items.update(dt, player, health);
  skills.update(dt);
  combat.update(dt, player, enemies, health);
  countGoals();
  quests.best('time', Math.floor(game.time));
  quests.best('level', experience.level);
  crowd.update(dt, player, map.map, combat);
  if (mods.extraBoss && !waves.stage.boss && (extraTimer -= dt) <= 0) {
    extraTimer = mods.extraBoss;
    spawner.spawnAt('extra_gigante', waves.stage, player, map.map, camera);
  }
  // Sem substituições: nada recupera vida (perder uma vida ainda enche o HP)
  if (mods.noHeal && health.lives >= before.lives) { health.hp = Math.min(health.hp, before.hp); health.lives = before.lives; }
  objectives.update(dt, { player, map: map.map, enemies, combat, health, blocked: !!waves.stage.final, dt,
    hasBall: Object.keys(skills.levels).some(id => ['aimed', 'bomb', 'radial'].includes(SKILLS[id].kind)) });
  experience.update(dt, player, health);
  if (!health.dead && scrolls.update(dt, player, enemies, combat)) { openChest(); return; }
  if (!health.dead && experience.canLevel) offerUpgrades();
}

let rewardTitle = '';
function offerUpgrades() {
  const fromEvent = experience.bonus > 0;
  experience.levelUp();
  rewardTitle = fromEvent ? `${isEnglish() ? 'Event reward' : 'Recompensa do evento'} (${3 - experience.bonus % 3}/3)` : '';
  scrolls.onLevel();
  const options = levels.choices();
  if (!options.length) { health.hp = health.maxHp; return; } // tudo no máximo
  game.levelUp();
  showUpgrades(options);
  $('leveltitle').textContent = rewardTitle || t('Subiu de nível!');
  $('choices').hidden = $('tools').hidden = true;
  setTimeout(() => {
    $('choices').hidden = $('tools').hidden = false;
    $('leveltitle').textContent = rewardTitle || t(options.some(o => o.unlock) ? 'Novo poder!' : 'Subiu de nível! Escolha uma melhoria');
  }, 2000);
}

/** Cartas de nível; "mode" indica se o próximo clique bloqueia ou guarda a carta. */
function showUpgrades(options, mode = null) {
  const lang = isEnglish() ? 1 : 0;
  $('leveltitle').textContent = rewardTitle || t(options.some(o => o.unlock) ? 'Novo poder!' : 'Subiu de nível! Escolha uma melhoria');
  $('choices').replaceChildren(...options.map(u => {
    const skill = u.id.startsWith('skill:') ? u.id.slice(6) : null;
    const el = card({ color: u.rarity?.color || (u.unlock ? '#ffd23f' : '#7fd8ff'), icon: skill || u.spell ? SKILL_ICONS[skill || u.spell] : u.icon,
      title: (levels.reserved?.id === u.id ? '📌 ' : '') + t(u.name), text: t(u.text),
      tag: u.rarity ? u.rarity.name[lang].toUpperCase() : t(u.unlock ? 'NOVO PODER' : 'MELHORIA') }, () => {
      if (mode === 'ban' && levels.ban(u)) showUpgrades(levels.choices());
      else if (mode === 'reserve' && levels.reserve(u)) showUpgrades(options);
      else { levels.choose(u); afterChoice(); }
    });
    return el;
  }));
  const tool = (kind, label, action) => {
    const b = document.createElement('button');
    b.textContent = `${mode === kind ? '✔ ' : ''}${t(label)} (${levels.uses[kind]})`;
    b.hidden = !levels.uses[kind];
    b.onclick = action;
    return b;
  };
  $('tools').hidden = false;
  $('tools').replaceChildren(
    tool('reroll', 'Reescolher', () => { if (levels.spend('reroll')) showUpgrades(levels.choices()); }),
    tool('ban', 'Bloquear', () => showUpgrades(options, mode === 'ban' ? null : 'ban')),
    tool('reserve', 'Guardar', () => showUpgrades(options, mode === 'reserve' ? null : 'reserve')));
}

var lowQuality;
function resize() {
  dpr = lowQuality ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  camera.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize); resize();

bus.on('state', state => {
  input.reset();
  $('menu').hidden = state === 'playing' || state === 'levelup';
  $('levelup').hidden = state !== 'levelup';
  $('setup').hidden = state === 'paused' || state === 'won';
  $('tab-lobby').hidden = state === 'paused';
  $('finish').hidden = state !== 'won';
  $('lobby').hidden = state !== 'paused' && state !== 'over';
  $('nav').hidden = state === 'won';
  for (const tab of ['maps', 'characters', 'upgrades', 'skills', 'covenants', 'collection', 'quests', 'stats']) $(`tab-${tab}`).hidden = state === 'paused';
  if (state === 'won' || (state === 'paused' && menu.tab !== 'settings')) menu.tab = null;
  menu.paused = state === 'paused' || state === 'won';
  $('menu').className = state;
  menu.render();
  $('play').textContent = (state === 'menu' || state === 'over' ? '▶ ' : '') + t({ paused: 'Continuar', over: 'Jogar de novo', won: 'Continuar no modo infinito' }[state] ?? 'Jogar');
  if (state === 'over') $('message').textContent = t(`Fim de jogo! Derrotados: ${combat.kills}. Tempo: ${$('time').textContent}`);
  if (state === 'won') $('message').textContent = t(`Vitória! ${MAPS[mapId].name} conquistado. Derrotados: ${combat.kills}. Tempo: ${$('time').textContent}`);
  if (state === 'over') { record(); history(); if (infinite.active) $('message').textContent += t(`. Ciclos concluídos: ${infinite.completed}. Pontos: ${infinite.score({ time: game.time, kills: combat.kills, level: experience.level })}`); }
  if (state === 'playing') $('message').textContent = t('O poder do seu personagem é automático.');
  $('pause').hidden = state !== 'playing';
});
bus.on('togglePause', () => { if (game.state === 'playing' || game.state === 'paused') game.toggle(); });
bus.on('blur', () => game.pause());
$('play').onclick = () => {
  $('play').blur();
  if (game.state === 'won') { nextCycle(); game.resume(); } else game.play();
};
$('lobby').onclick = () => {
  if (game.state === 'paused') record(); // guarda moedas e recordes
  game.setState('menu');
  $('message').textContent = t('O poder do seu personagem é automático.');
};
$('finish').onclick = () => {
  record(); history();
  game.setState('menu');
  $('message').textContent = t(`Vitória registrada! Recorde de pontos: ${save.data.records.score}`);
};
$('pause').onclick = () => game.pause();
$('pause').hidden = true;

function drawSuction(to) {
  const time = performance.now() / 1000;
  ctx.fillStyle = '#7b2cbf55'; ctx.beginPath(); ctx.arc(to.x, to.y, 90 + Math.sin(time * 9) * 12, 0, 7); ctx.fill();
  ctx.strokeStyle = '#d9a8ff'; ctx.lineWidth = 5;
  for (let r = 0; r < 3; r++) { ctx.beginPath(); ctx.arc(to.x, to.y, 40 + r * 35, time * 6 + r * 2, time * 6 + r * 2 + 3); ctx.stroke(); }
  enemies.pool.each(e => {
    if (e === waves.boss) return;
    for (let i = 0; i < 4; i++) { // essência saindo de cada inimigo
      const k = (time * 1.4 + i / 4) % 1;
      ctx.fillStyle = i % 2 ? '#8dff9a' : '#d9a8ff'; ctx.beginPath();
      ctx.arc(e.x + (to.x - e.x) * k, e.y + (to.y - e.y) * k, 6 * (1 - k) + 2, 0, 7); ctx.fill();
    }
  });
}

function draw() {
  camera.follow(intro > 0 ? waves.boss : player, map.map);
  const s = camera.zoom * dpr;
  ctx.setTransform(s, 0, 0, s, -camera.x * s, -camera.y * s);
  map.draw(ctx, camera, game.time);
  scrolls.draw(ctx, game.time);
  objectives.draw(ctx, game.time, player, enemies);
  experience.draw(ctx, game.time);
  items.draw(ctx, game.time);
  if (waves.gathering || (intro > 0 && waves.spot)) drawSuction(intro > 0 ? waves.boss : waves.spot);
  enemies.draw(ctx, camera);
  player.draw(ctx, health.flash, health.invulnerable, respawn > 0 ? respawn / 2 : Math.min(dying, 1));
  skills.draw(ctx);
  combat.draw(ctx);
  if (input.joy) {
    const { ox, oy } = input.joy, d = input.direction;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const [x, y, r] of [[ox, oy, JOY_RADIUS], [ox + d.x * JOY_RADIUS, oy + d.y * JOY_RADIUS, 26]]) {
      ctx.fillStyle = '#fff5'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
  }
}

const STEP = 1 / 60;
let last = performance.now(), acc = 0, hudAt = 0;
function loop(now) {
  acc += Math.min((now - last) / 1000, .1); last = now;
  for (; acc >= STEP; acc -= STEP) {
    if (game.state === 'playing') step(STEP);
  }
  if (now - hudAt >= 90) { hudAt = now; hud(); }
  draw();
  requestAnimationFrame(loop);
}
function hud() {
  const seconds = Math.floor(game.time);
  $('time').textContent = `${String(seconds / 60 | 0).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  const life = Math.max(0, health.hp / health.maxHp); // o coração desbota conforme o HP cai
  $('heart').style.fill = `hsl(353 ${Math.round(life * 100)}% ${Math.round(32 + life * 24)}%)`;
  $('lives').textContent = health.lives;
  $('hptext').textContent = `HP ${Math.ceil(health.hp)}/${health.maxHp}`;
  const filled = experience.xp / experience.needed * capsules.length;
  capsules.forEach((c, i) => {
    const part = Math.max(0, Math.min(1, filled - i)) * 100;
    c.style.background = `linear-gradient(90deg,#35e0ff ${part}%,#ffffff26 ${part}%)`;
  });
  $('level').textContent = experience.level;
  $('kills').textContent = combat.kills;
  const key = JSON.stringify([skills.levels, elements.chosen]);
  if (key !== skillKey) { // só recria a barra quando algo muda
    skillKey = key;
    const owned = Object.entries(skills.levels);
    $('skills').replaceChildren(...Array.from({ length: MAX_SLOTS }, (_, i) => {
      const slot = document.createElement('span');
      if (!owned[i]) { slot.className = 'glass empty'; return slot; }
      const [id, lv] = owned[i], badge = document.createElement('b');
      slot.className = 'glass'; slot.title = t(SKILLS[id].name); slot.textContent = SKILL_ICONS[id];
      badge.textContent = `${t('Nv')} ${lv} ${elements.icons(id)}`; slot.append(badge);
      return slot;
    }));
  }
  const goal = objectives.active, l = isEnglish() ? 1 : 0;
  $('objective').hidden = !goal || game.state !== 'playing';
  if (goal) $('objective').textContent = `${goal.icon} ${goal.name[l]}: ${goal.text[l]}\n${Math.floor(goal.progress)}/${goal.goal} · ${Math.ceil(goal.left)}s`;
  $('buffs').textContent = scrolls.icons() + ' ' + t(Object.entries(items.active).map(([id, t]) => `${ITEMS[id].name} ${Math.ceil(t)}s`).join(', '));
  $('action').hidden = !skills.levels.carrinho || game.state !== 'playing';
  $('action').textContent = t(Math.ceil(skills.cooldownLeft('carrinho')) || 'Carrinho');
  $('stage').textContent = waves.index + 1;
  $('cycle').textContent = infinite.active ? `(ciclo ${infinite.cycle})` : '';
  $('banner').hidden = (banner <= 0 && respawn <= 0) || game.state !== 'playing';
  if (respawn > 0) $('banner').textContent = t('Ressurgindo...');
  else if (banner <= 0) $('banner').textContent = '';
  $('hud').hidden = game.state === 'menu';
  const boss = waves.boss;
  $('bossbar').hidden = !boss || waves.cleared || game.state !== 'playing';
  if (boss) { $('bossname').textContent = t(boss.cfg.name); $('bossfill').style.width = `${Math.max(0, boss.hp / boss.maxHp * 100)}%`; }
}
requestAnimationFrame(loop);
