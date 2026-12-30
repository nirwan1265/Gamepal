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

### 2026-12-30T17:52:00-05:00 — Claude

- New ride physics for all five bikes in Kathmandu, Chautari and indoors: one `drive()` in `src/vehicles/`, one row of numbers per vehicle, ready for cars (owner request, first step of a New Road to Durbar Marg race). Owner decisions: arcade feel, not simulation; the race comes next, then a team shooter in Basantapur whose style is still open. See [WORLDS](docs/WORLDS.md#vehicles-riding-and-driving).
- Fixed a crash when opening Places in Kathmandu: ten stops added with New Road and Kanti Path had no label on the square map.
- Typecheck, all tests and web export passed. In Chrome: rode with speed-up, coasting, braking, reversing, drifting, kerbs and a guided ride on New Road, plus Chautari, the showroom, Gamepal Clothing and Soltini, with no page errors. Stick and Drift worked together with two simulated touches at phone size; not tried on a real phone. Next: check the whole race route is rideable, then build the race.

### 2026-12-30T12:20:00-05:00 — Claude

- One exit door for every building (owner decision), taken from Rosie: `src/world/exitDoor.ts` has the sliding doors, sign, street view and walk-out check. Rosie, Pahiran, Gamepal Clothing, Gamepal Jewellery and Soltini use it; Durbar Mall keeps its elevator. The shops had no working door before. See [WORLDS](docs/WORLDS.md#the-exit-door-of-a-building).
- Typecheck, all tests and web export passed. Rendered all five doors closed and open, and in Chrome walked out of each building with no page errors. Next: playtest on a phone.

### 2026-12-30T07:07:00-05:00 — Claude

- Leaving a game now returns to the world the player came from, at the same spot, instead of always Chautari (owner decision). One helper, `src/world/wayBack.ts`, serves every game, darts, cue and the casino exit; prompts and result screens say "Back to Kathmandu" (or wherever). Chautari party games keep Chautari open underneath. See [WORLDS](docs/WORLDS.md#leaving-a-game).
- Typecheck, all tests and web export passed. In Chrome: finished a friend's Snakes & Ladders from Mahankal and got the thank-you call back there; left Flash (setup screen) to Rosie, darts and a finished table tennis match to Kathmandu, a party volleyball game and the casino to Chautari, and a game opened by link to Chautari, with no page errors. The football, volleyball and card-game result buttons were not reached by playing. Next: playtest on a phone.
