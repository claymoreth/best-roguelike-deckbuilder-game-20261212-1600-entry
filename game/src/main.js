// GILDED REQUIEM — Liebe and the Last Lantern. Game orchestration & input.
import { makeRng, clamp } from './rng.js';
import { STARTER_DECK, CARD_PRICE, resolveCard, rollCardRewards } from './cards.js';
import { ENCOUNTERS, ELITES, BOSSES } from './enemies.js';
import { newCombat, playCard, endTurn, canPlay } from './combat.js';
import { generateActMap, availableNodes, nodeById } from './map.js';
import { rollRelic } from './relics.js';
import * as R from './render.js';
import { sfx, startMusic, setMusicMode, muted, setMuted } from './audio.js';
import { saveRun, loadRun, clearRun, hasSave } from './save.js';
import { fxInit, fxBurst, fxSlash, fxCenter, fxFlyCard } from './fx.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
let screen = 'menu';           // menu | map | combat | reward | shop | rest | event | treasure | end
let run = null, combat = null, reward = null, shop = null, currentEvent = null;
let modal = null;              // html string overlay
let ui = { selected: null, targeting: false, banner: null, hitUid: null, shake: false };
let animating = false;
let rng = makeRng(1);

const EVENTS = [
  { title: 'The Weeping Fountain', text: 'A fountain weeps liquid gold. Drinking might mend Liebe — or gild her throat shut.',
    choices: [
      { label: 'Drink deeply (heal 18, 40% lose 8 HP)', apply: (r, g) => { r.hp = clamp(r.hp + 18, 1, r.maxHp); if (g.chance(0.4)) r.hp = clamp(r.hp - 8, 1, r.maxHp); return 'The gold is warm. The lantern burns steadier.'; } },
      { label: 'Fill a vial (+70 Gold)', apply: (r) => { r.gold += 70; return 'The vial is heavy with somebody’s tithe.'; } },
      { label: 'Walk on', apply: () => 'Some gifts are hooks. Liebe climbs.' },
    ] },
  { title: 'A Confessional, Empty', text: 'Behind the grille, a voice that is not a voice offers absolution — for a memory, priced as a card.',
    choices: [
      { label: 'Confess (remove a random card, heal 10)', apply: (r, g) => { if (r.deck.length > 5) r.deck.splice(g.int(0, r.deck.length - 1), 1); r.hp = clamp(r.hp + 10, 1, r.maxHp); return 'Lighter. The stairs feel shorter.'; } },
      { label: 'Demand a blessing (upgrade a random card)', apply: (r, g) => { const c = r.deck.filter((x) => !x.up); if (c.length) g.pick(c).up = true; return 'The grille glows. Something in the deck sharpens.'; } },
      { label: 'Leave the voice unanswered', apply: () => 'It keeps whispering for three floors.' },
    ] },
  { title: 'The Gambler’s Altar', text: 'Dice of bone on an altar of teeth. The house, as ever, is Lucifero.',
    choices: [
      { label: 'Wager 50 Gold (55% win 120)', apply: (r, g) => { if (r.gold < 50) return 'Too poor to sin. The dice laugh.'; r.gold -= 50; if (g.chance(0.55)) { r.gold += 120; return 'Seven. The altar pays, grudgingly.'; } return 'Snake eyes. The teeth close on the coins.'; } },
      { label: 'Wager blood (lose 10 HP, gain a relic)', apply: (r, g) => { r.hp = clamp(r.hp - 10, 1, r.maxHp); const relic = rollRelic(g, r.relics); if (relic) r.relics.push(relic.id); return relic ? `The altar yields ${relic.name}.` : 'The altar takes, and gives nothing.'; } },
      { label: 'Refuse the game', apply: () => 'Liebe keeps her gold and her blood.' },
    ] },
  { title: 'Choir of Statues', text: 'Stone singers hold one perfect note. Joining it could tune Liebe’s deck — or crack it.',
    choices: [
      { label: 'Sing along (gain a rare card, lose 6 HP)', apply: (r, g) => { r.deck.push(rollCardRewards(g, 1, 90)[0]); r.hp = clamp(r.hp - 6, 1, r.maxHp); return 'The note enters the deck like a blade of light.'; } },
      { label: 'Listen (heal 12)', apply: (r) => { r.hp = clamp(r.hp + 12, 1, r.maxHp); return 'For a moment, the tower is a church again.'; } },
      { label: 'Cover your ears and climb', apply: () => 'The note follows, fainter, kinder.' },
    ] },
  { title: 'The Toll-Keeper', text: 'A gargoyle with a ledger. “One toll,” it rasps. “Gold, blood, or a story.”',
    choices: [
      { label: 'Pay 40 Gold', apply: (r) => { r.gold = Math.max(0, r.gold - 40); return 'It stamps the ledger with a claw.'; } },
      { label: 'Pay in blood (lose 9 HP, +1 Max HP)', apply: (r) => { r.maxHp += 1; r.hp = clamp(r.hp - 9, 1, r.maxHp); return '“A fair toll.” The gargoyle bows.'; } },
      { label: 'Tell the story of the lantern (heal 8)', apply: (r) => { r.hp = clamp(r.hp + 8, 1, r.maxHp); return 'It weeps stone tears and waves her through.'; } },
    ] },
];

function newRun(seed) {
  rng = makeRng(seed);
  run = {
    seed, act: 1, floor: 0, hp: 85, maxHp: 85, gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [], map: generateActMap(1, rng), currentNode: null,
    startedAt: Date.now(), kills: 0,
  };
  combat = null; reward = null; shop = null;
  screen = 'map';
  persist(); render();
  toast('Act I — The Nave of Embers. Choose a landing.');
}
function persist() { if (run) saveRun(run); }
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2450);
}

function render() {
  // Music intensity follows the screen: boss > battle > calm everywhere else.
  setMusicMode(screen === 'combat' ? (combat && combat.kind === 'boss' ? 'boss' : 'battle') : 'calm');
  let html = '';
  if (screen === 'menu') html = R.menuHTML(hasSave(), muted);
  else if (screen === 'map') html = R.mapHTML(run, availableNodes(run.map, run.currentNode).map((n) => n.id), muted);
  else if (screen === 'combat') html = R.combatHTML(run, combat, ui, muted);
  else if (screen === 'reward') html = R.rewardHTML(run, reward, muted);
  else if (screen === 'shop') html = R.shopHTML(run, shop, muted);
  else if (screen === 'rest') html = R.restHTML(run, muted);
  else if (screen === 'event') html = R.eventHTML(run, currentEvent, muted);
  else if (screen === 'treasure') html = R.treasureHTML(run, reward, muted);
  else if (screen === 'end') html = R.endHTML(run, run.won, score(), Math.max(1, Math.round((Date.now() - run.startedAt) / 60000)));
  const ambient = '<div class="ambient"><div class="rays"></div><div class="mist"></div>'
    + '<div class="candle-glow left"></div><div class="candle-glow right"></div></div>';
  app.innerHTML = html + ambient + (modal || '');
}
function score() {
  return run.floor * 120 + run.act * 400 + run.relics.length * 150 + run.deck.length * 25 + run.gold + (run.won ? 2000 : 0);
}

// Drain combat log into floaters / sounds / hit flashes / FX after a render.
function playLog() {
  if (!combat) return;
  const events = combat.log.splice(0);
  let delay = 0;
  const later = (fn, ms) => setTimeout(fn, ms);
  for (const ev of events) {
    if (ev.type === 'damage' && (ev.amount > 0 || ev.blocked > 0)) {
      const el = document.getElementById(`fighter-${ev.target}`);
      if (el) {
        const crit = ev.amount >= 15;
        const f = document.createElement('div');
        f.className = 'floater' + (ev.source === 'poison' ? ' poison' : ev.amount === 0 ? ' blocked' : crit ? ' crit' : '');
        f.textContent = ev.amount > 0 ? `-${ev.amount}` : `\u{1F6E1} ${ev.blocked}`;
        f.style.animationDelay = `${delay}ms`;
        el.appendChild(f);
        later(() => f.remove(), 1300 + delay);
        const at = delay;
        later(() => {
          const c = fxCenter(el);
          if (c) {
            if (ev.source === 'poison') fxBurst(c.x, c.y - 40, 'poison', 22, 0.8);
            else if (ev.amount > 0) { fxSlash(c.x, c.y, ev.target === 'player' ? -1 : 1, crit); fxBurst(c.x, c.y, 'hit', crit ? 44 : 26, crit ? 1.5 : 1); }
            else fxBurst(c.x, c.y, 'block', 16, 0.7);
          }
          el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
          later(() => el.classList.remove('hit'), 460);
          // death dissolve into ash
          const foe = combat && combat.enemies.find((e) => e.uid === ev.target);
          if (foe && foe.hp <= 0 && c) fxBurst(c.x, c.y, 'ash', 52, 1.15);
        }, at);
        if (ev.target === 'player') { ui.shake = true; sfx.hurt(); }
        else sfx.hit();
        delay += 130;
      }
    } else if (ev.type === 'heal') {
      const el = document.getElementById('fighter-player');
      if (el) {
        const f = document.createElement('div'); f.className = 'floater heal';
        f.textContent = `+${ev.amount}`; el.appendChild(f); later(() => f.remove(), 1300);
        const c = fxCenter(el); if (c) fxBurst(c.x, c.y + 60, 'heal', 34, 0.9);
      }
      sfx.heal();
    } else if (ev.type === 'block') {
      const el = document.getElementById(`fighter-${ev.target}`);
      if (el) {
        const b = document.createElement('div'); b.className = 'shield-bubble';
        el.appendChild(b); later(() => b.remove(), 760);
        const c = fxCenter(el); if (c) fxBurst(c.x, c.y, 'block', 18, 0.8);
      }
      sfx.block();
    } else if (ev.type === 'enemy-act') {
      const el = document.getElementById(`fighter-${ev.uid}`);
      if (el && ev.kind === 'attack') {
        el.classList.remove('lunge'); void el.offsetWidth; el.classList.add('lunge');
        later(() => el.classList.remove('lunge'), 500);
      }
    } else if (ev.type === 'gold') sfx.coin();
    else if (ev.type === 'enrage') toast('Lucifero\u2019s wings ignite \u2014 he gains Strength!');
  }
  if (ui.shake) later(() => { ui.shake = false; }, 340);
  // pile counters pop when their counts just changed
  document.querySelectorAll('.pile').forEach((p) => p.classList.add('pop'));
}

function enterNode(node) {
  run.currentNode = node.id;
  node.visited = true;
  run.floor++;
  ui = { selected: null, targeting: false, banner: null, hitUid: null, shake: false };
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const table = node.type === 'boss' ? [BOSSES[run.act]] : node.type === 'elite' ? ELITES[run.act] : ENCOUNTERS[run.act];
    const group = rng.pick(table);
    combat = newCombat(run, group, rng, node.type);
    screen = 'combat';
    ui.banner = node.type === 'boss' ? (run.act === 3 ? 'LUCIFERO' : 'BOSS') : node.type === 'elite' ? 'ELITE' : null;
    sfx.bell();
    persist(); render(); playLog();
    if (ui.banner) setTimeout(() => { ui.banner = null; if (screen === 'combat') render(); }, 1200);
  } else if (node.type === 'rest') { screen = 'rest'; persist(); render(); }
  else if (node.type === 'shop') { openShop(); }
  else if (node.type === 'event') { currentEvent = rng.pick(EVENTS); screen = 'event'; persist(); render(); }
  else if (node.type === 'treasure') {
    const relic = rollRelic(rng, run.relics);
    const gold = rng.int(35, 80);
    if (relic) run.relics.push(relic.id);
    run.gold += gold;
    reward = { relic, gold, cards: [] };
    screen = 'treasure'; sfx.coin(); persist(); render();
  }
}

function openShop() {
  const discount = run.relics.includes('merchants-seal') ? 0.8 : 1;
  const price = (p) => Math.round(p * discount);
  shop = {
    cards: rollCardRewards(rng, 3).map((inst) => ({
      inst, sold: false,
      price: price(CARD_PRICE[resolveCard(inst).rarity] + rng.int(-8, 14)),
    })),
    relic: rollRelic(rng, run.relics), relicSold: false, relicPrice: price(160),
    healPrice: price(55), healed: false, removePrice: price(70), removed: false,
  };
  screen = 'shop'; persist(); render();
}

function afterCombat() {
  run.hp = combat.player.hp;
  run.gold += combat.goldEarned;
  run.kills += combat.enemies.length;
  if (!combat.won) { run.won = false; clearRun(); screen = 'end'; sfx.defeat(); render(); return; }
  sfx.victory();
  run.hp = clamp(run.hp + 2 + (run.relics.includes('candle-end') ? 3 : 0), 1, run.maxHp); // lantern warmth
  const kind = combat.kind;
  let gold = kind === 'boss' ? rng.int(90, 130) : kind === 'elite' ? rng.int(45, 75) : rng.int(18, 38);
  if (run.relics.includes('merchants-seal')) gold = Math.round(gold * 1.25);
  run.gold += gold;
  const relic = (kind === 'elite' || kind === 'boss') ? rollRelic(rng, run.relics) : null;
  if (relic) run.relics.push(relic.id);
  reward = { gold, relic, cards: rollCardRewards(rng, 3, kind === 'boss' ? 40 : kind === 'elite' ? 15 : 0), kind };
  combat = null;
  screen = 'reward'; persist(); render();
}

function leaveNode() {
  const node = nodeById(run.map, run.currentNode);
  if (node && node.type === 'boss') {
    if (run.act >= 3) {
      run.won = true; clearRun(); screen = 'end'; sfx.victory(); render(); return;
    }
    run.act++;
    run.map = generateActMap(run.act, rng);
    run.currentNode = null;
    run.hp = clamp(run.hp + Math.round(run.maxHp * 0.355), 1, run.maxHp);
    toast(`Act ${['', 'I', 'II', 'III'][run.act]} begins. Liebe catches her breath (+35% HP).`);
    sfx.bell();
  }
  screen = 'map'; persist(); render();
}

function tryPlayCard(index, targetUid = null) {
  if (animating || !combat || combat.over) return;
  const inst = combat.hand[index];
  if (!inst) return;
  const card = resolveCard(inst);
  if (!canPlay(combat, inst)) { toast('Not enough Energy.'); return; }
  const living = combat.enemies.filter((e) => e.hp > 0);
  if (card.target === 'enemy' && !targetUid && living.length > 1) {
    ui.selected = index; ui.targeting = true; sfx.click(); render(); return;
  }
  // capture the hand card + target before state changes, for the fly animation
  const cardEl = document.querySelector(`.hand .card[data-index="${index}"]`);
  const targetUid2 = targetUid || (card.target === 'enemy' && living.length === 1 ? living[0].uid : 'player');
  const res = playCard(combat, index, targetUid);
  if (!res.ok) { toast(res.reason === 'energy' ? 'Not enough Energy.' : 'Choose a target.'); return; }
  ui.selected = null; ui.targeting = false;
  sfx.card();
  render(); playLog();
  const targetEl = document.getElementById(`fighter-${targetUid2}`);
  fxFlyCard(cardEl, targetEl);
  if (card.type === 'attack') {
    const heroEl = document.getElementById('fighter-player');
    if (heroEl) {
      heroEl.classList.remove('lunge'); void heroEl.offsetWidth; heroEl.classList.add('lunge');
      setTimeout(() => heroEl.classList.remove('lunge'), 500);
    }
  }
  if (combat.over) setTimeout(afterCombat, 900);
}

function doEndTurn() {
  if (animating || !combat || combat.over) return;
  animating = true;
  ui.selected = null; ui.targeting = false; ui.banner = 'Enemy Turn';
  render();
  setTimeout(() => {
    endTurn(combat);
    ui.banner = combat.over ? null : 'Your Turn';
    render(); playLog();
    animating = false;
    if (combat.over) setTimeout(afterCombat, 1000);
    else setTimeout(() => { ui.banner = null; if (screen === 'combat') render(); }, 750);
  }, 520);
}

const actions = {
  'new-run': () => { startMusic(); newRun(params.get('seed') ? Number(params.get('seed')) : Math.floor(Math.random() * 1e9)); },
  'continue': () => {
    const saved = loadRun();
    if (!saved) { toast('No saved climb found.'); return; }
    run = saved; rng = makeRng(run.seed + run.floor * 7919);
    screen = 'map'; startMusic(); render();
  },
  'howto': () => { modal = R.howtoHTML(); render(); },
  'close-modal': () => { modal = null; render(); },
  'mute': () => { setMuted(!muted); render(); },
  'menu': () => { screen = 'menu'; modal = null; render(); },
  'deck': () => { if (run) { modal = R.deckModalHTML('Liebe’s Deck', run.deck, null); render(); } },
  'node': (el) => { const node = nodeById(run.map, el.dataset.id); if (node) { sfx.click(); enterNode(node); } },
  'card': (el) => tryPlayCard(Number(el.dataset.index)),
  'enemy': (el) => { if (ui.targeting && ui.selected !== null) tryPlayCard(ui.selected, el.dataset.uid); },
  'end-turn': () => doEndTurn(),
  'pile': (el) => {
    const piles = { draw: ['Draw Pile', combat.drawPile], discard: ['Discard Pile', combat.discardPile], exhaust: ['Exhaust Pile', combat.exhaustPile] };
    const [title, cards] = piles[el.dataset.pile];
    modal = R.deckModalHTML(title, cards, null); render();
  },
  'reward-card': (el) => { run.deck.push(reward.cards[Number(el.dataset.index)]); sfx.card(); leaveNode(); },
  'reward-skip': () => leaveNode(),
  'leave': () => leaveNode(),
  'shop-card': (el) => {
    const item = shop.cards[Number(el.dataset.index)];
    if (run.gold < item.price) { toast('Not enough Gold.'); return; }
    run.gold -= item.price; item.sold = true; run.deck.push(item.inst); sfx.coin(); persist(); render();
  },
  'shop-relic': () => {
    if (!shop.relic || shop.relicSold) return;
    if (run.gold < shop.relicPrice) { toast('Not enough Gold.'); return; }
    run.gold -= shop.relicPrice; shop.relicSold = true; run.relics.push(shop.relic.id); sfx.coin(); persist(); render();
  },
  'shop-heal': () => {
    if (run.gold < shop.healPrice) { toast('Not enough Gold.'); return; }
    run.gold -= shop.healPrice; shop.healed = true;
    run.hp = clamp(run.hp + 25, 1, run.maxHp); sfx.heal(); persist(); render();
  },
  'shop-remove': () => { modal = R.deckModalHTML('Remove a Card', run.deck, 'remove-card'); render(); },
  'remove-card': (el) => {
    if (run.gold < shop.removePrice) { toast('Not enough Gold.'); return; }
    run.gold -= shop.removePrice; shop.removed = true;
    run.deck.splice(Number(el.dataset.index), 1);
    modal = null; sfx.coin(); persist(); render();
  },
  'rest-heal': () => { run.hp = clamp(run.hp + Math.round(run.maxHp * 0.35), 1, run.maxHp); sfx.heal(); leaveNode(); },
  'rest-upgrade': () => { modal = R.deckModalHTML('Upgrade a Card', run.deck, 'upgrade-card'); render(); },
  'upgrade-card': (el) => {
    const inst = run.deck[Number(el.dataset.index)];
    if (inst.up) { toast('Already upgraded.'); return; }
    inst.up = true; modal = null; sfx.bell(); leaveNode();
  },
  'event-choice': (el) => {
    const msg = currentEvent.choices[Number(el.dataset.index)].apply(run, rng);
    toast(msg); sfx.click(); leaveNode();
  },
};

app.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el);
});
document.addEventListener('keydown', (ev) => {
  if (modal && ev.key === 'Escape') { modal = null; render(); return; }
  if (screen !== 'combat' || !combat) return;
  if (ev.key >= '1' && ev.key <= '9') tryPlayCard(Number(ev.key) - 1);
  else if (ev.key === 'Enter') doEndTurn();
  else if (ev.key === 'Escape') { ui.selected = null; ui.targeting = false; render(); }
});

// Deterministic staged states for screenshots: ?shot=menu|play|map|reward&seed=N
function stagedShot(kind, seed) {
  rng = makeRng(seed);
  run = {
    seed, act: 2, floor: 9, hp: 64, maxHp: 85, gold: 164,
    deck: [...STARTER_DECK, 'emberlash', 'venomdart', 'aegis', 'requiemblade', 'lanternheart', 'expose']
      .map((id, i) => ({ id, up: i === 3 })),
    relics: ['last-lantern', 'gilded-rosary', 'widows-vial'],
    map: generateActMap(2, rng), currentNode: null, startedAt: Date.now() - 14 * 60000, kills: 8,
  };
  if (kind === 'menu') { screen = 'menu'; }
  else if (kind === 'map') {
    const first = run.map.cols[0][1];
    first.visited = true; run.currentNode = first.id;
    const second = nodeById(run.map, first.next[0]);
    if (second) { second.visited = true; run.currentNode = second.id; }
    screen = 'map';
  } else if (kind === 'reward') {
    reward = { gold: 63, relic: rollRelic(rng, run.relics), cards: rollCardRewards(rng, 3, 15), kind: 'elite' };
    screen = 'reward';
  } else { // play: mid-combat vs knight + widow, readable hand/intents
    combat = newCombat(run, ['knight', 'widow'], rng, 'elite');
    combat.hand = ['requiemblade', 'venomdart', 'aegis', 'emberlash', 'expose'].map((id) => ({ id, up: id === 'emberlash' }));
    combat.enemies[0].hp = Math.round(combat.enemies[0].maxHp * 0.72);
    combat.enemies[1].status.poison = 6;
    combat.player.block = 8;
    combat.turn = 3;
    screen = 'combat';
  }
  render();
}

fxInit();
const shot = params.get('shot');
if (shot) stagedShot(shot, Number(params.get('seed') || 7));
else render();
if (shot === 'play') {
  // staged mid-action moment for the screenshot: Liebe lunges, a card flies,
  // the knight takes a crit slash — the scene as it feels in play.
  setTimeout(() => {
    const heroEl = document.getElementById('fighter-player');
    const foeEl = document.querySelector('.enemies .fighter');
    const cardEl = document.querySelector('.hand .card');
    if (heroEl) heroEl.classList.add('lunge');
    if (foeEl) {
      foeEl.classList.add('hit');
      const f = document.createElement('div');
      f.className = 'floater crit'; f.textContent = '-18';
      foeEl.appendChild(f);
      const c = fxCenter(foeEl);
      if (c) { fxSlash(c.x, c.y, 1, true); fxBurst(c.x, c.y, 'hit', 46, 1.5); }
    }
    fxFlyCard(cardEl, foeEl);
  }, 1500);
}
window.__gr = { get screen() { return screen; }, get run() { return run; }, get combat() { return combat; }, newRun, enterNode, actions };
