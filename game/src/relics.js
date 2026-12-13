// Relics: 12 distinct passive treasures. Hooks are checked in combat.js / main.js.
export const RELICS = [
  { id: 'last-lantern', name: 'The Last Lantern', glyph: '✦', text: 'Gain 1 extra Energy on the first turn of each combat.' },
  { id: 'candle-end', name: 'Candle-End', glyph: '♨', text: 'Heal 3 HP after each combat.' },
  { id: 'gilded-rosary', name: 'Gilded Rosary', glyph: '♰', text: 'Start each combat with 8 Block.' },
  { id: 'iron-vow', name: 'Iron Vow', glyph: '♞', text: 'Start each combat with 1 Strength.' },
  { id: 'widows-vial', name: 'Widow’s Vial', glyph: '☠', text: 'Your Poison deals +2 damage each tick.' },
  { id: 'choir-bell', name: 'Choir Bell', glyph: '♪', text: 'Draw 1 extra card on the first turn of each combat.' },
  { id: 'merchants-seal', name: 'Merchant’s Seal', glyph: '◎', text: 'Gain 25% more Gold. Shop prices −20%.' },
  { id: 'thorn-diadem', name: 'Thorn Diadem', glyph: '♛', text: 'Whenever you are attacked, deal 2 damage back.' },
  { id: 'frost-reliquary', name: 'Frost Reliquary', glyph: '❄', text: 'Enemies start combat with 1 Weak.' },
  { id: 'blood-chalice', name: 'Blood Chalice', glyph: '♥', text: 'Heal 1 HP whenever you play an Attack.' },
  { id: 'storm-cope', name: 'Storm Cope', glyph: '⚡', text: 'Every 3rd card you play each turn costs 0.' },
  { id: 'void-mirror', name: 'Void Mirror', glyph: '☾', text: 'Start each combat with 1 extra card in hand.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));
export function rollRelic(rng, owned) {
  const pool = RELICS.filter((r) => !owned.includes(r.id));
  return pool.length ? rng.pick(pool) : null;
}
