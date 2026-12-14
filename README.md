[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/zik31795-bot/lanternfall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/zik31795-bot/lanternfall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# Lanternfall Tactics

A turn-based tactics game about four lantern wardens holding a river
valley at dusk against the Ashen Host — across three missions that end
with the Pyre Tyrant.

**Bram** the Ember Warden holds chokepoints and stuns with Shield Slam;
**Sella** the Lantern Archer shoots at range 2–3 and rains a Piercing
Volley in a cross; **Odile** the Mist Alchemist mends allies for 14 HP;
**Rin** the Gale Duelist dashes in for a counter-proof Gale Rush. Every
hero moves then attacks (or uses an ability on cooldown) each turn, then
the enemy phase answers: imps swarm, brutes lumber, gloom snipers shoot
from range 3, smoke hexers strike at range 2, and the Tyrant breathes
fire. Terrain changes the plan — lantern pines give +2 DEF and 20 evade
but cost 2 to enter, high ground grants +2 ATK, the river only crosses
at the bridge, and shrine lanterns heal 4 HP a turn. Hover any foe for
an honest damage forecast (damage, hit %, crit %, and whether it
counterattacks) before you commit; misses tell you why. Heroes level up
between missions and carry their wounds, so a sloppy ford crossing
haunts the shrine pines.

## How to play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and
visit the local address it prints. No build step, no network requests,
no assets — all art is drawn on canvas and all sound is synthesised
with WebAudio.

- **Click a hero** (or **1–4** / **Tab**) — blue tiles are movement
  (terrain costs included), red tiles are attack reach
- **Click a blue tile** to move, then **click a red-ringed foe** to
  attack; hover foes first for the damage forecast
- **Q** or click the ability card — Shield Slam, Piercing Volley,
  Lantern Mend, Gale Rush (cooldowns shown)
- **E** or the END TURN button — the Ashen Host moves
- **Arrows + Enter** — keyboard cursor play · **Space** wait ·
  **Esc** cancel · **R** restart mission · **M** mute

The turn-order strip, unit cards with HP/ATK/DEF/MOVE/RANGE, objective
banner and battle log are always on screen.

## Files

- `game/index.html` — the page (1280×800 canvas: battlefield + panel)
- `game/src/rng.js` — seeded random helpers
- `game/src/data.js` — terrain, four hero classes, enemy kinds, three missions
- `game/src/board.js` — movement range (Dijkstra + terrain costs), attack
  reach, damage forecast, turn order
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/render.js` — battlefield, overlays, unit silhouettes, panel,
  turn-order strip, title and settlement screens
- `game/src/game.js` — state, turn rules, abilities, counterattacks,
  enemy AI phase, campaign progression, input
- `game/src/shots.js` — deterministic `?shot=` scenes used for screenshots
- `screenshots/` — four real renders of the game (cover first)
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with the vendored kit builder
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged
- `serve.ts` — a tiny local static server for trying the game

## Bounty note

Built for the make.fun bounty **best-turn-based-tactics-game-20261213-1600**
("Make the best turn-based tactics game"): an original, complete
turn-based tactics game with a grid, units with moves and ranges, a
visible turn order, and an enemy force to defeat on maps that end.
