// Turn-based combat engine. Pure logic — no DOM — so it can be simulated headlessly.
// Events are pushed to state.log for the renderer (floaters, shakes, sounds).
import { resolveCard } from './cards.js';
import { spawnEnemy, rollIntent } from './enemies.js';
import { clamp } from './rng.js';

export function newCombat(run, enemyIds, rng, kind) {
  const enemies = enemyIds.map((id) => spawnEnemy(id, run.act, run.floor, rng, kind === 'elite'));
  const s = {
    kind, rng, turn: 0, energy: 0, maxEnergy: 3,
    player: { hp: run.hp, maxHp: run.maxHp, block: 0, status: { poison: 0, weak: 0, vuln: 0, str: 0, frail: 0 } },
    enemies,
    drawPile: rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    powers: [], cardsPlayedThisTurn: 0, over: false, won: false,
    relics: run.relics.slice(), log: [], goldEarned: 0,
  };
  // Relic openers
  if (s.relics.includes('gilded-rosary')) s.player.block += 8;
  if (s.relics.includes('iron-vow')) s.player.status.str += 1;
  if (s.relics.includes('frost-reliquary')) for (const e of enemies) e.status.weak += 1;
  for (const e of enemies) rollIntent(e, rng);
  startTurn(s, true);
  return s;
}

export function hasPower(s, id) { return s.powers.includes(id); }

function drawCards(s, n) {
  for (let i = 0; i < n; i++) {
    if (s.hand.length >= 10) return;
    if (!s.drawPile.length) {
      if (!s.discardPile.length) return;
      s.drawPile = s.rng.shuffle(s.discardPile);
      s.discardPile = [];
      s.log.push({ type: 'shuffle' });
    }
    s.hand.push(s.drawPile.pop());
  }
}

export function startTurn(s, first = false) {
  s.turn++;
  s.cardsPlayedThisTurn = 0;
  s.energy = s.maxEnergy;
  if (first && s.relics.includes('last-lantern')) s.energy += 1;
  if (!first) s.player.block = 0; // block expires; relic/power block applied below
  if (hasPower(s, 'lantern')) gainBlock(s, s.player, 4);
  // Player poison ticks at turn start
  if (s.player.status.poison > 0) {
    hurt(s, s.player, s.player.status.poison, 'poison', null);
    s.player.status.poison = Math.max(0, s.player.status.poison - 1);
  }
  let draw = 5;
  if (hasPower(s, 'choir')) draw += 1;
  if (first && s.relics.includes('choir-bell')) draw += 1;
  if (first && s.relics.includes('void-mirror')) draw += 1;
  // Innate cards come first on turn 1
  if (first) {
    const innate = s.drawPile.filter((c) => resolveCard(c).fx.innate);
    for (const c of innate) { s.drawPile.splice(s.drawPile.indexOf(c), 1); s.hand.push(c); }
    draw = Math.max(0, draw - innate.length);
  }
  drawCards(s, draw);
  decay(s.player.status);
  checkEnd(s);
}

function decay(st) {
  for (const k of ['weak', 'vuln', 'frail']) if (st[k] > 0) st[k]--;
}

export function gainBlock(s, who, amount) {
  let v = amount;
  if (who === s.player && s.player.status.frail > 0) v = Math.floor(v * 0.75);
  who.block += v;
  s.log.push({ type: 'block', target: who === s.player ? 'player' : who.uid, amount: v });
  return v;
}

// Raw damage through block. Returns HP lost.
export function hurt(s, who, amount, source = 'attack', attacker = null) {
  let dmg = Math.max(0, Math.floor(amount));
  if (source === 'attack') {
    if (attacker && attacker.status && attacker.status.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (who.status.vuln > 0) dmg = Math.floor(dmg * 1.5);
  }
  const blocked = Math.min(who.block, dmg);
  who.block -= blocked;
  const hpLoss = dmg - blocked;
  who.hp = clamp(who.hp - hpLoss, 0, who.maxHp);
  s.log.push({
    type: 'damage', target: who === s.player ? 'player' : who.uid,
    amount: hpLoss, blocked, source,
  });
  // Thorns
  if (who === s.player && attacker && attacker.hp > 0 && source === 'attack') {
    let thorns = 0;
    if (hasPower(s, 'thorns')) thorns += 3;
    if (hasPower(s, 'thorns2')) thorns += 5;
    if (s.relics.includes('thorn-diadem')) thorns += 2;
    if (thorns) hurt(s, attacker, thorns, 'thorns', null);
  }
  return hpLoss;
}

export function cardCost(s, inst) {
  const card = resolveCard(inst);
  if (s.relics.includes('storm-cope') && (s.cardsPlayedThisTurn + 1) % 3 === 0) return 0;
  return card.cost;
}
export function canPlay(s, inst) {
  return !s.over && cardCost(s, inst) <= s.energy;
}

// Play hand[index] at target enemy (or null). Returns {ok, reason}.
export function playCard(s, index, targetUid = null) {
  if (s.over) return { ok: false, reason: 'over' };
  const inst = s.hand[index];
  if (!inst) return { ok: false, reason: 'no-card' };
  const card = resolveCard(inst);
  const cost = cardCost(s, inst);
  if (cost > s.energy) return { ok: false, reason: 'energy' };
  const living = s.enemies.filter((e) => e.hp > 0);
  let targets = [];
  if (card.target === 'enemy') {
    const t = living.find((e) => e.uid === targetUid) || (living.length === 1 ? living[0] : null);
    if (!t) return { ok: false, reason: 'target' };
    targets = [t];
  } else if (card.target === 'all') targets = living;

  s.energy -= cost;
  s.hand.splice(index, 1);
  s.cardsPlayedThisTurn++;
  const fx = card.fx;
  s.log.push({ type: 'play', card: card.id, name: card.name, cardType: card.type });

  if (fx.power) s.powers.push(fx.power);
  if (fx.block) gainBlock(s, s.player, fx.block);
  if (fx.blockPerCard) gainBlock(s, s.player, fx.blockPerCard * (s.hand.length + 1));
  if (fx.energy) s.energy += fx.energy;
  if (fx.str) s.player.status.str += fx.str;
  if (fx.heal) {
    s.player.hp = clamp(s.player.hp + fx.heal, 0, s.player.maxHp);
    s.log.push({ type: 'heal', target: 'player', amount: fx.heal });
  }
  if (fx.gold) { s.goldEarned += fx.gold; s.log.push({ type: 'gold', amount: fx.gold }); }
  if (fx.self) hurt(s, s.player, fx.self, 'self', null);
  if (card.type === 'attack' && s.relics.includes('blood-chalice')) {
    s.player.hp = clamp(s.player.hp + 1, 0, s.player.maxHp);
  }
  for (const t of targets) {
    if (t.hp <= 0) continue;
    if (fx.dmg) {
      const hits = fx.hits || 1;
      for (let h = 0; h < hits && t.hp > 0; h++) {
        hurt(s, t, fx.dmg + s.player.status.str, 'attack', s.player);
      }
    }
    if (t.hp > 0) {
      if (fx.poison) t.status.poison += fx.poison;
      if (fx.weak) t.status.weak += fx.weak;
      if (fx.vuln) t.status.vuln += fx.vuln;
      if (fx.frail) t.status.frail += fx.frail;
    }
  }
  if (fx.draw) drawCards(s, fx.draw);
  if (fx.exhaust || card.type === 'power') s.exhaustPile.push(inst);
  else s.discardPile.push(inst);
  checkEnd(s);
  return { ok: true };
}

export function endTurn(s) {
  if (s.over) return;
  // Ember aura
  const aura = hasPower(s, 'aura2') ? 8 : hasPower(s, 'aura') ? 5 : 0;
  if (aura) for (const e of s.enemies) if (e.hp > 0) hurt(s, e, aura, 'aura', null);
  checkEnd(s);
  if (s.over) return;
  // Discard hand except Retain
  const kept = [];
  for (const inst of s.hand) {
    if (resolveCard(inst).fx.retain) kept.push(inst);
    else s.discardPile.push(inst);
  }
  s.hand = kept;
  // Enemies act
  for (const e of s.enemies) {
    if (e.hp <= 0 || s.over) continue;
    // Poison ticks before acting
    if (e.status.poison > 0) {
      const tick = e.status.poison + (s.relics.includes('widows-vial') ? 2 : 0);
      hurt(s, e, tick, 'poison', null);
      e.status.poison = Math.max(0, e.status.poison - 1);
      if (e.hp <= 0) { checkEnd(s); continue; }
    }
    e.block = 0;
    const move = e.intent;
    s.log.push({ type: 'enemy-act', uid: e.uid, label: move.label, kind: move.kind });
    if (move.kind === 'attack') {
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        hurt(s, s.player, move.val + e.dmgBonus + e.status.str, 'attack', e);
        if (s.player.hp <= 0) break;
      }
    } else if (move.kind === 'block') gainBlock(s, e, move.val);
    else if (move.kind === 'buff') e.status.str += move.str || 0;
    else if (move.kind === 'debuff') {
      if (move.weak) s.player.status.weak += move.weak;
      if (move.frail) s.player.status.frail += move.frail;
      if (move.vuln) s.player.status.vuln += move.vuln;
    } else if (move.kind === 'poison') s.player.status.poison += move.val;
    decay(e.status);
    if (e.enraged) { e.enraged = false; s.log.push({ type: 'enrage', uid: e.uid }); }
    rollIntent(e, s.rng);
    checkEnd(s);
  }
  if (!s.over) startTurn(s);
}

function checkEnd(s) {
  if (s.over) return;
  if (s.player.hp <= 0) { s.over = true; s.won = false; s.log.push({ type: 'lose' }); }
  else if (s.enemies.every((e) => e.hp <= 0)) { s.over = true; s.won = true; s.log.push({ type: 'win' }); }
}

// What an intent will do, for display: {icon, text}
export function intentDisplay(s, e) {
  const m = e.intent;
  if (!m) return { icon: '?', text: '' };
  if (m.kind === 'attack') {
    let v = m.val + e.dmgBonus + e.status.str;
    if (e.status.weak > 0) v = Math.floor(v * 0.75);
    if (s.player.status.vuln > 0) v = Math.floor(v * 1.5);
    return { icon: '⚔', text: m.hits > 1 ? `${v}×${m.hits}` : `${v}`, label: m.label, kind: 'attack' };
  }
  if (m.kind === 'block') return { icon: '🛡', text: `${m.val}`, label: m.label, kind: 'block' };
  if (m.kind === 'buff') return { icon: '▲', text: `+${m.str} STR`, label: m.label, kind: 'buff' };
  if (m.kind === 'poison') return { icon: '☠', text: `${m.val}`, label: m.label, kind: 'poison' };
  const parts = [];
  if (m.weak) parts.push(`${m.weak} Weak`);
  if (m.frail) parts.push(`${m.frail} Frail`);
  if (m.vuln) parts.push(`${m.vuln} Vuln`);
  return { icon: '▼', text: parts.join(' '), label: m.label, kind: 'debuff' };
}
