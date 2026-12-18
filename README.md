<p align="center"><img src="docs/hero-wide.png" alt="SwitchBack" width="900"></p>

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
| `src/game/lines.js` | What each bot personality says (shared by the local game and the server). |
| `src/net/net.js` | Browser side of online play: one WebSocket to the server that reconnects by itself; your player id is kept in localStorage so a reload puts you back in your seat. Server address: `VITE_SERVER_URL` at build time, else `ws://localhost:8787/ws` on localhost, else the Render server. |
| `src/ui/Online.jsx` | Online screens: nickname, create room, join/watch by code, public room list, the room before the game (invite code and link, seats, host settings, Start). |
| `server/index.js` | Online server: HTTP health check (`/health`) and WebSocket endpoint (`/ws`), using the `ws` package. |
| `server/rooms.js` | Rooms and the online game. The server is the referee: it runs `rules.js`, keeps the real state, and sends each person only their own hand. |
| `server/test.js` | End-to-end server tests (real server and WebSocket clients, clock sped up 100×). |
| `src/App.jsx` | React UI: game flow, HUD (turn bar with timer ring, direction badge, scoreboard, action buttons), splashes, pause menu, results, keyboard shortcuts. |
| `src/ui/Title.jsx` | Title screen: animated logo, floating real card art, player/round selectors, settings. |
| `src/ui/HowTo.jsx` | "How to play" rules panel. |
| `src/ui/Portrait.jsx` | Small SVG player portraits (same colours as the 3D people). |
| `src/three/Scene3D.js` | First-person three.js scene: table, people, cards, particles. |
| `src/three/cardTexture.js` | Draws all 104 unique card faces. |
| `src/three/cardMesh.js` | Rounded card mesh, shine and halo. |
| `src/three/people.js` | 3D people (faces, arms, outfits). |
| `src/three/fx.js` | Direction arrow and one-shot effects. |
| `src/three/showcase.js` | Per-card cinematics for 1-5 and 100-104 (follow camera, landing camera, effects, sky). |
| `src/three/pixelfx.js` | Pixel-art sprite particles (snow, embers, flames, coins, sparks, rain, ash, ice shards), generated at runtime. |
| `src/three/room.js` | The lounge around the table (floor, rug, walls, sconces, art, pendant lamp with light cone and dust) and the drinks/chips at each seat. |
| `src/three/post.js` | Post-processing: bloom, vignette, contrast curve, film grain. |
| `src/three/themeprops.js` | 3D scenery for themes 6-10 and 95-99 (jellyfish, crystals, trees, moon, gears, dunes, sakura, neon grid, crown, code rain). |
| `src/three/cardThemes.js` | Theme art painted on the faces of cards 1-5 and 100-104. |
| `src/audio.js` | Synthesized sound effects (WebAudio). |
| `src/three/textures.js` | Procedural canvas textures (felt, wood, fabric, ice, lava, coin). |
| `src/three/props3d.js` | Procedural 3D props (ice clusters, frost glaze, aurora, storm clouds, lightning, meteor rocks, craters, sun, gold coins). |

## Changelog

- 0.30.2: Fixed online games freezing (your turn shown but no timer, "It's not your turn", chat silent). Cause: the connection could die without the browser noticing (phone locked, network switch), or the server restarted (redeploy, waking from sleep) and lost its rooms while screens kept showing the old table. Now the browser sends a heartbeat every 10 s and reconnects at once when nothing comes back for 25 s or when the app returns to the foreground; on reconnect it gets the current table again. The server's welcome says whether your room still exists; if not (server restarted), you go back to the online menu with a message. A "Connection lost. Reconnecting..." banner shows during a game while offline. The heartbeats also keep the free server awake during a game.
- 0.30.1: Better on phones. Held upright: the camera sits further back and higher with a view wide enough for the whole table and everyone at it; the hand has its own view so all cards fit across the screen; the scoreboard becomes one row of small chips under the top bar; Change / Draw 1 sit in a row right above the hand (the scene reports the hand's height to the page as the CSS variable `--hand-h`), with Chat above them; smaller logo, title, result table and banners. Held sideways: the title menu fits without scrolling, the result screen fits with its button, and the open chat stays clear of the scoreboard. Fixed: in portrait the hand was laid out for a wider view than its camera showed, so cards fell off the screen edges.
- 0.30.0: Online play (see Online play below). New Node server (`server/`, WebSocket with the `ws` package) that referees the game with the same `rules.js`: nickname login, rooms with 5-letter invite codes and invite links, public room list, spectators, bots in empty seats and in place of players who drop out (you get your seat back when you reconnect), everyone sees each cinematic before the next turn, server-side turn timer, chat and bot chat lines for the whole table. Title screen: PLAY ONLINE button. Bot lines moved to `src/game/lines.js`. CI also runs the server tests.
- 0.29.0: Cinematics change every time. Each play rolls a new camera move (10 landing shots) and hover style (9: orbit, rise, fly-by, pull-back, top-down, whip, dolly-zoom, handheld, dutch angle), never the same as the last time that card was played; orbit direction, start angle, speed, radius and height are random too. Random twists (1-3 per play): slow motion, double shockwave, blackout before the hit, card spin, zoom punch, quake, swaying horizon. 10% chance of a CRITICAL! hit (gold stamp, light pillar, bigger shake and bursts, slow motion). Title banner enters in one of 4 styles (slam, wave, spread, glitch). Colours shift slightly, burst size and length vary, and cards you have seen twice get a shorter hover. Big moments (winning card, chain of 3+, combos) get more twists and a 30% CRITICAL chance. Tall props (crown, black hole, nova, clockwork, phantom) skip top-down shots so they stay in frame.
- 0.28.0: Looks like a real game. New title screen (chunky animated logo, slowly turning light rays, real card art floating in 3D, segmented Players/Rounds selectors, big pulsing PLAY button, How to play, sound and graphics switches). New fonts bundled with the game: Lilita One for titles and numbers, Nunito for text (npm packages @fontsource/lilita-one and @fontsource/nunito; no requests to outside font servers). HUD redesign: turn bar with a countdown ring, coloured direction badge with the center card, chunky action buttons with key hints, scoreboard with player portraits and a crown for the leader, game-styled name tags and speech bubbles. Round splash (ROUND 1 OF 3 / FINAL ROUND) and YOUR TURN banner. Pause menu (Esc or the pause button: the timer and bots stop), keyboard shortcuts (C Change, D Draw 1, Enter play combo, Esc cancel/pause), button hover/click sounds. Results screen with medals, portraits, VICTORY heading, Play again / Title screen. Loading screen with progress bar and tips. Compact layout for phones held sideways.
- 0.27.0: Combos with cinematic cards play as one: all the combo's cards rise together side by side, the camera circles the group, they slam down together and one mixed cinematic plays, led by the strongest card (sky, camera, backdrop) with every card's props, weather, bursts and sounds, and a combined title (e.g. SYNTHWAVE + DESERT SUNSET + SAKURA, COMBO ×3). The score popup now waits until the cinematic is over. Pixel sprites: new light dust and tumbling cherry petals replace the dark ash where it was tinted (sand, petals, spores, frost), and each card's hover aura uses its own colour.
- 0.26.1: Fixed: when cards with their own cinematic followed each other (inside a combo, or played back to back by different players), the later card cut the earlier one's cinematic short. Combo cards now wait for each cinematic to finish before the next card comes down, and bots, your turn and the round results all wait until the table is free (including the victory scene).
- 0.26.0: More ways to score. Reverse cards (exactly 10 against the direction; the direction stays), combos (consecutive cards in one turn: tap the first card, tap the next ones to add, tap the last again or press Play), chain multiplier for playing on your own turns in a row (up to x3), and matches of 1/3/5 rounds with a live scoreboard and a results table after each round (+10 for the winner, −1 per card left). Bigger plays get bigger effects: COMBO / REVERSE / CHAIN popups, rings, particles and shake. Bots now have personalities (Mina steady, Jun cautious, Rex aggressive, Ava trickster, Kai chill) that play, think and talk differently; while thinking they hesitate (hand hovers over the cards, glances around, hand to chin on hard choices), and they react with expressions: cheering arms-up on big plays, surprise, crossed-arm annoyance when drawing, worry when someone is close to winning.
- 0.25.1: Fixed: the ROYAL (98) cinematic camera dropped inside the crown, so the crown was not visible. It now uses a new 'regal' front camera that stays outside and aims at the crown, and the crown hovers lower and slightly smaller.
- 0.25.0: Low cards no longer share one ice theme. 1 stays ABSOLUTE ZERO (ice); 2 is EVENT HORIZON (black hole, violet void spiral, rune particles), 3 is PHANTOM (graveyard mist, floating ghosts and candles, wisp particles), 4 is BLOOD MOON (giant red moon, dead trees, bats, embers) and 5 is TOXIC (acid sky, glowing pools, hazard barrels, smokestacks, bubbles). Each has new card art, cinematic sky, distant backdrop, 3D props, pixel sprites and sound.
- 0.24.0: Grander extreme-card backdrops. The cinematic sky now has a domain-warped nebula, fine twinkling stars, a soft galactic band and a horizon glow. Each extreme theme adds a rotating runic sigil (behind its sun, or overhead for Blizzard/Thunderstrike), slow god rays, rugged floating islands with glowing veins, tall light pillars and a sea of drifting clouds below the horizon; mountain ridges are four times sharper with a glowing crest line; the volcano is rugged and the supernova's ring is a swirling accretion disc. Pixel particles redone: larger hand-shaded sprites with more frames (snowflakes, embers, spinning coins, sparks, flames, rain, ash, crystal shards), a soft glow halo, per-sprite twinkle, pop-in with overshoot, shrink and colour cooling over life. Fixed: stray pale squares in cinematics (sky stars were drawn as whole grid cells, and the last sprite frame could sample past the atlas edge); impact speed lines no longer show a square edge.
- 0.23.0: Visual quality pass. New card-lounge room (`room.js`): plank floor, round patterned rug, panelled walls with damask wallpaper, warm wall sconces with glow, framed art, and a brass pendant lamp with a soft volumetric light cone and drifting dust; the walls fade away while a cinematic shows its own sky. Post-processing (`post.js`, high quality only): soft bloom on bright effects and particles, vignette, gentle contrast curve and fine film grain. Warmer, moodier lighting with a fill light and a cool back light. Drinks and chip stacks in front of each bot. Faces: coloured irises with eye highlights and blush; smoother heads. Brass table trim and a smoother wooden rim.
- 0.22.0: Quality audit. Fixed: the 20-second turn timer never started after a bot's turn (it only ran when the game state changed while no animation was busy). Faster start: the 3D scene is now loaded on demand and three.js is split into its own chunk (menu bundle 889 kB -> 158 kB). GPU memory (geometries, textures) is freed when a game ends. Buttons got aria-labels. Verified: 1,200 bot-only games across 3-6 players always finish, never lose a card (104 always accounted for).
- 0.21.0: Backdrops of the ten extreme cards redone to feel natural and mysterious: three hazy mountain-ridge layers (painted per theme, fainter with distance), drifting mist, twinkling stars on night themes, and a softer landmark per theme (glow sun, aurora curtains, shattered moon with orbiting shards, storm clouds with distant bolts, ringed planet, volcano with ember arcs, giant star with nebula).
- 0.20.0: Grand distant backdrops for the ten extreme cards (ice peaks, aurora curtains, blizzard vortex, glacier walls, shattered moon, gold pyramids, supercell storm, ringed planet with asteroids, erupting volcano, giant star with nebula). Supernova (104) now ends with the star exploding and a full-screen white-out. Camera far plane raised to 100.
- 0.19.0: Themes 6-10 and 95-99 now have 3D scenery (`themeprops.js`: jellyfish and light shafts, glowing crystals, pine trees and mushrooms, moon with stars and clouds, spinning gears, dunes with cactus and tumbleweed, cherry trees, synthwave sun and neon grid, spinning crown, falling code), extra pixel particles and a themed pixel burst on landing.
- 0.18.0: Ten more unique themes for cards 6-10 and 95-99: Deep Sea (6), Crystal Cave (7), Spirit Forest (8), Moonlight (9), Clockwork (10), Desert Sunset (95), Sakura (96), Synthwave (97), Royal (98), Matrix (99). Each has its own card art, its own shorter cinematic (own sky, weather, camera and sound) and a lighter impact than the ten extreme cards. Cards now carry live particles on their face (snowflakes, bubbles, fireflies, petals, sparks, code rain and so on per theme; other high-tier cards get a golden shimmer).
- 0.17.0: Higher quality theme cards: painted at double resolution, with light glows, stars and bokeh, layered depth, a vignette, glossy sweep, grain and a rim light. All text is gone from the card art (only the numbers remain); the theme is told by the picture alone.
- 0.16.0: The ten extreme cards now show their theme on the card face (`cardThemes.js`): ice snowflake (1), aurora (2), blizzard (3), glacier (4), shattered frost (5), gold coins (100), lightning (101), meteors (102), flames (103), supernova (104), each with a title ribbon.
- 0.15.0: The card that ends the game now triggers its own cinematic after its landing effect: gold VICTORY with an orbiting camera, fireworks, confetti, light pillar, fanfare and vibration when you win; when a bot wins the camera pushes in on the winner with a blue "NAME WINS" banner. Your hand now slides out of the picture while any cinematic plays and slides back afterwards.
- 0.14.0: "Juice" pass for the ten extreme cards. Impact now has a hit-stop followed by slow-motion, a bigger screen punch, white speed lines, a colored vignette, four shockwave rings, glowing floor cracks, a much bigger particle burst, phone vibration and a card-specific explosion (ice shatters, blizzard gust, coin burst, four instant lightning bolts, a six-meteor volley, a fireball burst). The title slams in letter by letter with a MYTHIC / LEGENDARY rarity line. All-new synthesized sound (`audio.js`, no files): card swish and thud, draw, change, deal, a turn ping, win and lose jingles, a rising charge-up while the card floats, and a themed impact sound for every extreme card. Speaker button (top right) mutes.
- 0.13.0: The hand now has its own fixed camera and is drawn in a second pass, so your cards stay visible (and clickable) during every effect and cinematic. The floating showcase card now turns toward the camera smoothly instead of snapping. Bots no longer seem to take cards from the deck when they play: their fan refills in place, cards only fly from the deck on the deal or when that bot draws, and old center cards visibly fly back into the deck.
- 0.12.0: Fixed the invisible table and people on real GPUs. Cause: the shadow map was never rendered before the first lit draw calls (shadow updates were throttled), so the browser rejected every lit object (`Mismatch between texture format and sampler type`). The shadow map now renders from the first frame. Safety net: shader errors or a failed self-check of the table automatically step down to simpler graphics (no shadows, simple lighting, unlit), and the menu has a "Compatibility graphics" checkbox (also `?safe`). Cards 6-99 outside 40-60 now each get their own small camera move (drift, bob, roll, pan, push-in or pull-out, varying direction and speed).
- 0.11.0: Start-up black screen fixed: all shaders are compiled before the first frame and a loading screen covers the wait. Procedural textures (no image files) on the felt table, wood rim and leg, floor tiles, knit shirts, woven trousers, frosty ice, cracked lava rocks and coins (`textures.js`). All default particles are now crisp pixel-art glints. Every extreme card has its own camera style (circle, dutch tilt, whip, rise, top-down, dolly zoom, handheld, fly-by, pull-back; landing moves: dolly, orbit, whip, crane, spiral, top-down, zoom, dutch, low, pull). Turn timer now starts only after animations finish and ignores stale turns (guards against an unwanted automatic Change).
- 0.10.0: Brighter sky and background (no more black screen). Showcase cards (1-5, 100-104) now float up above the table, the camera circles the card (own orbit per card), then the card slams into the center with shockwaves, flash, shake and a title banner. Each extreme card has its own theme: ice crystals (1), aurora (2), blizzard (3), rising ice pillars (4), orbiting ice shards (5), gold coin rain (100), electric arcs and lightning (101), meteors and craters (102), flame wall (103), supernova (104). Effect strength now scales with distance from 52/53: 40s-60s nothing, 70s slight particles and a tiny camera nudge, further out stronger camera sway, push-in and shake. Hand cards tilt toward the mouse from farther away and turn about twice as much.
- 0.9.0: Cards 1-5 and 100-104 now have a follow camera that chases the flying card (chase / orbit / rider / low / top styles) and hands over smoothly to the landing cinematic. Backgrounds rebuilt with pixel-art sprite particles and procedural 3D props (ice crystals + frost glaze, aurora ribbons, storm clouds + lightning bolts, meteors with craters, pixel flame wall, supernova sun, gold coin shower). Cards near 52/53 (tiers 0-1) have no particles or effects at all.
- 0.8.0: Performance (draw calls cut by more than half: merged people meshes, only visible card faces drawn, throttled shadows, capped pixel ratio, texture prewarm, auto quality drop on slow frames). Calm cards near 52/53 are now plain. Cards 1-5 and 100-104 each play a custom cinematic: own camera move, own effects, animated sky.
- 0.7.0: Wide README banner; hand cards tilt toward the mouse when it is near; cards ~15% smaller with larger corner numbers.
- 0.6.0: Rounded 3D cards, better 3D arrow (extruded, glowing, flowing chevrons), detailed people (faces, blinking, moods, jointed arms, outfits, accessories, shadows), tier 5 "mythic" cards (1, 2, 103, 104) and bigger glow/sparkle scaling toward the extremes. Playing a mythic card triggers a cinematic effect (spin, shockwaves, light pillar, fireworks, snow/embers, screen flash, title banner). Chat starts collapsed.
- 0.5.0: Chat panel (bots reply; real player chat comes with online play) and a 20-second turn timer (automatic Change).
- 0.4.0: First-person real 3D (three.js): you sit at the table, bots sit around it. Calmer hover, wider card spacing, hand wraps to extra rows, unplayable cards stay visible and show a reason when clicked. Ornate unique card art (shine sweep on rare cards), particles (motes, landing bursts, trails, confetti). Fixed clipped direction text and wrong number shown mid-draw.
- 0.3.0: Favicon, 3D seated opponents, card design that gets bolder the further from 52/53 (tiers 0-4).
- 0.2.0: 3D table, fanned hand, animated play/draw/change.
- 0.1.1: GitHub Pages deploy via Actions (.github/workflows/deploy.yml).
- 0.1.0: New start from switchback-l2. Rules per RULES.md, local play vs 2-5 bots.

## Online play

Title screen → **PLAY ONLINE** → pick a nickname (no signup).

- **Create room:** room name, 3-6 players, 1/3/5 rounds, public or not. You get a 5-letter **invite code**; tap it to copy an invite link (`…?room=CODE`, opening it joins the room).
- **Join** with a code, or from the **public room list**. **Watch** any room (public list or code) as a spectator: you see the table from the first player's seat, never anyone's hand.
- **Bots fill seats:** the host can start at any time; empty seats are played by bots. A player who leaves or loses the connection is played by a bot until they come back (same browser: you return to your seat).
- **Cinematics:** everyone sees every card's cinematic. The server waits until every connected player's table has finished showing a move (with a time limit) before the next turn starts. The 20-second turn timer runs on the server.
- **Connection:** a heartbeat every 10 s; a dead connection is replaced at once and the table is sent again. Rooms live in the server's memory, so a server restart (redeploy) ends running games; players are told and sent back to the online menu.
- **Fair play:** the server checks every move with `rules.js`; other players' cards are sent as face-down placeholders, so they cannot be read from the browser.

### Running the server

```bash
cd server && npm install
```

```bash
node server/index.js
```

It listens on port 8787 (or `PORT`). `npm run dev` on localhost connects to it automatically. Server tests: `cd server && npm test`.

### Hosting

The server runs on Render as `switchback-online` (https://switchback-online.onrender.com, free web service, Singapore: Node, build `cd server && npm ci`, start `node server/index.js`, health check `/health`). Render redeploys it on every push to `main`. A free service sleeps after 15 minutes without visitors; the first player to connect then waits up to about a minute ("Waking up the server...").
