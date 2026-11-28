# Gamepal agent guide

This file is the durable handoff between Codex, Claude, and future contributors. Read it before changing the repository. Keep it concise, factual, and current.

## Product

Gamepal is a cross-platform mobile collection of Nepali card and board games for iOS and Android. The catalog includes Marriage, Flash/Faras, Kitti, Call Break, Joker, In Between, Ludo, Carrom, Snakes & Ladders, Baghchal, Dhumbal/Jhyap and Joot Paati/Jutpatti.

Current milestone: all twelve catalog games have local playable prototypes. Ludo supports Easy/Medium/Hard solo opponents and local play on classic 2–4 or six-arm 2–6 boards. In Between supports solo against 1–16 Easy/Medium/Hard computers. Snakes & Ladders supports solo against one to three computers that roll automatically. Joker supports solo against three random computers. Call Break supports solo against three Easy/Medium/Hard computers. Kitti supports solo against 1–4 Easy/Medium/Hard computers. Flash supports solo against 1–16 Easy/Medium/Hard computers. Marriage supports solo against 1–4 Easy/Medium/Hard computers. Dhumbal and Jutpatti support solo against 1–5 Easy/Medium/Hard computers and local pass-and-play. Baghchal supports solo as Tigers or Goats against Easy/Medium/Hard, plus two-player local play, a beginner guide and legal-move highlights. Carrom supports Easy/Medium/Hard solo singles/doubles as either colour, a computer partner in doubles and initial goti-direction previews. It uses a single-board preset with simplified foul/break handling; see its rules document. Board-game visuals and touch/physics feel still need owner playtesting. No game has persistent accounts or online play. Do not add networking, deposits, withdrawals, real-money payments, or a final visual system until the owner approves those decisions. Play-money ledgers have no real-world value.

## Stack and commands

- Expo SDK 58, React Native, Expo Router, and strict TypeScript.
- `npm install` installs dependencies.
- `npm start` starts Expo; press `i` for iOS or `a` for Android.
- `npm run typecheck` is the minimum required verification.
- `npm test` runs the game-engine tests with Vitest.
- App routes live in `app/`; domain data belongs in `src/`; research and decisions belong in `docs/`.

## Architecture rules

- Keep game rules as typed data/configuration, separate from screens and eventual game engines.
- Each engine must be deterministic and testable without React Native UI. Represent house rules with versioned configuration.
- Never invent a traditional rule to unblock code. Add an explicit open question and ask the owner/community.
- Marriage has substantial regional/family variation. Preserve a named default preset and expose meaningful variations.
- The default Marriage preset is `bhoos-pagat-v1`, documented in `docs/MARRIAGE_RULESET.md`. MaalTrack is a separate future preset; do not merge its three-Tiplu or “Unseen” descriptions into the default. In the default, seen/unseen refers to seeing maal; blind/seen play belongs to Flash/Faras.
- “Joker” is the owner’s `owner-joker-v1` Old Maid-style preset: exactly four players, 52 cards plus one joker, equal-rank pairs, clockwise draws from the next nonempty hand, and the final joker holder loses. Shuffle and switch controls alter hand order only.
- Call Break uses the `nepali-call-break-v1` preset: exactly four players, 13 cards each, clockwise play, permanent spade trump, calls from 1–8, and five-deal decimal scoring. Keep alternate Call Bridge rules in separate presets.
- Ludo keeps `nepali-ludo-v1` for the classic board and `gamepal-six-arm-v1` for the explicit 78-square house extension. Both use safe starts/stars, exact finish and no blockades. Do not import Parchis bonuses; read `docs/LUDO_RULESET.md`.
- Baghchal uses `nepali-baghchal-v1`: four tigers, twenty goats, five captures to win, optional single jumps, and goat movement only after twenty placements. Draws use third-position repetition during movement and a 400-turn cap; do not mix in variants that prohibit repetition or use four captures. See `docs/BAGHCHAL_RULESET.md`.
- User-provided visuals will define the final design. The current palette and components are placeholders.
- Design for local pass-and-play first. Online multiplayer requires a separate architecture and product decision.
- Keep screens accessible: scalable text, 44pt minimum targets, sufficient contrast, and no colour-only state.

## Git and authorship

- Repository: `https://github.com/nirwan1265/Gamepal.git`; default branch: `main`.
- Preserve Git author identity `Nirwan Tandukar <tandukar.nirwan@gmail.com>` unless the owner changes it.
- Never add Codex, Claude, or another AI as author/co-author. Commit and push only when authorized.
- Before committing, inspect `git diff`, run relevant checks, and do not overwrite unrelated user changes.

## Documentation protocol

For a substantial work session, add one newest-first entry to the log below using an ISO timestamp with timezone. State what changed, verification performed, unresolved decisions, and the next useful action. Do not log speculative plans as completed work. If the log grows past roughly 20 entries, move older entries to `docs/AGENT_HISTORY.md`.

Game-rule claims need a link in `docs/GAME_RULES.md`. Prefer established rules authorities and Nepali sources. Label house rules and uncertainty rather than blending variants into one “official” version.

## Continuing from another Codex/Claude account

- Open/pull this repository and read this file, then the relevant `docs/*RULESET*.md`. The durable handoff is the Git repository; do not assume access to the previous account’s chat.
- Snakes & Ladders solo runs from `app/play/snakes-and-ladders.tsx`. A timer schedules computer turns while the screen is focused. Every seat uses the same `takeTurn` in `src/games/snakes/engine.ts`. See `docs/SNAKES_AND_LADDERS_RULESET.md`.
- Carrom solo: `src/games/carrom/computer.ts` owns legal geometric candidates and bounded Planck shot evaluation; `aim.ts` owns initial contact normals; `computer.test.ts` covers all seats, cancellation, winning simulation and previews. `src/components/CarromAimGuide.tsx` renders the guide; `app/play/carrom.tsx` owns solo setup, cancellable search/animation and shared launch/settlement. Read `docs/CARROM_RULESET.md` and `docs/CARROM_PHYSICS.md`.
- Ludo solo: `src/games/ludo/engine.ts` owns board-dependent validated roll/move rules; `board.ts` owns matching classic/six-arm coordinates; `computer.ts` owns public-position strategies; `computer.test.ts` covers tactics and complete games; `src/components/LudoBoard.tsx` renders boards; `app/play/ludo.tsx` schedules cancellable bot turns. Read `docs/LUDO_RULESET.md` for the six-arm house extension and strategy limits.
- In Between solo: `src/games/inbetween/computer.ts` owns restricted observations/odds/wagers; `computer.test.ts` verifies privacy, penalties and full tables; `app/play/in-between.tsx` schedules wagers/results through the unchanged engine. Read `docs/IN_BETWEEN_RULESET.md`.
- Joker solo: `src/games/joker/table.ts` owns setup/preparation/draw/pair/loser transitions; `computer.ts` chooses positions using only a card count and executes shuffles; `computer.test.ts` verifies complete games and safe-seat handling; `app/play/joker.tsx` schedules private bot turns and human-safe spectating. Read `docs/JOKER_RULESET.md` for random-only behavior.
- Call Break solo: `src/games/callbreak/table.ts` owns bid/play/history/scoring transitions; `computer.ts` owns restricted observations and strategies; `computer.test.ts` verifies full five-deal matches; `app/play/call-break.tsx` owns scheduling and private/public presentation. See `docs/CALL_BREAK_RULESET.md`.
- Kitti solo: `src/games/kitti/computer.ts` owns private-hand split strategies; `computer.test.ts` verifies all difficulties and settlements; `app/play/kitti.tsx` schedules bots through the existing comparison/ledger flow. See `docs/KITTI_RULESET.md` for the 280-partition Hard search and remaining variants.
- Flash solo: `src/games/flash/table.ts` owns shared turn validation/settlement; `computer.ts` owns privacy-filtered strategies; `computer.test.ts` tests legal complete deals; `app/play/flash.tsx` owns solo/local setup and automatic turns. Read `docs/FLASH_RULESET.md` for difficulty details and remaining variants.
- Latest Marriage work: `src/games/marriage/engine.ts` owns shared validated turn actions and settlement; `computer.ts` owns restricted observations and bounded strategies; `computer.test.ts` covers bots and engine integration; `app/play/marriage.tsx` owns setup, private hands, automatic turns and results.
- Marriage practice is complete for the current prototype, not a full tournament rules implementation. Remaining: dublees, foul rules, selectable regional variants, stock-exhaustion policy, stronger bot search and physical-phone playtesting. Never silently invent these rules; see `docs/MARRIAGE_RULESET.md`.
- Verify with `npm run typecheck`, `npm test`, and `npx expo export --platform web`. Start locally with `npm start` (web: `npm run web`). No environment secrets or backend are required.
- Preserve pre-existing local changes: deleted `expo-env.d.ts` and modified `tsconfig.json` were present before the computer-opponent sessions and were intentionally excluded from commits. Inspect status before editing; these local changes do not transfer through Git.
- Older handoff entries are in `docs/AGENT_HISTORY.md`. Preserve the owner’s Git identity above and inspect diffs before committing.

## Handoff log

### 2026-11-28T12:52:23-05:00 — Codex

- Added Solo as the default setup for Snakes & Ladders. You roll first against one to three computers. Each computer rolls after 650 ms and uses the same die and move rules as the human player. Both modes support all four board sizes and either finish rule.
- Computer turns pause on exit confirmation or when leaving the screen and stop as soon as anyone wins. Local mode uses named seats with manual rolls.
- Verification: TypeScript, all 178 tests and web export passed. At phone width, the browser covered three automatic opponents, manual local turns, exit pause/resume and a full controlled race through computer victory and restart. The remaining check is pacing on a physical phone.

### 2026-11-28T12:42:17-05:00 — Codex

- Fixed Carrom markings and aim graphics that drifted off the playing surface at desktop widths. Markings and the short goti arrow use board percentages, while web gestures read the responder's current rendered width. Native gestures read its layout width.
- Removed both fine aim controls. Tap or drag to aim and pull back to shoot. The optional Button controls panel still offers placement and power. The short direction arrow starts at the struck goti's edge, and protected aims get a red warning.
- Verification: TypeScript, all 178 tests and web export passed. Browser checks confirmed aligned baselines and arrows across a desktop-to-phone resize, target changes on tap, and pull-and-release with mouse and emulated touch. On-device feel still needs a physical phone check.

### 2026-11-28T11:38:32-05:00 — Codex

- Added Carrom solo at Easy/Medium/Hard, choice of White/Black and singles/doubles. Doubles gives the human a computer partner opposite; local play remains. Computers use the same placement/protected-shot validation, Planck simulation and queen/foul/victory settlement as humans.
- Easy adds aim/power error to plausible shots; Medium ranks pocket approaches; Hard evaluates at most twelve shots including alternate power and sampled cushions. It uses public positions only, yields between trials and remains a bounded heuristic requiring phone calibration.
- Added the owner's requested goti direction preview: aim stops at the first contact/cushion, with a ghost striker and small arrow along the contact normal. Glancing hits show their outgoing initial direction. This does not predict low-power reach, subsequent collisions, spin or complete bank paths.
- Added bot aim preview, control locking, retry, rematch/setup and navigation/exit cancellation. Navigating away mid-shot rolls back that uncommitted animation to the last settled board. No rules for blocked-baseline passes were invented; no legal sampled placement reports an error with retry/end controls.
- Verification: 178 tests pass; strict TypeScript and production web export pass. Tests cover all singles/doubles seats, legal shots, nonmutation, repeated physics settlement with 19-piece conservation, cancellation, a physics-resolved win and direct/glancing/occluded aim geometry. Mobile-width browser verified Hard's automatic break, return to the human, a human shot handing back to the computer, and visible direction preview/precision controls.
- Next: owner physical-phone playtest difficulty, doubles pacing, preview readability and CPU cost. No accounts/networking/stakes added. Current rules docs and the file map above support the next Codex account.

### 2026-11-28T11:20:58-05:00 — Codex

- Added Ludo solo against 1–5 computers with Easy/Medium/Hard and preserved local multiplayer. Easy chooses random legal tokens; Medium favors progress/safety; Hard also weighs captures and one-roll threats. Dice are equally random, with no future-roll knowledge. Strategies are heuristics, not exhaustive search.
- Refreshed the classic board toward the owner's reference: green/yellow/red/blue yards, centre triangles, numbered tokens and safe stars. Added a circular six-arm 2–6-player board with Purple/Orange seats, 78 ring cells and 12 safe stars. Both use five private lane cells and exact finish; the longer board is explicitly `gamepal-six-arm-v1`, not an asserted traditional standard.
- Added separate automatic roll/move delays, navigation/exit cleanup, retry, rematch/setup flow and full textual token positions including safe status. Both human and bot moves go through the shared engine.
- Verification: 170 tests pass, TypeScript and production web export pass. Tests cover random choice, finishing/capture/escape tactics, six-arm geometry, all six colours' safe/capture behavior, private lanes, exact finish and full 2–6-seat matches across difficulties/layouts. Mobile-width browser verified six-player solo automatic rolls/moves and classic local layout/setup/exit.
- Next: owner playtest phone readability/pacing and preferred six-player conventions. Strength calibration and physical-device testing remain outstanding. Source/variant distinctions, current catalog and file map are updated for the next Codex account. No backend, accounts or stakes added.

### 2026-11-28T11:10:57-05:00 — Codex

- Added In Between solo against 1–16 computers with Easy/Medium/Hard, timed bet/pass and result advancement, visible posts/results/ledgers, retry and equal pot settlement on exit. Preserved local play, five rounds, boot-only economics and both post penalties.
- Easy bets casually; Medium favors wide gaps; Hard estimates expected value including double-post penalties and passes when nonpositive. The API exposes only current posts and public setup/pot. It does not inspect stock, other posts, or remember prior exposed cards. Tests include the exact zero-edge double-post case to avoid floating-point wagers.
- Simplified Joker to one random opponent mode as requested. Removed difficulty controls/types/branches and updated current docs; retained 60 seeded full-game tests and local shuffle/switch controls.
- Verification: 160 tests pass, TypeScript and web export pass. New tests cover legal wagers, privacy, both penalties, 2/17-seat five-round completion and zero-sum closing. Mobile-width browser checked In Between setup, forced human pass and automatic bot turn. Physical-phone pacing remains outstanding.
- Next: owner playtest odds/pacing and random Joker. More advanced public-card counting is optional future work; no accounts, networking or real money added. See the updated file map for the next Codex account.

### 2026-11-28T11:07:19-05:00 — Codex

- Added Joker solo against three computers, Easy/Medium/Hard style selection, private automatic draws, public counts/pair totals, retry/exit, rematches and return to setup. Safe humans can spectate remaining bots; local four-player shuffle/switch controls remain available.
- Extracted shared pure draw transitions and corrected skipping a starting player already safe after initial pair removal. Computer choices take only target count. Difficulty styles change edge/random selection and shuffling, not mathematical strength: all target hands are shuffled and Joker remains luck-based. This caveat is explicit in setup and rules docs.
- Verification: 152 tests pass, TypeScript and production web export pass. New tests finish 60 seeded games across levels with 53-card accounting, 26 discarded pairs and one final Joker, and cover initial safe seats, invalid draws and human-safe continuation. Mobile-width browser checked Hard setup, private human hand/random draw and automatic hidden bot turns.
- Next: owner test phone pacing and spectating. Keep difficulty claims honest; do not give bots hidden-card knowledge. No new stakes, scoring, online play or account persistence added. File map above supports the next Codex account.

### 2026-11-28T11:03:38-05:00 — Codex

- Added solo Call Break against three Easy/Medium/Hard computers while retaining local four-player mode, calls 1–8, forced legal play, five-deal decimal scoring and dealer rotation.
- Extracted shared pure table transitions and public trick history. Computers see only their own cards and public information. Easy plays random legal cards; Medium values honors/cheap wins; Hard tracks played cards, demonstrated void suits and call progress. Difficulty is heuristic, not perfect search.
- Added private automatic bid/play screens with retry/end controls and navigation cleanup. Current and last completed tricks remain visible for practice; no hidden hands are rendered.
- Verification: 145 tests pass, TypeScript and production web export pass. New tests complete five-deal matches at every level, conserving 52 cards and 13 tricks per deal, and verify scoring, privacy, illegal-action rejection and Hard tactics. Mobile-width browser checked Hard setup, automatic private calls, human call, legal-card restrictions and automatic trick play.
- Next: owner playtest phone pacing and bid accuracy. More advanced search/calibration, online play and alternate rule presets remain outstanding. The file map and rules document support continuation from another Codex account.

### 2026-11-28T11:00:13-05:00 — Codex

- Added Kitti solo for one human and 1–4 computers with Easy/Medium/Hard, automatic private arrangement and retry. Preserved local multiplayer, human packing, both run presets, dealer rotation, carried pots, score tables and equal closing division.
- Easy randomly splits then orders; Medium greedily builds strongest triples; Hard evaluates all 280 unique partitions against 48 simulated opposing deals for consecutive wins. Only own cards and public opponent count enter the API. Bots always arrange rather than pack; Hard uses approximate greedy opponents, not actual hidden hands.
- Verification: 138 tests pass, TypeScript and web export pass. New tests cover partition completeness, unique-card conservation, ordering under both sequence presets, determinism, privacy and repeated five-seat settlements. Mobile-width browser verified Hard setup, human packing, hidden automatic bot arrangements and a completed pot/score result.
- Next: owner playtest solo pacing and Hard strength on a physical phone. Native performance and more sophisticated opponent models remain outstanding. Updated the file map and rules document for the next Codex account.

### 2026-11-28T10:56:28-05:00 — Codex

- Completed Flash solo against 1–16 computers with Easy/Medium/Hard, preserving boot-only setup, local multiplayer, sequence choice, dealer rotation, result cards and carried ledgers. Bots look, bet, pack and request legal shows automatically.
- Extracted shared pure table transitions. Blind observations omit even the acting hand; all observations omit opponent cards. Medium evaluates hand strength; Hard estimates equity over 180 unknown opposing deals. A documented patience strategy eventually shows/packs rather than endlessly raising; it does not impose a human turn/pot cap.
- Verification: 128 tests pass, TypeScript and production web export pass. New tests cover privacy, blind/seen bet validation, prohibited shows, payer-loses ties, carried/zero-sum ledgers and complete 2/5/17-seat deals at every level. Mobile-width browser check verified Hard setup, a human blind bet, hidden automatic computer turns and return to human control.
- Next: owner test phone pacing and difficulty. Hard assumes random opposing hands, not betting ranges; side shows, regional variants, persistence and networking remain out of scope. See the file map above for the next account.

### 2026-11-28T10:52:13-05:00 — Codex

- Completed solo Marriage for one human and 1–4 computers with Easy/Medium/Hard, automatic private turns, retry/end controls and retained local pass-and-play. Mode/difficulty persist across rematches; play-money settlement and balances use the same engine for humans and computers.
- Extracted validated opening/final groups, native-injected maal selection, draw/discard timing, initial tunnella bonuses and winning settlement into a pure engine. Bots cannot see opponent hands, stock identities or maal before qualification. They use three-card groups; Hard searches overlapping alternatives with a 3,000-node cap. See the rules document for exact strengths and limitations.
- Verification: 115 tests pass, TypeScript and production web export pass. Tests cover complete opening-to-settlement bot wins at every level, privacy, legal five-seat turns/card conservation, joker groups, tunnella tracking, discard timing and Hard improving on greedy grouping. Browser at 390×844 verified solo setup/difficulty, human draw/discard, hidden automatic computer turn and return to human control. Physical-phone testing remains outstanding.
- Corrected stale documentation about declaration timing and already-implemented tunnella bonuses. Added explicit account-to-account handoff instructions and archived older log entries.
- Next: owner practice on phone, tune difficulty/turn pacing, and agree an exhausted-stock policy before adding recycling or redeals. No new traditional rules, accounts or networking introduced.

### 2026-11-28T08:51:00-05:00 — Codex

- Added default solo setup to Dhumbal and Jutpatti: one human, 1–5 computers, shared Easy/Medium/Hard difficulty. Retained local named pass-and-play, rotating deals and existing scoring.
- Added pure bot observations excluding opponents’ identities/cards and stock order. Easy uses random choices, Medium optimizes points/pairs, Hard estimates one-turn outcomes over unknown cards and makes more cautious Dhumbal calls. All recognize legal Jut declarations; these are heuristics, not perfect players.
- Computer turns run automatically with hidden hands and a thinking state. Navigation blur and exit confirmation cancel pending turns; errors offer retry. Results reveal hands as before.
- Verification: 104 tests pass, TypeScript and production web export pass. New tests cover legal six-seat turns at all levels, hidden-state independence, wild-pair declarations, group discards, call caution and empty draw sources. Native-device and interactive UI playtesting remain outstanding.
- Next: owner playtest solo difficulty and turn pacing on a phone; no rules changed or online play added.

### 2026-11-28T08:30:00-05:00 — Codex

- Corrected shared-screen copy leaking Dhumbal instructions into Jutpatti. Turn guidance and invalid-discard errors are now game-specific, with a regression test. Jutpatti still declares three pairs rather than using hand-point calls.
- Follow-up 2026-11-28T08:39:00-05:00: owner confirmed one chosen rank is wild, not one printed Joker. Existing pairing/deck logic already matches. Clarified the indicator label: every card of the joker rank pairs with any card. The one-below-indicator convention remains the preset.
- Verification: TypeScript and all 93 tests pass, including the wording regression; TypeScript rechecked after the label clarification. Next: owner playtest Jutpatti pairs and declaration.

### 2026-11-28T08:25:00-05:00 — Codex

- Added playable local Dhumbal/Jhyap and Joot Paati/Jutpatti for 2–6 players, with private handoffs, shared card rendering, stock recycling, declaration checks, results and rotating deals.
- Dhumbal uses five-point calls, same-rank group discards, caught-call penalty and three-round zero-sum scoring. Jutpatti uses three pairs with the rank below an out-of-play indicator wild, and running round wins. See `docs/DRAW_PAIR_RULESETS.md` for sources and explicit preset boundaries.
- TypeScript passes; engine tests cover deck conservation, turn validation, calls, pairs and recycling. Native-device and full browser playtesting remain outstanding. No bots or money added. Next: owner playtest both variants, especially Dhumbal discard ordering and Jutpatti wilds.

### 2026-11-28T08:17:00-05:00 — Codex

- Added Baghchal solo setup with human Tigers/Goats choice and Easy/Medium/Hard; retained named two-player local mode. Both use the existing preset. Added automatic computer turns, visible thinking/board locking, computer-labelled last moves, same-side/swap rematches, and safe exit/retry handling.
- Added pure incremental alpha-beta search: Easy 50% random or one-ply, Medium two-ply/1,600-node cap, Hard up to four-ply/8,000-node cap. Hard retains the last complete depth; it is not a perfect player. Evaluation uses captures, threats, mobility, trapping and central access; terminal results dominate. Injectable randomness supports deterministic verification.
- Search yields every 64 evaluated children. Focus cleanup and abort signals cancel pending/in-progress moves on leave, restart or navigation; snapshot identity prevents stale commits. Fixed board scaling using percentages and scroll-to-top when starting/returning to setup.
- Verification: 87 tests pass, including legal choices for each difficulty/side/phase, deterministic non-mutation, wins for both sides, avoiding an immediate fifth capture, cancellation and a complete solo-style game. TypeScript and production web export pass. At 390×844, browser verified computer goats start for human Tigers, Hard tiger capture/return of control, exit pause, difficulty controls and retained local mode.
- Next: owner learn with Easy then compare Medium/Hard on a physical phone. Tune strength/performance from feedback; native-device profiling and large-font testing remain outstanding. No rules, accounts, networking or stakes changed.

### 2026-11-28T08:11:00-05:00 — Codex

- Added Baghchal as the tenth playable catalog game: local two-player setup, 25-point board with the correct diagonal graph, goat placement/movement phases, tiger steps and single captures, both sides' win conditions, and draws.
- Built a pure deterministic engine with typed preset and shared board geometry. Captured goats do not return to reserve; the twentieth placement passes to tigers. Added legal-action validation, terminal-state locking, repetition reset on capture, and rematches with swapped roles.
- Added beginner instructions, role tips, coordinates, 44-point targets, T/G labels, step/capture highlights, reserve/capture/trap counters, last-action messages and confirmed exit. Updated README and sourced rules inventory; documented source disagreements rather than mixing them.
- Verification: 80 project tests pass (11 new Baghchal tests), including graph/capture legality, phase change, wins, draws, immutability and 30 seeded games through completion. Strict TypeScript and production web export pass. At 390×844, browser verified catalog → rules → setup, placement, capture hints, five-capture win and role-swapping rematch.
- Next: owner learn/play both roles; decide whether to add a solo opponent as a separate milestone. Native-device touch and large-font testing remain outstanding. No bot, accounts, networking or stakes added.

### 2026-11-27T23:51:00-05:00 — Codex

- Added a compact semicircle and accessible 0.25° arrow buttons beside the striker, moving with the active seat/position and hiding during drags/shots. Retained the optional precision panel.
- Replaced placeholder board lines with paired baselines, eight red end circles, four diagonal arrow/curl markings and a central star inspired by the owner's reference.
- Added typed `owner-carrom-v2` protected-baseline/near-arrow rule, corroborated by IPSF event rules. Pieces touching/behind the current player's baseline or either near arrow cannot be the first direct target. The app blocks that aim before firing; cushion/other-piece-first shots remain legal. Drawing and protection share geometry; docs distinguish this house rule from tournament placement/body rules.
- Verification: 69 tests pass, including all seats, line-edge contact, pocketed/occluding pieces and a real far-cushion rebound into a protected piece. TypeScript and web export pass. Browser verified 270° → 270.25°, striker-following controls, pull/release and next-seat settlement.
- Next: owner test phone touch/visibility, especially four-player side seats. Physical-device testing remains outstanding; the protected rule uses the two near arrow shafts, not decorative curls or opposite arrows. Pre-shot rejection rather than a foul payment is an explicit app adaptation.

### 2026-11-27T23:40:00-05:00 — Codex

- Moved primary Carrom controls onto the board: slide the striker along the baseline, tap/drag to aim, then pull backward from the striker and release to shoot. Added nearby power ring/percentage; aim locks during a pull and returning to origin cancels.
- Kept the old power bar, position buttons and fine-aim arc under a collapsed precision/button panel. Baseline-parallel drags place the striker; cross-baseline drags pull, so very shallow-angle pulls may need the fallback controls.
- Verification: 64 tests and strict TypeScript pass. Browser verified placement, diagonal aim, direct pull/release, rack breakup and next-player settlement. Native device touch testing remains outstanding.
- Next: owner playtest direct controls on phone, especially shallow aiming angles and edge-of-board pulls; tune the gesture distinction if needed. Physics/rules unchanged.

### 2026-11-27T23:36:00-05:00 — Codex

- Repaired Carrom power input with a dedicated stable PanResponder using downward pull distance, explicit gesture ownership, web touch-action suppression, and cancellation on termination. Enlarged the drag area; button fallback retained.
- Replaced the custom collision loop with MIT-licensed Planck 1.5.1 / Box2D. Added static cushions, circular weighted bodies, bullet mode, tuned bounce threshold, sliding drag and existing pocket capture integration. Physics is elapsed-time-driven at 1/240 s rather than four steps per display frame; removed forced timeout settlement.
- Corrected aim conversion to exclude the wooden border. Added physics assumptions/calibration notes and third-party notice. Spin remains omitted; physical accuracy is not yet calibrated.
- Verification: 61 tests pass, including head-on/glancing transfer, energy loss, striker follow-through, fast impacts, friction and 30/60/120-Hz equivalence. TypeScript passes. Browser verified 96% drag-release shot, rack breakup, rest and turn transfer. Native phone gesture testing remains outstanding.
- Next: owner retest dragging on the device where it failed; tune slide distance, cushion bounce and pocket capture using repeatable shots.

### 2026-11-27T23:19:00-05:00 — Codex

- Added local single-board Carrom for two singles or four alternating-team players with opposite partners. Includes nine pieces per side, queen eligibility/cover/return, striker fouls and carried dues, turn retention, board wins/losses and points.
- Built pure fixed-step disc physics with cushion rebounds, heavier striker, friction, pockets and free-space respots. Added a basic wooden board inspired by the owner image.
- Added baseline placement, tap/drag aim guide, semicircle fine-aim indicator with 0.25° arrows, and downward pull/release power. Power buttons and Shoot offer an alternative. Gestures cancel safely; moving-piece controls lock.
- Documented `gamepal-carrom-v1`, explicitly single-board and simplified foul/break/rack conventions rather than full tournament laws. No spin, bots or persistence.
- Verification: 56 tests and TypeScript pass. Browser check verified fine aim, button shooting, turn transfer, and a 91% pull/release shot pocketing Black and retaining its turn. Native device performance/touch testing remains outstanding.
- Next: owner playtest aiming/power feel; then tune physics and decide on full match/tournament variants.

### 2026-11-27T23:12:00-05:00 — Codex

- Added local Snakes & Ladders for 2–4 named players with owner-requested 100/250/500/1000 finishes and random boards. Setup previews and randomizes layouts; connections stay fixed during play.
- Added a yellow winding checkerboard inspired by the supplied reference, drawn ladder rails/rungs and snake paths, destination labels, player markers, a connection list, and scrolling/jump navigation for long boards.
- Implemented pure generation and turn settlement: start before 1, one roll per turn, automatic climbs/slides, shared squares, selectable exact or reach/pass finish, winner detection and restart. Documented `gamepal-random-v1` and source/variant decisions.
- Verification: all 48 tests, TypeScript, and Expo web export pass. Tests cover 80 generated boards, endpoint uniqueness, captures-free shared squares, finish modes, invalid rolls, and simulated completion at each board size. Native visual/performance playtesting remains outstanding, particularly the 1,000-square board.
- Next: owner playtest scrolling and board artwork; tune random-connection density and spans from feedback.
