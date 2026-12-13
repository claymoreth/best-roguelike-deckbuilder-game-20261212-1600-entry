// Enemy catalogue: 8 court members of Lucifero, each with a distinct intent pattern.
// Move kinds: attack (val, hits), block, buff (str), debuff (weak/frail/vuln on player),
// poison (on player), summon handled as buff for the choir. `w` = pattern weight.
const E = (id, name, title, hp, art, glyph, moves) => ({ id, name, title, hp, art, glyph, moves });

export const ENEMIES = {
  acolyte: E('acolyte', 'Candle Acolyte', 'Keeper of Small Flames', 28, 'e-acolyte', '♨', [
    { kind: 'attack', val: 5, w: 3, label: 'Waxen Strike' },
    { kind: 'buff', str: 2, w: 1, label: 'Kindle Wrath' },
    { kind: 'attack', val: 3, hits: 2, w: 2, label: 'Twin Candles' },
  ]),
  gargoyle: E('gargoyle', 'Gilded Gargoyle', 'Watcher of the Cornice', 44, 'e-gargoyle', '♜', [
    { kind: 'block', val: 10, w: 2, label: 'Stone Skin' },
    { kind: 'attack', val: 8, w: 3, label: 'Cornice Slam' },
    { kind: 'debuff', frail: 2, w: 1, label: 'Gargoyle Glare' },
  ]),
  choir: E('choir', 'Hollow Choir', 'Voices Without Faces', 38, 'e-choir', '♪', [
    { kind: 'debuff', weak: 2, w: 2, label: 'Dirge of Weakness' },
    { kind: 'attack', val: 4, hits: 2, w: 3, label: 'Dissonant Chord' },
    { kind: 'buff', str: 2, w: 1, label: 'Crescendo' },
  ]),
  knight: E('knight', 'Oathbound Knight', 'Sworn to the Fallen', 56, 'e-knight', '♞', [
    { kind: 'attack', val: 10, w: 3, label: 'Oathbreaker Blow' },
    { kind: 'block', val: 12, w: 2, label: 'Aegis of the Fallen' },
    { kind: 'attack', val: 5, hits: 2, w: 2, label: 'Double Vow' },
  ]),
  widow: E('widow', 'Veiled Widow', 'She Who Pours the Poison', 42, 'e-widow', '☠', [
    { kind: 'poison', val: 4, w: 2, label: 'Widow’s Vintage' },
    { kind: 'attack', val: 7, w: 3, label: 'Funeral Dagger' },
    { kind: 'debuff', vuln: 2, w: 1, label: 'Mourning Veil' },
  ]),
  seraph: E('seraph', 'Fallen Seraph', 'Six Wings, All Ash', 78, 'e-seraph', '✦', [
    { kind: 'attack', val: 12, w: 3, label: 'Ashen Wingbeat' },
    { kind: 'attack', val: 4, hits: 3, w: 2, label: 'Trinity of Ruin' },
    { kind: 'buff', str: 2, w: 1, label: 'Burning Halo' },
    { kind: 'block', val: 14, w: 1, label: 'Winged Bulwark' },
  ]),
  bishop: E('bishop', 'Gilded Bishop', 'Confessor of Lucifero', 100, 'e-bishop', '♝', [
    { kind: 'debuff', weak: 2, frail: 1, w: 2, label: 'False Absolution' },
    { kind: 'attack', val: 13, w: 3, label: 'Crozier of Wrath' },
    { kind: 'block', val: 16, w: 2, label: 'Cathedral Aegis' },
    { kind: 'buff', str: 2, w: 1, label: 'Sermon of Embers' },
  ]),
  lucifero: E('lucifero', 'Lucifero', 'The Morning Star, Fallen', 175, 'e-lucifero', '♛', [
    { kind: 'attack', val: 15, w: 3, label: 'Starfall' },
    { kind: 'attack', val: 6, hits: 3, w: 2, label: 'Trident of Dawn' },
    { kind: 'debuff', weak: 2, vuln: 1, w: 1, label: 'Light That Blinds' },
    { kind: 'buff', str: 2, w: 1, label: 'Reign of Embers' },
    { kind: 'block', val: 20, w: 1, label: 'Throne of Glass' },
  ]),
};

// Encounter tables per act: arrays of enemy-id groups.
export const ENCOUNTERS = {
  1: [['acolyte'], ['acolyte', 'acolyte'], ['gargoyle'], ['choir'], ['acolyte', 'choir']],
  2: [['knight'], ['widow'], ['gargoyle', 'choir'], ['knight', 'acolyte'], ['widow', 'choir']],
  3: [['seraph'], ['knight', 'widow'], ['seraph', 'acolyte'], ['bishop'], ['knight', 'knight']],
};
export const ELITES = {
  1: [['gargoyle', 'acolyte'], ['knight']],
  2: [['seraph'], ['knight', 'widow']],
  3: [['bishop'], ['seraph', 'choir']],
};
export const BOSSES = { 1: ['bishop'], 2: ['seraph'], 3: ['lucifero'] };

// Spawn a scaled enemy instance. Act/floor scaling keeps late fights honest.
export function spawnEnemy(id, act, floor, rng, elite = false) {
  const def = ENEMIES[id];
  const hpScale = 0.92 * (1 + (act - 1) * 0.10 + floor * 0.012 + (elite ? 0.35 : 0));
  const dmgBonus = elite ? 1 : 0;
  const maxHp = Math.round(def.hp * hpScale * (0.92 + rng.next() * 0.16));
  return {
    uid: id + '-' + Math.floor(rng.next() * 1e9),
    id, name: def.name, title: def.title, art: def.art, glyph: def.glyph,
    hp: maxHp, maxHp, block: 0, elite,
    status: { poison: 0, weak: 0, vuln: 0, str: 0, frail: 0 },
    dmgBonus, phase: 1, intent: null, lastMove: null,
    moves: def.moves,
  };
}

export function rollIntent(enemy, rng) {
  // Avoid repeating the same move three times; boss enrages below half HP.
  let pool = enemy.moves;
  if (enemy.id === 'lucifero' && enemy.hp <= enemy.maxHp / 2 && enemy.phase === 1) {
    enemy.phase = 2;
    enemy.status.str += 4;
    enemy.enraged = true;
  }
  if (enemy.lastMove && enemy.lastMove.count >= 2) {
    pool = pool.filter((m) => m.label !== enemy.lastMove.label);
  }
  const move = rng.weighted(pool.map((m) => [m, m.w]));
  enemy.intent = { ...move };
  if (enemy.lastMove && enemy.lastMove.label === move.label) enemy.lastMove.count++;
  else enemy.lastMove = { label: move.label, count: 1 };
  return enemy.intent;
}
