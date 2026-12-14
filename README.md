<p align="center"><img src="docs/hero.png" alt="SwitchBack" width="360"></p>

# SwitchBack

Card game: empty your hand first. Currently local only (you vs bots). Online play comes later, after the game itself is polished. Rules: see [RULES.md](RULES.md).

## Run

Requires Node.js 18+.

```bash
npm install
npm run dev     # open the printed URL
npm test        # rules + bot tests
npm run build   # production build to dist/
```

## Structure

| Path | Purpose |
| --- | --- |
| `src/game/rules.js` | Pure game logic (setup, play, change, draw). No UI code, so a server can reuse it later. |
| `src/game/bot.js` | Simple bot: plays the closest fitting card; else draws; else changes. |
| `src/game/rules.test.js` | Tests (incl. 200 full bot games). |
| `src/App.jsx` | React UI. |

## Changelog

- 0.3.0: Favicon, 3D seated opponents, card design that gets bolder the further from 52/53 (tiers 0-4).
- 0.2.0: 3D table, fanned hand, animated play/draw/change.
- 0.1.1: GitHub Pages deploy via Actions (.github/workflows/deploy.yml).
- 0.1.0: New start from switchback-l2. Rules per RULES.md, local play vs 2-5 bots.

## Roadmap (online, not built yet)

Current scope: bot games only. Planned main screen:

- **Play:** the current bot game.
- **Create room:** room name, number of players, add to public list (yes/no). Creating a room gives an **invite code**; others join with it.
- **Public room list:** rooms marked public are listed; anyone can join directly.
- **Ongoing games:** every running game is listed, so others can **spectate**.
