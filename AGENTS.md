# Gamepal agent guide

This file is the durable handoff between Codex, Claude, and future contributors. Read it before changing the repository. Keep it concise, factual, and current.

## Product

Gamepal is a cross-platform mobile collection of Nepali card and board games for iOS and Android. The catalog includes Marriage, Flash/Faras, Kitti, Call Break, Joker, In Between, Ludo, Carrom, Snakes & Ladders, Baghchal, Dhumbal/Jhyap and Joot Paati/Jutpatti.

Current milestone: all twelve catalog games have local playable prototypes. Joker supports solo against three computers with Easy/Medium/Hard draw/shuffle styles (luck-based, no strength guarantee). Call Break supports solo against three Easy/Medium/Hard computers. Kitti supports solo against 1–4 Easy/Medium/Hard computers. Flash supports solo against 1–16 Easy/Medium/Hard computers. Marriage supports solo against 1–4 Easy/Medium/Hard computers. Dhumbal and Jutpatti support solo against 1–5 Easy/Medium/Hard computers and local pass-and-play. Baghchal supports solo as Tigers or Goats against Easy/Medium/Hard, plus two-player local play, a beginner guide and legal-move highlights. Carrom uses a single-board preset with simplified foul/break handling; see its rules document. Board-game visuals and touch/physics feel still need owner playtesting. No game has persistent accounts or online play. Do not add networking, deposits, withdrawals, real-money payments, or a final visual system until the owner approves those decisions. Play-money ledgers have no real-world value.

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
- Joker solo: `src/games/joker/table.ts` owns setup/preparation/draw/pair/loser transitions; `computer.ts` chooses positions using only a card count and executes shuffles; `computer.test.ts` verifies complete games and safe-seat handling; `app/play/joker.tsx` schedules private bot turns and human-safe spectating. Read `docs/JOKER_RULESET.md` for the honest difficulty-style limitation.
- Call Break solo: `src/games/callbreak/table.ts` owns bid/play/history/scoring transitions; `computer.ts` owns restricted observations and strategies; `computer.test.ts` verifies full five-deal matches; `app/play/call-break.tsx` owns scheduling and private/public presentation. See `docs/CALL_BREAK_RULESET.md`.
- Kitti solo: `src/games/kitti/computer.ts` owns private-hand split strategies; `computer.test.ts` verifies all difficulties and settlements; `app/play/kitti.tsx` schedules bots through the existing comparison/ledger flow. See `docs/KITTI_RULESET.md` for the 280-partition Hard search and remaining variants.
- Flash solo: `src/games/flash/table.ts` owns shared turn validation/settlement; `computer.ts` owns privacy-filtered strategies; `computer.test.ts` tests legal complete deals; `app/play/flash.tsx` owns solo/local setup and automatic turns. Read `docs/FLASH_RULESET.md` for difficulty details and remaining variants.
- Latest Marriage work: `src/games/marriage/engine.ts` owns shared validated turn actions and settlement; `computer.ts` owns restricted observations and bounded strategies; `computer.test.ts` covers bots and engine integration; `app/play/marriage.tsx` owns setup, private hands, automatic turns and results.
- Marriage practice is complete for the current prototype, not a full tournament rules implementation. Remaining: dublees, foul rules, selectable regional variants, stock-exhaustion policy, stronger bot search and physical-phone playtesting. Never silently invent these rules; see `docs/MARRIAGE_RULESET.md`.
- Verify with `npm run typecheck`, `npm test`, and `npx expo export --platform web`. Start locally with `npm start` (web: `npm run web`). No environment secrets or backend are required.
- Preserve pre-existing local changes: deleted `expo-env.d.ts` and modified `tsconfig.json` were present before the computer-opponent sessions and were intentionally excluded from commits. Inspect status before editing; these local changes do not transfer through Git.
- Older handoff entries are in `docs/AGENT_HISTORY.md`. Preserve the owner’s Git identity above and inspect diffs before committing.

## Handoff log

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

### 2026-11-27T23:07:00-05:00 — Codex

- Added playable local Ludo for 2–4 named players, random starting seat, opposite corners for two players, and a basic cross board with labelled tokens and large accessible move buttons.
- Implemented `nepali-ludo-v1`: six to enter, eight safe squares, captures, private home lanes, exact finish, bonus rolls for six/capture/home, and third-six forfeiture without undoing earlier moves. No blockades. First all-four-home player wins.
- Kept deterministic state transitions separate from UI; added source comparisons in `docs/LUDO_RULESET.md` and catalog navigation. In Between and Ludo now join the five earlier playable games; no online play or persistent accounts.
- Verification: 44 tests and TypeScript pass, including full simulated three-player completion, captures/stacks, safety, entry, third six, exact finish, and board geometry. Native-device visual testing remains for owner playtest.
- Next: playtest touch layout and decide whether to expose blockade or alternate-entry presets. Basic visuals remain placeholders.

### 2026-11-27T23:02:00-05:00 — Codex

- Added local In Between with five rounds, rotating first seat, private post reveal, boot/pot wagers, passing, configurable single/double post loss, automatic pot refill, and equal closing settlement.
- Researched Nepali Games and documented `nepali-in-between-v1`. Explicit app adaptations: 2–17 seats (2–6 recommended) and a boot-only play-chip ledger without wallet caps. Aces high; equal/adjacent posts pass.
- Added catalog navigation and rules documentation. Verification: 37 tests and strict TypeScript pass, including 17-seat/five-round completion, pot conservation, post penalties, refill, and wager rejection.
- Next: owner playtest and confirm family preferences for ace-low or paired-post higher/lower variants. No native-device visual test performed this session.

### 2026-11-27 17:05 America/New_York — Codex

- Added Call Break as a playable local four-player game with random dealer/deal, private calls from 1–8, forced follow/beat/trump/overtrump validation, trick resolution, five rotating deals, and cumulative decimal scoring.
- Completed the owner’s four-player Joker preset: 53-card random deal, automatic equal-rank pair removal, private clockwise drawing from the next nonempty hand, chosen or randomized draws, safe-player skipping, and final-joker loser result.
- Added presentation controls to shuffle a hand or switch two card positions without changing ownership. Call Break also supports pre-call sorting and position switching.
- Documented the versioned `nepali-call-break-v1` and `owner-joker-v1` presets, their sources, and the catalog routes.
- Next: owner playtest both pass-and-play flows and confirm whether Call Break needs alternate calls/scoring or Joker needs a dealer-based starting player.
- Verification: 33 automated tests pass across all five playable engines, including Call Break legal-move/scoring cases and Joker deal/pair/turn cases; strict TypeScript, Expo dependency checks, and the production web export pass. Browser playtesting confirmed a 13-card private Call Break bid screen and a four-player Joker deal through a successful random draw and automatic pair discard.

### 2026-11-27 07:46 America/New_York — Codex

- Simplified Flash to a boot-only table with a running zero-sum ledger. Removed the starting-chip setting and insufficient-wallet elimination; the current stake still defines the exact legal bet range.
- Built local pass-and-play Kitti for 2–5 players: nine-card deal, private three-group arrangement, strongest-first validation, packing, and the shared Flash hand evaluator.
- Implemented three table-wide showings. A player wins with rounds 1–2 or 2–3; alternate 1–3 wins do not count. Tied best hands win no showing.
- Added Kitti carry pots: an undecided deal keeps the complete pot, and the next deal adds fresh boots. Quitting between deals divides any carried pot equally and shows the final zero-sum ledger.
- Added configurable A-K-Q versus A-2-3 top run, result screens with every split and showing winner, dealer rotation, and rules documentation.
- Next: owner playtest, then decide whether to add Salami extra payments, automatic four-of-a-kind, four-pair void deals, and special off-suit 2-3-5.
- Verification: 24 tests pass across Marriage, Flash, and Kitti, including five-player dealing, strongest-first validation, consecutive versus alternating wins, ties, carried-pot splitting, hand rankings, and bet ranges; TypeScript and Expo web export pass. The local UI check confirmed private handoff, nine visible cards, and staging a first three-card group.

### 2026-11-26 22:34 America/New_York — Codex

- Built the first local pass-and-play Flash / Teen Patti game for 2–17 seats using one 52-card deck and three cards per active player.
- Added a configurable boot and running zero-sum ledger (no starting-wallet setting), private handoffs, blind/seen state, exact legal wager ranges, custom/min/max betting, packing, pot tracking, and dealer rotation.
- Implemented standard betting economics: blind wagers are 1×–2× the current stake and seen wagers are 2×–4×. A seen player cannot demand a show from a blind final opponent.
- Added Trial, Pure Sequence, Sequence, Colour, Pair, and High Card evaluation with full tie breakers, payer-loses-show-tie behavior, and configurable A-2-3 versus A-K-Q top sequence.
- Added a results table showing every hand, hand type, total wager, deal change, and running ledger. Chips are explicitly play-only.
- Next: owner playtest, then add optional side shows, blind-turn and pot caps, or tune the table flow based on feedback.
- Verification: 18 automated tests pass across Marriage and Flash, including all six hand classes, kickers, exact ties, both sequence presets, 17-player dealing, and blind/seen bet ranges; TypeScript and Expo web export pass.
