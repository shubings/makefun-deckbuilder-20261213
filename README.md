# Tidebound Lantern

[![make.fun competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/shubings/makefun-deckbuilder-20261213/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/shubings/makefun-deckbuilder-20261213/reward.svg)

A roguelike deckbuilder of light against the tide, built for the
[make.fun bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

You are the keeper of the last lighthouse. Each night the tide sends its
monsters up the reef — brine imps, drowned gulls, shellback crabs, and worse.
Climb the chart of rooms, fight turn by turn, draft new cards into your deck,
rest in sheltered coves, pry open sunken chests, and at the top of the reef,
silence **the Drowned Bell** before it tolls your light out.

## How to play

- **Mouse:** click a card, then click an enemy to target it. Self and
  all-enemy cards play immediately. Click a glowing room on the chart to enter it.
- **Keyboard:** `1`–`9` select/play cards (press again to hit the first enemy),
  `E` ends your turn, `Esc` cancels a selection, `R` restarts after a run ends.
  On the chart and reward screens, number keys pick rooms and cards.

## The loop

- **Chart:** 8 rows of rooms — fights, an elite Barnacle Knight, rest coves,
  sunken chests, and the boss. Choose your path; every route ends at the Bell.
- **Battle:** 3 Energy, draw 5 cards a turn. Enemies telegraph their **intent**
  above their heads (attack / block / buff / debuff), so every turn is a puzzle:
  spend Energy on damage, or brace with Block before the hit lands?
- **Statuses:** Vulnerable (+50% damage taken), Weak (−25% damage dealt),
  Strength, and Saltburn (damage over time that ignores Block).
- **Deckbuilding:** win a fight, draft 1 of 3 cards from a pool of 20
  (commons, uncommons, and rares like Sunburst Lens and Piercing Light).
  Elites and chests skew the draft toward rares. Pearls track your haul.

## Running it

The game is plain static files — no build step, no network requests, no assets.
Open `game/index.html` through any static server, e.g.:

```sh
python3 -m http.server --directory game
# then visit http://localhost:8000
```

For the competition hand-in, `main.ts` (Node 22, standard library only) copies
`game/` and `screenshots/` to `/output` and writes `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — canvas shell
- `game/src/cards.js` — the 20-card catalogue (effects as data)
- `game/src/enemies.js` — 8 tide monsters, move tables, encounter bands
- `game/src/map.js` — procedural reef chart (8 rows, guaranteed reachable)
- `game/src/battle.js` — turn rules: energy, piles, intents, statuses
- `game/src/render.js` — all canvas art (lighthouse, keeper, monsters, cards)
- `game/src/main.js` — screen flow, input, screenshot hooks (`?shot=battle|map|reward|boss&seed=42`)
- `screenshots/` — real renders of the game
- `vendor/makefun-game.ts` — the make.fun dossier library from the kit

## License

MIT — see `LICENSE`.
