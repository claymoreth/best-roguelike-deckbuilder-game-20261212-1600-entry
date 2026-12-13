// Card catalogue: 38 distinct cards. Effects are data; combat.js interprets them.
// Fields: dmg/hits (per hit), block, draw, energy, poison, weak, vuln, str (strength),
// frail, heal, self (self damage), gold, exhaust, retain, innate, aoe, power (persistent id).
// `up` overrides fields for the upgraded (+) version.
const C = (id, name, cost, type, rarity, art, glyph, target, fx, text, up) =>
  ({ id, name, cost, type, rarity, art, glyph, target, fx, text, up: up || {} });

export const CARDS = [
  // ---- Starter / basics ----
  C('strike', 'Lantern Strike', 1, 'attack', 'starter', 'c-strike', '✦', 'enemy', { dmg: 6 }, 'Deal 6 damage.', { dmg: 9, text: 'Deal 9 damage.' }),
  C('defend', 'Veil Guard', 1, 'skill', 'starter', 'c-holy', '◇', 'self', { block: 6 }, 'Gain 6 Block.', { block: 9, text: 'Gain 9 Block.' }),
  C('kindle', 'Kindle', 0, 'skill', 'starter', 'c-flame', '♨', 'self', { energy: 1, exhaust: true }, 'Gain 1 Energy. Exhaust.', { energy: 2, text: 'Gain 2 Energy. Exhaust.' }),
  // ---- Common attacks ----
  C('emberlash', 'Ember Lash', 1, 'attack', 'common', 'c-flame', '♨', 'enemy', { dmg: 4, hits: 2 }, 'Deal 4 damage twice.', { dmg: 6, text: 'Deal 6 damage twice.' }),
  C('frostbite', 'Frostbite Psalm', 1, 'attack', 'common', 'c-frost', '❄', 'enemy', { dmg: 5, weak: 1 }, 'Deal 5 damage. Apply 1 Weak.', { dmg: 8, weak: 2, text: 'Deal 8 damage. Apply 2 Weak.' }),
  C('shadowcut', 'Shadow Cut', 0, 'attack', 'common', 'c-shadow', '☾', 'enemy', { dmg: 4 }, 'Deal 4 damage.', { dmg: 7, text: 'Deal 7 damage.' }),
  C('bloodtithe', 'Blood Tithe', 1, 'attack', 'common', 'c-blood', '♥', 'enemy', { dmg: 10, self: 2 }, 'Deal 10 damage. Lose 2 HP.', { dmg: 14, text: 'Deal 14 damage. Lose 2 HP.' }),
  C('stormarc', 'Storm Arc', 2, 'attack', 'common', 'c-storm', '⚡', 'all', { dmg: 7, aoe: true }, 'Deal 7 damage to ALL enemies.', { dmg: 10, text: 'Deal 10 damage to ALL enemies.' }),
  C('earthfall', 'Earthfall', 2, 'attack', 'common', 'c-earth', '⛰', 'enemy', { dmg: 13 }, 'Deal 13 damage.', { dmg: 18, text: 'Deal 18 damage.' }),
  C('venomdart', 'Venom Dart', 1, 'attack', 'common', 'c-spirit', '☠', 'enemy', { dmg: 3, poison: 4 }, 'Deal 3 damage. Apply 4 Poison.', { poison: 7, text: 'Deal 3 damage. Apply 7 Poison.' }),
  C('gildedthrust', 'Gilded Thrust', 1, 'attack', 'common', 'c-strike', '♜', 'enemy', { dmg: 8, gold: 4 }, 'Deal 8 damage. Gain 4 Gold.', { dmg: 11, gold: 7, text: 'Deal 11 damage. Gain 7 Gold.' }),
  // ---- Common skills ----
  C('aegis', 'Aegis of Dawn', 2, 'skill', 'common', 'c-holy', '✚', 'self', { block: 11 }, 'Gain 11 Block.', { block: 15, text: 'Gain 15 Block.' }),
  C('meditate', 'Meditate', 1, 'skill', 'common', 'c-spirit', '☯', 'self', { draw: 2 }, 'Draw 2 cards.', { draw: 3, text: 'Draw 3 cards.' }),
  C('expose', 'Expose the Sin', 1, 'skill', 'common', 'c-void', '◎', 'enemy', { vuln: 2 }, 'Apply 2 Vulnerable.', { vuln: 3, cost: 0, text: 'Apply 3 Vulnerable.' }),
  C('secondwind', 'Second Wind', 1, 'skill', 'common', 'c-storm', '≋', 'self', { block: 4, draw: 1 }, 'Gain 4 Block. Draw 1 card.', { block: 7, draw: 2, text: 'Gain 7 Block. Draw 2 cards.' }),
  C('prayer', 'Candle Prayer', 1, 'skill', 'common', 'c-holy', '♰', 'self', { heal: 4, exhaust: true }, 'Heal 4 HP. Exhaust.', { heal: 7, text: 'Heal 7 HP. Exhaust.' }),
  // ---- Uncommon ----
  C('requiemblade', 'Requiem Blade', 2, 'attack', 'uncommon', 'c-shadow', '♞', 'enemy', { dmg: 9, hits: 2 }, 'Deal 9 damage twice.', { dmg: 12, text: 'Deal 12 damage twice.' }),
  C('glacier', 'Glacier Verse', 2, 'attack', 'uncommon', 'c-frost', '❄', 'all', { dmg: 6, aoe: true, weak: 1 }, 'Deal 6 to ALL. Apply 1 Weak to ALL.', { dmg: 9, text: 'Deal 9 to ALL. Apply 1 Weak to ALL.' }),
  C('pyre', 'Pyre Offering', 1, 'attack', 'uncommon', 'c-flame', '♨', 'enemy', { dmg: 16, exhaust: true }, 'Deal 16 damage. Exhaust.', { dmg: 22, text: 'Deal 22 damage. Exhaust.' }),
  C('soulharvest', 'Soul Harvest', 2, 'attack', 'uncommon', 'c-spirit', '☠', 'enemy', { dmg: 11, heal: 4 }, 'Deal 11 damage. Heal 4 HP.', { dmg: 15, heal: 6, text: 'Deal 15 damage. Heal 6 HP.' }),
  C('ironveil', 'Iron Veil', 1, 'skill', 'uncommon', 'c-earth', '⛰', 'self', { block: 7, retain: true }, 'Gain 7 Block. Retain.', { block: 10, text: 'Gain 10 Block. Retain.' }),
  C('surge', 'Surge of Grace', 0, 'skill', 'uncommon', 'c-storm', '⚡', 'self', { energy: 2, exhaust: true }, 'Gain 2 Energy. Exhaust.', { energy: 3, text: 'Gain 3 Energy. Exhaust.' }),
  C('deepbreath', 'Deep Breath', 0, 'skill', 'uncommon', 'c-frost', '≋', 'self', { draw: 2, exhaust: true }, 'Draw 2 cards. Exhaust.', { draw: 3, text: 'Draw 3 cards. Exhaust.' }),
  C('censer', 'Poison Censer', 1, 'skill', 'uncommon', 'c-void', '☠', 'all', { poison: 5, aoe: true }, 'Apply 5 Poison to ALL enemies.', { poison: 8, text: 'Apply 8 Poison to ALL enemies.' }),
  C('bulwark', 'Bulwark Hymn', 2, 'skill', 'uncommon', 'c-earth', '♜', 'self', { blockPerCard: 3 }, 'Gain 3 Block for each card in hand.', { blockPerCard: 4, text: 'Gain 4 Block for each card in hand.' }),
  C('warcry', 'War Canticle', 1, 'skill', 'uncommon', 'c-strike', '♪', 'self', { str: 2, exhaust: true }, 'Gain 2 Strength. Exhaust.', { str: 3, text: 'Gain 3 Strength. Exhaust.' }),
  C('voidstep', 'Void Step', 1, 'skill', 'uncommon', 'c-void', '☾', 'self', { block: 6, draw: 1, retain: true }, 'Gain 6 Block. Draw 1. Retain.', { block: 9, draw: 2, text: 'Gain 9 Block. Draw 2. Retain.' }),
  // ---- Powers ----
  C('lanternheart', 'Lantern Heart', 2, 'power', 'uncommon', 'c-flame', '✦', 'self', { power: 'lantern' }, 'At the start of your turn, gain 4 Block.', { cost: 1 }),
  C('thorncrown', 'Thorn Crown', 1, 'power', 'uncommon', 'c-blood', '♛', 'self', { power: 'thorns' }, 'Whenever you are attacked, deal 3 damage back.', { power: 'thorns2', text: 'Whenever you are attacked, deal 5 damage back.' }),
  C('choirvoice', 'Voice of the Choir', 2, 'power', 'rare', 'c-holy', '♪', 'self', { power: 'choir' }, 'At the start of your turn, draw 1 extra card.', { cost: 1 }),
  C('emberaura', 'Ember Aura', 2, 'power', 'rare', 'c-flame', '♨', 'self', { power: 'aura' }, 'At the end of your turn, deal 5 damage to ALL enemies.', { power: 'aura2', text: 'At the end of your turn, deal 8 damage to ALL enemies.' }),
  // ---- Rare ----
  C('judgement', 'Final Judgement', 3, 'attack', 'rare', 'c-holy', '♰', 'enemy', { dmg: 28 }, 'Deal 28 damage.', { dmg: 38, text: 'Deal 38 damage.' }),
  C('cataclysm', 'Cataclysm', 3, 'attack', 'rare', 'c-earth', '⛰', 'all', { dmg: 16, aoe: true }, 'Deal 16 damage to ALL enemies.', { dmg: 22, text: 'Deal 22 damage to ALL enemies.' }),
  C('thousandcuts', 'Thousand Cuts', 2, 'attack', 'rare', 'c-shadow', '☾', 'enemy', { dmg: 3, hits: 5 }, 'Deal 3 damage 5 times.', { dmg: 4, text: 'Deal 4 damage 5 times.' }),
  C('resurrection', 'Resurrection', 2, 'skill', 'rare', 'c-spirit', '✚', 'self', { heal: 14, exhaust: true }, 'Heal 14 HP. Exhaust.', { heal: 20, text: 'Heal 20 HP. Exhaust.' }),
  C('omniscience', 'Omniscience', 1, 'skill', 'rare', 'c-void', '◎', 'self', { draw: 4, energy: 1, exhaust: true }, 'Draw 4 cards. Gain 1 Energy. Exhaust.', { draw: 5, energy: 2, text: 'Draw 5 cards. Gain 2 Energy. Exhaust.' }),
  C('goldenage', 'Golden Age', 2, 'skill', 'rare', 'c-strike', '♛', 'self', { block: 14, str: 2 }, 'Gain 14 Block. Gain 2 Strength.', { block: 18, str: 3, text: 'Gain 18 Block. Gain 3 Strength.' }),
  C('plague', 'Plague Liturgy', 2, 'skill', 'rare', 'c-blood', '☠', 'all', { poison: 10, aoe: true, exhaust: true }, 'Apply 10 Poison to ALL. Exhaust.', { poison: 14, text: 'Apply 14 Poison to ALL. Exhaust.' }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const STARTER_DECK = ['strike', 'strike', 'strike', 'strike', 'strike', 'defend', 'defend', 'defend', 'defend', 'kindle'];
export const REWARD_POOL = CARDS.filter((c) => c.rarity !== 'starter');

// A card instance in a deck: { id, up } — resolve merges base + upgrade overrides.
export function resolveCard(inst) {
  const base = CARD_BY_ID[inst.id];
  if (!base) return null;
  if (!inst.up) return { ...base, fx: { ...base.fx }, up: false };
  const { text, cost, ...fxUp } = base.up;
  return {
    ...base, up: true,
    name: base.name + '+',
    cost: cost !== undefined ? cost : base.cost,
    text: text || base.text,
    fx: { ...base.fx, ...fxUp },
  };
}

export function rollCardRewards(rng, count = 3, rareBoost = 0) {
  const out = [];
  const used = new Set();
  let guard = 0;
  while (out.length < count && guard++ < 200) {
    const rarity = rng.weighted([['common', 62], ['uncommon', 30], ['rare', 8 + rareBoost]]);
    const pool = REWARD_POOL.filter((c) => c.rarity === rarity && !used.has(c.id));
    if (!pool.length) continue;
    const card = rng.pick(pool);
    used.add(card.id);
    out.push({ id: card.id, up: false });
  }
  return out;
}
export const CARD_PRICE = { common: 45, uncommon: 75, rare: 150, starter: 40 };
