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

### 2026-12-31T13:41:00-05:00 — Claude

- Two roundabouts (owner request, before the race). Mayalu has a planted island in front of the long brick house, which is rebuilt with brickwork, shutters and a rusty tin roof; nothing drives toward you beside the house any more, only away to the left or right. The palace end of Durbar Marg has a round traffic police post with an officer signalling, in place of the end of the hoop fence, and turquoise flag poles behind the railing.
- Durbar Marg traffic is now part of the Jamal lane instead of a separate crossing loop, at the city speed of 6 m/s (it was 8.46). Lanes, positions and collision are in `src/kathmandu/roundabouts.ts`. See [KATHMANDU_HANDOFF](docs/KATHMANDU_HANDOFF.md).
- Typecheck, all 1,149 tests and web export passed. In Chrome: guided walks from Mayalu past the statue and round the police post into the palace garden, with live traffic, at desktop size, and the palace end at phone size, no page errors. Riding was only checked by tests, and nothing was tried on a real phone. Next, when the owner says so: the New Road to Durbar Marg race.

### 2026-12-30T23:09:00-05:00 — Claude

- Phatphate, a second walk-in bike shop, replaces the brass shop corner in Ason Chowk (owner request): the Cheel Bijuli electric bicycle and Cheel Aandhi racing bicycle, the Gaida Jhilke and Gaida 220 motorbikes, all faster than Chautari's of the same kind. Prices and rents are the owner's; designs and names are our own, and all three bike brands are now used. See [PAHIRAN](docs/PAHIRAN.md#phatphate).
- Both bike shops share `src/pasal/bikeShop.ts`, and motorbikes share `src/vehicles/models/motorbike.ts`. The older bikes and Pangra Cycles came out identical, triangle for triangle.
- Typecheck, all 1,145 tests and web export passed. In Chrome: walked in from Ason, rented, bought, sat on the bikes, rode out and rode in the city, with the shop and bike list at desktop and phone size, no page errors. Not tried on a real phone. Names had only a quick web search. No engine or tyre sounds yet. Next: check the New Road to Durbar Marg route is rideable, then build the race.

### 2026-12-30T21:28:00-05:00 — Claude

- Character studio rework (owner request). Body types are now clearly different from the front and side, each with a picture tile; Hourglass shows as Curvy, Petite as Slim or Lean, Full as Plus size or Heavy (saved names unchanged). The numbers are in `src/character/body.ts`. Hair is made of fine strands, eye glitter is real flakes, shimmer lipstick is pearly, and ears and brows are more detailed. See [VISUAL_ASSETS](docs/VISUAL_ASSETS.md#character-studio).
- Typecheck, all tests and web export passed. Rendered every hairstyle, studio outfit and special set. In Chrome: the studio at desktop and phone size, all five sports, both open worlds, Rosie, Soltini, Nepville and the shops, with no page errors. Not tried on a real phone. Building one character takes about as long as before, except up to twice as long under the heaviest embroidered sets.
- Next, when the owner says so: the Ason bicycle shop, then the New Road race.
