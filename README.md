# Hymn of the Unmade

A party card battler told in stained glass, made from a home tabletop campaign.

Three heroes stand side by side. Each has two candles a turn, and each card burns its own hero's candles. When someone runs short, the hero beside them can lend one, and the bond between them grows. At four Bond the pair can play their Duet, a free joint move named for something they went through together. There are 28 pairs and 28 Duets.

Seven days, seven bosses, and at the end of it Tovan-El, the Architect, who thinks people are paint.

## Play

There is nothing to install or build. Browsers will not load the game from a `file://` address, so serve the folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. It also works as it stands on GitHub Pages: in the repository settings, choose Pages, then deploy from the `main` branch and the root folder.

It plays with a mouse, with touch, or from the keyboard. The question mark in the corner lists the rules, the words and the keys. Progress is saved in the browser, including the middle of a battle.

## What is where

| File | What it holds |
| --- | --- |
| `js/cards.js` | Heroes, 107 cards, Duets, keepsakes. Rules text is generated from each card's effects, so the words cannot drift from what the card does. |
| `js/foes.js` | Enemies, the seven bosses, the seven days, the Architect's Laws |
| `js/story.js` | Story moments and their choices |
| `js/battle.js` | The battle engine. Plain JSON state, no drawing. |
| `js/run.js` | The road between battles: doors, rewards, the shop |
| `js/bot.js` | A simple player, used by the hint button and by the simulator |
| `js/art.js` | Every picture in the game, drawn as leaded glass in code |
| `js/audio.js`, `js/fx.js` | Synthesised organ and glass sounds, light and shards |
| `js/main.js`, `css/style.css` | The screens |

### Adding a card

Add a line to the right hero in `js/cards.js`:

```js
['moonrise', 'Moonrise', 1, 1, 'moon', [moon(7, 'any'), guard(3)]],
// id        name       cost rarity picture  effects
```

The text, picture, upgrade and rewards follow from that line.

## Checks

```
node --test tests/*.test.mjs    # rules and content
node tools/sim.mjs 100          # plays 100 full runs at each difficulty
```

The simulator's player looks one move ahead with perfect arithmetic, so read its win rates as a way to compare changes, not as a forecast for people.

## Credits

Characters, plot and villains come from the campaign. All code, art and sound were made for this game. The typefaces are Grenze Gotisch and Alegreya Sans, both under the SIL Open Font License (see `fonts/`).
