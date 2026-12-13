# best-roguelike-deckbuilder-game-20261212-1600

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/dagol04/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/dagol04/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

## Abyss Ledger — a roguelike deckbuilder

Dive the drowned vault with a deck of harpoons and bulkheads. Cross a branching
chart of rooms — fights, elites, air pockets, a salvage shop, strange currents
and sunken caches — drafting a stronger deck after every victory, collecting
relics, and reading each enemy's telegraphed intent before it lands. At the top
of the chart the **Mother of Anchors** keeps the final ledger: beat her to end
the run in victory, or join the vault's accounts forever.

- **Complete deckbuilder loop:** ⚡ 3 Energy per turn, draw 5, draw / discard /
  exhaust piles, Block that washes away, and statuses — Exposed (+50% damage
  taken), Sapped (−25% damage dealt) and Brine (poison that ignores Block).
- **Cards that combine:** Lantern Flare into Pressure Surge, Winch Crank
  Strength with multi-hit Twin Hooks and Riptide Combo, exhaust synergies,
  powers, AoE, gold-on-kill — 28 original cards plus upgrades.
- **Enemies with readable intents:** ⚔️ attack with exact damage, 🛡️ defend,
  ⬆️ buff, 🌀 debuff, ⏳ a charged heavy hit next turn. Elites drop relics;
  the boss cycles six moves ending in ALL ANCHORS FALL.
- **A map that ends a run:** 8 branching rows of room types converging on the
  boss chamber, with a rest row before the final fight.
- **Polish:** fanned hand with hover lift, floating damage numbers, HP bars,
  status chips, combat log, synthesised WebAudio sound, seedable runs
  (`?seed=42`), full keyboard play (1–9 cards, E end turn, D deck, H help),
  and zero network requests — every glyph, style and sound is generated in
  the page itself.

### How to play

Click **Begin the dive**, pick a glowing room on the chart, then in combat
click a card (attacks ask you to click their target) and spend your Energy
before pressing **End Turn**. After each fight choose 1 of 3 cards to draft —
or skip to keep the deck lean. Rest to heal or upgrade, spend gold at the
shop, and save your Block for the turn a ⏳ charge lands.

## Run it

```sh
node serve.ts          # then open http://localhost:8077/
# or
python3 -m http.server -d game 8077
```

No build step and no dependencies: `game/index.html` is plain HTML/CSS/JS
split into one-job modules (`js/cards.js`, `js/enemies.js`, `js/map.js`,
`js/combat.js`, `js/render.js`, `js/audio.js`, `js/rng.js`, `js/main.js`).
Screenshot demo states live at `?shot=combat`, `?shot=map`, `?shot=reward`
and `?shot=boss`.

<sub>Entered on [make.fun](https://make.fun/?ref=wb8h7f8k&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
