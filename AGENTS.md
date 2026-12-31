# Gamepal agent guide

The durable handoff between Codex, Claude and other contributors. Read this first, then find your files in [docs/CODE_MAP.md](docs/CODE_MAP.md). Keep this file short: details belong in `docs/`.

## Product

Gamepal is an Expo / React Native collection of Nepali card and board games, tabletop classics and outdoor sports for iOS, Android and web, plus walkable 3D worlds (Chautari, Kathmandu, Rosie, Soltini). All seventeen catalog games have local playable prototypes; per-game status is in [docs/SHARED_UI.md](docs/SHARED_UI.md#catalog-status).

Guest profiles are device-local. The loopback-only Firebase account and Chess pilot is in [docs/ACCOUNT_PILOT.md](docs/ACCOUNT_PILOT.md). Public multiplayer and live accounts stay disabled. Do not add networking, deposits, withdrawals, real-money payments or a final visual system until the owner approves. Play money has no real-world value.

## Stack and commands

- Expo SDK 58, React Native, Expo Router, strict TypeScript. Routes in `app/`, domain code in `src/`, research and decisions in `docs/`.
- `npm install`; `npm start` (`i` iOS, `a` Android); `npm run web -- --localhost --port 8104` for browser walkthroughs.
- Verify with `npm run typecheck` (minimum), `npm test` (Vitest) and `npx expo export --platform web`. No secrets or backend needed.

## Architecture rules

- Keep game rules as typed, versioned configuration, separate from screens. Engines are deterministic and testable without React Native UI.
- Never invent a traditional rule to unblock code. Add an open question to the ruleset doc and ask the owner. Game-rule claims need a source in [docs/GAME_RULES.md](docs/GAME_RULES.md); label house rules.
- Computer players see only what their seat may see.
- Design for local pass-and-play first. Online multiplayer needs a separate architecture and product decision.
- Accessibility: scalable text, 44pt minimum targets, sufficient contrast, no colour-only state.

## Where to look

1. Open [docs/CODE_MAP.md](docs/CODE_MAP.md): it lists which file to open for every world, place, shop and game, with the rules doc for each.
2. Open only the files and the doc it names. Search the long docs (`KATHMANDU_HANDOFF`, `MAPS`, `VISUAL_ASSETS`, `AGENT_HISTORY`) instead of reading them whole.
3. When you add, move or split a file someone will look for, update the code map in the same commit. A test fails if it names a missing file.

## Git and authorship

- Repository `https://github.com/nirwan1265/Gamepal.git`, branch `main`.
- Commit as `nirwan1265 <tandukar.nirwan@gmail.com>`. Never add an AI as author or co-author. Commit and push only when authorized.
- Work on `main` only. Do not create feature branches; commit and push straight to `main`. Old code that is replaced or split up goes in `old_files/`.
- Run `git status --short` first and inspect `git diff` before committing. Do not overwrite unrelated local changes; a fresh clone has pushed work only.

## Handoff log

Add one newest-first entry per substantial session: ISO timestamp, what changed, verification, open decisions, next action. Keep only the three newest here and move older entries to the top of [docs/AGENT_HISTORY.md](docs/AGENT_HISTORY.md).

### 2026-12-31T16:58:00-05:00 — Claude

- Nepville rebuilt as a proper farm game (owner request, with farm game screenshots as reference only; all art and names are our own). Things now stand on a tile grid and can be placed, turned, moved and sold: beds, 12 kinds of tree, 9 animal homes, 7 mills, 11 food stations, a well, water tanks, a silo, a barn, a house with six styles and 13 decorations. 42 crops, mostly Nepali, which only grow once watered. Grey land opens by level and coins. New: order board, storage limits, bubbles over whatever needs something, "all" buttons, level-up window. See [GAME_RULES](docs/GAME_RULES.md) and [NEPVILLE_ART](docs/NEPVILLE_ART.md).
- Old saves are moved over with nothing lost. Menu pictures are drawn from the 3D models. The old code and painted pictures are in `old_files/nepville/`.
- Typecheck, all 1,206 tests and web export passed. In Chrome: sowed, watered, collected, fed, cooked, levelled up, bought land, placed and moved buildings, changed the house, opened an old save and visited a made-up farm; menus at desktop and at phone size both ways up; no page errors. Not tried on a real phone: a full farm at level 30 draws a lot, so check its speed there. Prices, times and levels are a first guess and need the owner's feel. Visiting a signed-in friend's real farm was not tried. Next: more maps from the owner, then the New Road to Durbar Marg race.

### 2026-12-31T15:04:00-05:00 — Claude

- Skateboard tricks and specials (owner request, before more maps and the race). Specials are now one gold SPECIAL button beside the other four, reachable with the same thumb, and work anywhere with no height rule; the stick picks the trick and tapping again makes it bigger. The top meter and the stick sequences are gone.
- 36 flips, 18 grabs, 13 grinds and slides, 9 freestyle manuals, 18 bowl-edge tricks, wallrides, 4 new ways of jumping, and 20 air, 9 rail, 3 manual and 1 bowl-edge special, each with its own look. Lists in `src/games/skate/tricks.ts` and `specials.ts`; see [GAME_RULES](docs/GAME_RULES.md). Skitching is left out: no vehicles enter the park.
- Typecheck, all 1,177 tests (every trick is performed) and web export passed. Pictures of every trick were checked. In Chrome at phone size, both ways up: filled the meter, special by tap and by Space, bigger special, manual, bowl-edge stall and plant, how-to pages, and the other sports that share the pad still open, no page errors. Not tried on a real phone. Next: the owner has more maps in mind, then the New Road to Durbar Marg race.

### 2026-12-31T13:41:00-05:00 — Claude

- Two roundabouts (owner request, before the race). Mayalu has a planted island in front of the long brick house, which is rebuilt with brickwork, shutters and a rusty tin roof; nothing drives toward you beside the house any more, only away to the left or right. The palace end of Durbar Marg has a round traffic police post with an officer signalling, in place of the end of the hoop fence, and turquoise flag poles behind the railing.
- Durbar Marg traffic is now part of the Jamal lane instead of a separate crossing loop, at the city speed of 6 m/s (it was 8.46). Lanes, positions and collision are in `src/kathmandu/roundabouts.ts`. See [KATHMANDU_HANDOFF](docs/KATHMANDU_HANDOFF.md).
- Typecheck, all 1,149 tests and web export passed. In Chrome: guided walks from Mayalu past the statue and round the police post into the palace garden, with live traffic, at desktop size, and the palace end at phone size, no page errors. Riding was only checked by tests, and nothing was tried on a real phone. Next, when the owner says so: the New Road to Durbar Marg race.
