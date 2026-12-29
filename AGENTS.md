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

### 2026-12-29T12:10:00-05:00 — Claude

- Kathmandu has a phone (top bar, beside Settings) with three apps. **Taxi** rides to ten drop-offs for 50 to 300 coins depending on distance, with a short ride screen. **Camera** is a button-free photo mode with a selfie flip. **Gallery** keeps the last 12 photos with their place and date, with delete and download on web. It replaces the old Take photo button. Code is in `src/phone/`; see [Kathmandu handoff](docs/KATHMANDU_HANDOFF.md#phone).
- Typecheck, lint, 1,038 tests and web export passed. In Chrome: opened the phone, took a taxi from the bus park to Gamepal Clothing (coins charged), took a normal photo and a selfie, and opened both in the Gallery. Open decisions: whether taxis should cost cash rather than coins, and the fare scale. Next steps: friends and requests (step 2, needs networking approval).

### 2026-12-28T22:44:40-05:00 — Claude

- Gamepal Clothing gained a cash collection: ten formal sets (five women's, five men's, 50 to 500 cash, provisional within the owner's range) in lit glass cases along the back wall, women on the floor row and men raised behind. The reception moved beside the entrance, facing into the shop. New `stole()` builds whole shawls (front, over the shoulder, back, closed edges) and `cape()` full capes. Roulette has a rolling ball; Big Six lands on the drawn slice. See [PAHIRAN](docs/PAHIRAN.md).
- Typecheck, lint, 1,035 tests and web export passed. In Chrome: rendered all ten sets front and back, walked the new layout, and bought the Tiered Black Gown with cash. Next, confirm each price with the owner and playtest browsing the raised row on a phone.

### 2026-12-28T20:23:33-05:00 — Claude

- Kathmandu Dash now starts at the monkey at the top of the Swayambhu steps (PLAY sign, **Play Kathmandu Dash** button). The angry-monkey message shows at the summit, the monkey chases you down the steps, the run starts at their foot, and when you trip the monkey climbs on, flips and claims victory before a score card (distance, cleared, turns, session best). Every run ends back beside the monkey. The monkey hides during the run and appears when you trip, which now happens just short of the obstacle with a side camera; ↓ in mid-air drops into a slide and ↑ mid-slide jumps. Removed the old Dash button elsewhere and a stale "Browse jewellery" button at the jewellery shop. See [Kathmandu handoff](docs/KATHMANDU_HANDOFF.md).
- Typecheck, lint, 1,031 tests and web export passed. In Chrome: played the whole story from the message to the score card and back to the temple. Next, playtest the chase timing and the victory camera on a phone.
