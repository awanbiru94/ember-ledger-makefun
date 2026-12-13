# ember-ledger-makefun

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/awanbiru94/ember-ledger-makefun/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/awanbiru94/ember-ledger-makefun/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

🔥 **Ember Ledger** — the great library is burning, and every debtor in it would rather burn than pay. You are the Collector. Draft a deck of contract cards (Compound Interest, Poison Pen, Burn Notice, FINAL AUDIT…), read each enemy's telegraphed **intent**, spend your **3 energy** against Ink Imps, Paper Golems and Audit Wraiths, and climb a branching **map of 8 rows of rooms** — battles, elites, rests, shops, treasure — to burn **THE ARCHIVIST** and his ledger at the top.

**Play:** click a card, then click an enemy (keys `1`–`5` select, `E` ends the turn, `M` mutes). After every battle, draft 1 of 3 cards (or skip to stay lean); elites drop relics; rest alcoves heal or bind +8 max HP; the Quartermaster of Ashes sells cards for gold. Poison, Weak, Vulnerable, Strength, Block, draw/discard/exhaust piles — the full deckbuilder loop, in one seeded run (`?seed=` shares a run).

Built as plain static files under `game/` (canvas, ES modules, WebAudio synth, no network, no library): 19 cards as data, patterned enemy intents, a generated branching map, and a deterministic `?shot=` pose system for screenshots. Balance was tuned with a greedy bot over 20 seeds.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=53mxfdmv&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
