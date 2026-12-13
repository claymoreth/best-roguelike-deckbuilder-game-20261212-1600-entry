# GILDED REQUIEM — Liebe and the Last Lantern

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/claymoreth/best-roguelike-deckbuilder-game-20261212-1600-entry/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/claymoreth/best-roguelike-deckbuilder-game-20261212-1600-entry/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete roguelike deckbuilder. Liebe, bearer of the Last Lantern, climbs a
gilded cathedral tower through three acts to face **Lucifero**, the fallen
Morning Star, and his court.

## The game

- **Branching map** — 3 acts, each a web of battle / elite / rest / shop /
  event / treasure landings ending in a boss. Every path is a wager.
- **Turn-based combat** — a fanned hand of ivory cards, 3 Energy, draw /
  discard / exhaust piles you can inspect, Block, and enemy **intents** shown
  exactly (attack, block, buff, debuff, poison) before they act.
- **38 distinct cards** — attacks, skills and powers across common / uncommon /
  rare, with multi-hit, AoE, poison, draw, energy, exhaust, retain and
  upgrade (+) versions. Starter deck of 10; choose 1 of 3 after every battle.
- **8 enemy types** — Candle Acolyte, Gilded Gargoyle, Hollow Choir,
  Oathbound Knight, Veiled Widow, Fallen Seraph, Gilded Bishop, and Lucifero
  himself, who enrages at half health. Elites hit harder and drop relics.
- **12 relics**, a merchant (cards, relic, healing, card removal), candlelit
  rests (heal or forge an upgrade), 5 choice events, treasure reliquaries,
  win/lose run summaries with score, seeded runs, and auto-save / continue.
- **Synthesized audio** — WebAudio card, hit, block, coin and victory sounds
  over a quiet ambient pad. No audio files, no network, no web fonts.

## Controls

Click a card to play it (attack cards then ask for a target), or use keys
**1–9** to play, **Enter** to end the turn, **Esc** to cancel. Click the
draw / discard / exhaust piles to inspect them.

## Structure

Static site under `game/` — open `game/index.html` in any desktop browser.
Source is split one job per file in `game/src/`: `cards.js`, `enemies.js`,
`relics.js`, `combat.js` (pure, headless-testable engine), `map.js`,
`render.js`, `audio.js`, `save.js`, `rng.js`, `main.js`. Painted art lives in
`game/assets/`; every screen degrades gracefully to obsidian-and-gold
gradients if an image is missing.

Deterministic screenshot states: `game/index.html?shot=play|menu|map|reward&seed=7`.

## License

MIT — see `LICENSE`.
