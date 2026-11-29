# Gamepal agent guide

This file is the durable handoff between Codex, Claude, and future contributors. Read it before changing the repository. Keep it concise, factual, and current.

## Product

Gamepal is a cross-platform mobile collection of Nepali card and board games for iOS and Android. The catalog includes Marriage, Flash/Faras, Kitti, Call Break, Joker, In Between, Ludo, Carrom, Snakes & Ladders, Baghchal, Dhumbal/Jhyap and Joot Paati/Jutpatti.

Current milestone: all twelve catalog games have local playable prototypes. Ludo supports Easy/Medium/Hard solo opponents and local play on classic 2–4 or six-arm 2–6 boards with animated dice, movement, and captures. In Between supports solo against 1–16 Easy/Medium/Hard computers. Snakes & Ladders has random Easy, Medium, and Hard boards at four lengths, moving snake heads on Hard, animated dice and token movement, and solo against one to three computers that roll automatically. Joker supports solo against three random computers. Call Break supports solo against three Easy/Medium/Hard computers. Kitti supports solo against 1–4 Easy/Medium/Hard computers. Flash supports solo against 1–16 Easy/Medium/Hard computers and animates the shuffle, deal, wagers, and paid showdown. Marriage supports solo against 1–4 Easy/Medium/Hard computers and animates the shuffle, deal, draws, discards, and groups. Dhumbal and Jutpatti support solo against 1–5 Easy/Medium/Hard computers and local pass-and-play. Baghchal supports solo as Tigers or Goats against Easy/Medium/Hard, plus two-player local play, a beginner guide, legal-move highlights, and animated placements, steps, and captures. Carrom supports Easy/Medium/Hard solo singles/doubles as either colour, a computer partner in doubles and initial goti-direction previews. It uses a single-board preset with simplified foul/break handling; see its rules document. Board-game visuals and touch/physics feel still need owner playtesting. No game has persistent accounts or online play. Do not add networking, deposits, withdrawals, real-money payments, or a final visual system until the owner approves those decisions. Play-money ledgers have no real-world value.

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
- The current visual direction uses illustrated catalog tiles, board-specific surfaces and shared turn and results panels. The owner can revise this visual direction after phone playtesting.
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

- The home screen groups twelve games and links straight to setup. The mode parameter initializes Solo or Local through `src/hooks/useInitialSolo.ts`. `src/components/GamePanels.tsx` provides shared turn and results UI. See `docs/VISUAL_ASSETS.md` for asset locations and generation prompts.
- `src/components/GameFeedback.tsx` loads local WAV cues, uses Expo Audio and Haptics, and stores two independent device preferences with AsyncStorage. Both default off. Settings is available from the catalog and game headers.
- Open/pull this repository and read this file, then the relevant `docs/*RULESET*.md`. The durable handoff is the Git repository; do not assume access to the previous account’s chat.
- Snakes & Ladders uses `gamepal-random-v2`. `src/games/snakes/engine.ts` owns board generation and resolves each turn into bites, a landing, and an optional jump. `src/games/snakes/paths.ts` shares the board geometry with playback. `src/components/snakes/useTurnPlayback.ts` controls the animation sequence and `app/play/snakes-and-ladders.tsx` schedules computer turns. See `docs/SNAKES_AND_LADDERS_RULESET.md`.
- Baghchal uses `src/games/baghchal/engine.ts` for legal moves and outcomes and `computer.ts` for solo choices. `app/play/baghchal.tsx` animates each accepted move using `lastMove.capturedAt` and hands off after it settles. See `docs/BAGHCHAL_RULESET.md`.
- Carrom solo: `src/games/carrom/computer.ts` owns legal geometric candidates and bounded Planck shot evaluation; `aim.ts` owns initial contact normals; `computer.test.ts` covers all seats, cancellation, winning simulation and previews. `src/components/CarromAimGuide.tsx` renders the guide; `app/play/carrom.tsx` owns solo setup, cancellable search/animation and shared launch/settlement. Read `docs/CARROM_RULESET.md` and `docs/CARROM_PHYSICS.md`.
- Ludo uses `src/games/ludo/engine.ts` for rules and move traces, `board.ts` for both layouts, and `computer.ts` for solo strategies. `src/components/LudoBoard.tsx` draws the board and moving tokens. `src/components/ludo/useLudoPlayback.ts` sequences actions, and `app/play/ludo.tsx` schedules computer turns after settlement. Both Ludo and Snakes & Ladders use `src/components/AnimatedDie.tsx`. Read `docs/LUDO_RULESET.md` for the six-arm house extension and strategy limits.
- In Between solo: `src/games/inbetween/computer.ts` owns restricted observations/odds/wagers; `computer.test.ts` verifies privacy, penalties and full tables; `app/play/in-between.tsx` schedules wagers/results through the unchanged engine. Read `docs/IN_BETWEEN_RULESET.md`.
- Joker solo: `src/games/joker/table.ts` owns setup/preparation/draw/pair/loser transitions; `computer.ts` chooses positions using only a card count and executes shuffles; `computer.test.ts` verifies complete games and safe-seat handling; `app/play/joker.tsx` schedules private bot turns and human-safe spectating. Read `docs/JOKER_RULESET.md` for random-only behavior.
- Call Break solo: `src/games/callbreak/table.ts` owns bid/play/history/scoring transitions; `computer.ts` owns restricted observations and strategies; `computer.test.ts` verifies full five-deal matches; `app/play/call-break.tsx` owns scheduling and private/public presentation. See `docs/CALL_BREAK_RULESET.md`.
- Kitti solo: `src/games/kitti/computer.ts` owns private-hand split strategies; `computer.test.ts` verifies all difficulties and settlements; `app/play/kitti.tsx` schedules bots through the existing comparison/ledger flow. See `docs/KITTI_RULESET.md` for the 280-partition Hard search and remaining variants.
- `src/components/CardTable.tsx` renders the public wood-rimmed tabletop and avatar seats for all eight card games. `TableScenery.tsx` loads the device's background preference. Add artwork in `assets/backgrounds/` and icons in `assets/icons/`. The seat avatar is the future opt-in video display slot. Current play is local.
- `src/games/cardOrder.ts` and `src/hooks/useHandOrder.ts` provide suit order and private, per-seat hand arrangement. Joker's explicit Shuffle and Switch also change its draw order as before. In Between deals table posts in their play order.
- Marriage stores the latest throw and normalized landing spots in the screen. `DiscardFelt.tsx` stacks nearby cards and only offers the current top card for drawing. `DiscardGesture.tsx` handles drag release and the action dock offers button-based throws. Public Seen badges carry no score information. The viewer's private live maal total uses the same calculation as settlement.
- Flash uses `src/games/flash/table.ts` for rules and settlement and `computer.ts` for privacy-filtered strategy. `app/play/flash.tsx` waits for wager and reveal playback before settling accepted actions. `src/components/flash/FlashMotion.tsx` renders chips and card flips. Flash and Marriage share `src/components/CardDealMotion.tsx`. See `docs/FLASH_RULESET.md`.
- Marriage uses `src/games/marriage/engine.ts` for validated actions and settlement and `computer.ts` for restricted bot observations and strategy. `presentation.ts` projects private or public card flights. `src/components/CardDealMotion.tsx` renders the shared deal and `src/components/marriage/CardTransfer.tsx` renders transfers. `app/play/marriage.tsx` coordinates playback, private hands, bot turns, and settlement.
- Marriage practice is complete for the current prototype, not a full tournament rules implementation. Remaining: dublees, foul rules, selectable regional variants, stock-exhaustion policy, stronger bot search and physical-phone playtesting. Never silently invent these rules; see `docs/MARRIAGE_RULESET.md`.
- Verify with `npm run typecheck`, `npm test`, and `npx expo export --platform web`. Start locally with `npm start` (web: `npm run web`). No environment secrets or backend are required.
- Preserve pre-existing local changes: deleted `expo-env.d.ts` and modified `tsconfig.json` were present before the computer-opponent sessions and were intentionally excluded from commits. Inspect status before editing; these local changes do not transfer through Git.
- Older handoff entries are in `docs/AGENT_HISTORY.md`. Preserve the owner’s Git identity above and inspect diffs before committing.

## Handoff log

### 2026-11-29T08:41:14-05:00 — Codex

- Applied the scenic tabletop to all eight card games. Added a wood rim, round seat icons and selectable Mountains or Ocean in Settings. Placeholders are ready for a later owner-approved video project.
- Default hands sort hearts, clubs, diamonds and spades. Players can swap cards or reset to suit order. Custom order stays with the seat through the deal, and In Between retains its two table posts.
- Added Marriage's public Seen eye, private live maal counter and right-side action dock. Tap Discard to choose left, center or right, or drag a loose card to the felt after drawing. Throws animate to their stored positions and overlap when they land close together. The newest discard remains the legal draw target.
- Verification covered 191 tests, strict TypeScript, and exports for web, iOS and Android. Phone-width browser checks covered all eight tabletops, saved background, default suit order and manual swaps, tap and drag landings with overlap, opening groups, and the private maal total during handoff. Next, check touch drags and small-screen reach on physical phones.

### 2026-11-28T23:11:35-05:00 — Codex

- Gave Flash and Marriage a shared felt tabletop with opponent seats, visible card backs, a highlighted turn, and the current player's hand below the table. Solo keeps the player's hand visible through computer turns. Local handoffs hide the next player's cards until they opt to reveal.
- Anchored Marriage tosses to the player's card or the computer's seat and ended each throw on the public face-up pile. The most recent card and its discarder stay labeled when the pile is picked up. Stock draws and computer groups preserve their private card faces.
- Kept Flash betting and paid-show playback on the tabletop, with a scrollable opponent row for larger tables.
- Verification covered all 186 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Phone-width browser checks covered human and computer Marriage tosses, local privacy, picking up a discard, Flash hand persistence on a computer turn, paid show, and reaching seat 17 at 320 pixels. Next, check table spacing and toss pacing on physical phones.

### 2026-11-28T22:54:07-05:00 — Codex

- Illustrated the twelve-game bilingual catalog with Card and Board filters, player counts, direct Solo and Local setup links, and the existing rules links.
- Added turn guidance and result summaries across the catalog. Flash puts the pot, stake and bet controls together. Marriage keeps the hand beside its group tray. Result summaries show the deciding hand or move and score where applicable, with expandable ledgers or standings.
- Added painted wood for Baghchal, polished maple for Carrom, printed yard pads and track outlines for both Ludo boards, and separate snake and ladder endpoint markers. Hard snake heads remain visually connected while moving.
- Added optional card, chip, dice and board-piece sounds and haptics. The two settings save independently on the device and start off. Accepted Carrom shots continue to settle if Settings opens during the shot.
- Verification covered 186 engine tests, strict TypeScript, Expo dependency checks, and exports for web, iOS and Android. Phone-width browser checks covered the catalog filters and setup links, independent persisted feedback and cue dispatch, Flash and Kitti results and ledgers, Marriage opening groups, draw and discard, Baghchal placement, Ludo's two boards, Hard Snakes & Ladders, and Carrom shot settlement through Settings. Next, verify sound and vibration on physical iOS and Android devices.

### 2026-11-28T21:43:37-05:00 — Codex

- Animated Flash's shuffle and three-card face-down deal across 2–17 seats. Large tables wrap into rows. Marriage uses the same animation component with its 21-card packets and private handoff.
- Human and computer bets move chips into the pot before the total and turn update. A paid show animates its fee, then flips the six cards in the two live hands before displaying the result. Wagers and settlement come from the existing engine. Leaving an animation stops playback and settles an accepted action if the screen stays mounted.
- Verification: all 186 tests, TypeScript, and Expo web export passed. Browser checks at phone widths covered a blind two-seat deal, a wager and paid show, a packed seat excluded from the reveal, a computer wager and show, 17 filled seats at 320px, dealer rotation, navigation during shuffle, and Marriage's shared deal. Physical phone pacing remains open.

### 2026-11-28T21:30:03-05:00 — Codex

- Animated Marriage's shuffle and deal with face-down packets of three and visible counts up to 21 for each seat. Human draws and discards travel between piles and hand, while opening and final groups fan into their trays. A declared win animates the last discard before scoring.
- Computer stock draws, groups, and outgoing discards travel as backs. The public top discard can travel face up. The engine resolves each action once and turn handoffs wait until playback finishes. Leaving the screen stops playback and settles an accepted action if the route stays mounted.
- Verification: all 186 tests, TypeScript, and Expo web export passed. Phone-width browser checks covered two- and five-seat deals, both draw piles, opening and final groups, private handoff, face-down computer actions, and navigation during a deal or draw. Native device pacing remains open.

### 2026-11-28T17:30:10-05:00 — Codex

- Animated goat placement with a short drop, ordinary tiger and goat steps along their board lines, and tiger captures with a jump arc. The captured goat fades as the tiger passes, and the count updates at settlement.
- Human and computer turns use the same playback. Board actions wait until the motion finishes. Navigation stops playback and computer work. A route kept mounted settles the accepted move once.
- Verification: all 183 tests passed, along with TypeScript and Expo web export. Phone-width browser checks covered placement, tiger steps, the capture arc and fade, goat movement after the twentieth placement, computer handoff, and leaving during a move. Native phone pacing remains open.

### 2026-11-28T15:00:08-05:00 — Codex

- Added tumbling dice, movement through each intermediate square, and capture returns in Ludo. Human and computer actions share playback on classic and six-arm boards. The board measures its rendered width so tokens and track stay aligned across viewport sizes.
- Each action uses the engine’s move trace. Controls wait until the movement and any captured pieces have arrived at base before offering the next roll. Navigating away stops playback, settling the accepted action if the screen is kept mounted.
- Verification included all 183 tests, TypeScript, and the Expo web export. Phone-width browser checks covered the die, intermediate steps, capture returns and bonus rolls on both boards, plus a computer turn, board resizing, navigation during a roll, and the shared die in Snakes & Ladders. Next check is pacing on a physical phone.

### 2026-11-28T13:10:01-05:00 — Codex

- Animated human and computer turns in Snakes & Ladders. The die tumbles to its sampled face, the token moves one square at a time, and it follows the drawn ladder or snake when triggered. The camera follows along both board axes and the tokens start on a visible strip.
- Hard heads and any pre-roll bites animate before the die. While a turn is playing, the screen locks additional rolls and the next computer waits for settlement. Leaving ends playback and settles the accepted result if the screen is kept mounted.
- Verification: 182 tests, TypeScript, and Expo web export passed. Phone-width browser checks covered a die tumbling, intermediate squares, ladder and snake movement, Hard bite order, automatic solo play on a 1,000-square board, and navigation during a turn. Physical-device animation pacing remains open.

### 2026-11-28T13:00:40-05:00 — Codex

- Added random Easy, Medium, and Hard boards for each of 100, 250, 500, and 1,000 squares. Easy favors ladders, Medium has an exact split, and Hard favors snakes. Tapping a level generates its preview, including when the level is already selected.
- Hard patrols step once per roll, alternating from home to the previous square, back to home, to the next square, then home again. Any token on the current or incoming head gets bitten before dice movement. The active player rolls from the tail if bitten. Landing on the relocated head also bites. Patrol spacing leaves safe squares between snakes.
- Verification: 181 tests, TypeScript, and web export passed. Phone-width browser checks covered all 12 board setups, rerolling a level, one-square animation, a computer turn, and a local bite before the active player rolled from the tail. Physical-device animation and game pacing remain open.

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
