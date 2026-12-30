# Gamepal agent guide

The durable handoff between Codex, Claude and other contributors. Read this first, then only the doc for the area you are changing. Keep this file short: details belong in `docs/`.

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

| Area | Preset | Read |
| --- | --- | --- |
| Marriage | `bhoos-pagat-v1` | [MARRIAGE_RULESET](docs/MARRIAGE_RULESET.md) |
| Flash/Faras | | [FLASH_RULESET](docs/FLASH_RULESET.md) |
| Kitti | | [KITTI_RULESET](docs/KITTI_RULESET.md) |
| Call Break | `nepali-call-break-v1` | [CALL_BREAK_RULESET](docs/CALL_BREAK_RULESET.md) |
| 29 | `nepali-twenty-nine-v1` | [TWENTY_NINE_RULESET](docs/TWENTY_NINE_RULESET.md) |
| Joker | `owner-joker-v1` | [JOKER_RULESET](docs/JOKER_RULESET.md) |
| In Between | | [IN_BETWEEN_RULESET](docs/IN_BETWEEN_RULESET.md) |
| Dhumbal, Jutpatti | | [DRAW_PAIR_RULESETS](docs/DRAW_PAIR_RULESETS.md) |
| Ludo | `nepali-ludo-v1`, `gamepal-six-arm-v1` | [LUDO_RULESET](docs/LUDO_RULESET.md) |
| Carrom | | [CARROM_RULESET](docs/CARROM_RULESET.md), [CARROM_PHYSICS](docs/CARROM_PHYSICS.md) |
| Snakes & Ladders | `gamepal-nine-boards-v3` | [SNAKES_AND_LADDERS_RULESET](docs/SNAKES_AND_LADDERS_RULESET.md) |
| Baghchal | `nepali-baghchal-v1` | [BAGHCHAL_RULESET](docs/BAGHCHAL_RULESET.md) |
| Chess | `gamepal-chess-v1` | [CHESS_RULESET](docs/CHESS_RULESET.md) |
| Football, Volleyball, Table Tennis | | [FOOTBALL](docs/FOOTBALL_RULESET.md), [VOLLEYBALL](docs/VOLLEYBALL_RULESET.md), [TABLE_TENNIS](docs/TABLE_TENNIS_RULESET.md) |
| Shuffle, cut and deal | | [DECK_PREPARATION](docs/DECK_PREPARATION.md) |
| Card tables, catalog, shop, wallet, settings, orientation | | [SHARED_UI](docs/SHARED_UI.md) |
| Pahiran, Gamepal Clothing and Jewellery shops, special outfits, jewellery | | [PAHIRAN](docs/PAHIRAN.md) |
| Shared world controls (top bar, phone, dock), adding a world | | [WORLDS](docs/WORLDS.md) |
| Kathmandu, Dash, skate park, Soltini | | [KATHMANDU_HANDOFF](docs/KATHMANDU_HANDOFF.md), [MAPS](docs/MAPS.md) |
| Adding a Kathmandu place | | [Add a new place](docs/KATHMANDU_HANDOFF.md#add-a-new-place) |
| Rosie snooker, pool, darts | | [ROSIE](docs/ROSIE.md) |
| Art assets | | [VISUAL_ASSETS](docs/VISUAL_ASSETS.md), [NEPVILLE_ART](docs/NEPVILLE_ART.md) |

Each ruleset doc ends with "Agent notes": code locations and owner decisions that used to live here.

## Git and authorship

- Repository `https://github.com/nirwan1265/Gamepal.git`, branch `main`.
- Commit as `nirwan1265 <tandukar.nirwan@gmail.com>`. Never add an AI as author or co-author. Commit and push only when authorized.
- Work on `main` only. Do not create feature branches; commit and push straight to `main`. Old code that is replaced or split up goes in `old_files/`.
- Run `git status --short` first and inspect `git diff` before committing. Do not overwrite unrelated local changes; a fresh clone has pushed work only.

## Handoff log

Add one newest-first entry per substantial session: ISO timestamp, what changed, verification, open decisions, next action. Keep only the three newest here and move older entries to the top of [docs/AGENT_HISTORY.md](docs/AGENT_HISTORY.md).

### 2026-12-29T21:30:00-05:00 — Claude

- Past the New Road Gate, the gate road meets Kanti Path at a T, built from the owner's photos: turning left, a divided road with a planted divider and palms, the red lane of waiting tempos, microvans and taxis, the army hospital (arched-grille wall, colonnaded block, salmon and glass tower), the microvan park, the puja shop row and Mahankal temple with its red gate, golden lions, three-roofed pagoda and prayer flags, opposite an island with a big tree. Traffic keeps left, including moving tempos and microvans; the right-hand end is drawn but closed. Places and taxi stops added; the old one-way stub is gone. See [Kathmandu handoff](docs/KATHMANDU_HANDOFF.md). The owner will refine the New Road Gate's details.
- Typecheck, lint, 1,052 tests and web export passed. In Chrome: viewed the gate road, junction, hospital and temple, with no page errors. Next: bend Kanti Path toward Jamal (notes in the handoff) and playtest frame rate on a phone.

### 2026-12-29T18:30:00-05:00 — Claude

- New Road continues from the Juddha Shamsher statue to the New Road Gate, from the owner's street photos: Bishal Bazar's gate, the bank and jewellers, Pipal Bot with its sacred fig and shikhara, the glass tower, shop rows, the pink Newari house, Gate Market and the white gate with towers, lion faces and relief niches. Both kerbs have the red railings, with zebra crossings, lamps and cables; traffic keeps left and rounds the statue; a one-way stub beyond the gate waits to join Bhotahiti and Jamal. The skate park moved there as **New Skate Park**; Swayambhu got its Dallu shop row back and a corner house on the old lot. See [Kathmandu handoff](docs/KATHMANDU_HANDOFF.md). The hill rule for world z < 0 now applies only west of world x 300.
- Typecheck, lint, 1,045 tests and web export passed. In Chrome: viewed every New Road stop, walked through the gate, checked the skate park gate and the old Swayambhu lot, with no page errors. Next: playtest frame rate on a phone and connect the gate street to Bhotahiti and Jamal.

### 2026-12-29T13:40:00-05:00 — Claude

- Every world now gets its controls from one hook, `useWorld` (`src/world/`): the top bar (profile, shop, phone, settings, game list), the dock (places, bike, emotes, camera) and their popups. Chautari, Kathmandu, the showroom, Soltini Casino and the shops use all of it; Rosie and Nepville gained the top bar and phone. The phone works everywhere (Taxi only in Kathmandu) and looks less like an iPhone: purple case, a round front camera and a close button. Every photo goes to the Gallery. Old versions of `Dusk.tsx` and `IndoorControls.tsx` are in `old_files/lounge/`. How to add a world: [WORLDS](docs/WORLDS.md).
- Typecheck, lint, 1,041 tests and web export passed. In Chrome: opened all seven worlds and checked the top bar, dock, phone apps and emotes in each, with no page errors. Next: playtest on a phone.
