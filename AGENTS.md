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
- The current visual direction uses illustrated catalog tiles, board-specific surfaces and shared turn and results panels. Native builds use landscape orientation and full-screen iPad mode. Web layouts adapt to the viewport. The owner can revise the visual direction after phone playtesting.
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
- Carrom: `src/games/carrom/computer.ts` owns legal shot search and `physics.ts` owns fixed Planck steps and live contact reports. `src/components/CarromAimGuide.tsx` renders the guide. `src/components/CarromPieces.tsx` runs the release, interpolates motion, and plays pocket drops. `app/play/carrom.tsx` validates shots and settles the exact simulation snapshot after the last drop. Read `docs/CARROM_RULESET.md` and `docs/CARROM_PHYSICS.md`.
- Ludo uses `src/games/ludo/engine.ts` for rules and move traces, `board.ts` for both layouts, and `computer.ts` for solo strategies. `src/components/LudoBoard.tsx` draws the four-slot yards and moving tokens and makes legal tokens tappable. `src/components/ludo/LudoArena.tsx` seats players and houses the turn prompt and tappable die beside the landscape board. `src/components/ludo/useLudoPlayback.ts` sequences actions, and `app/play/ludo.tsx` schedules computer turns after settlement. Both Ludo and Snakes & Ladders use `src/components/AnimatedDie.tsx`. Read `docs/LUDO_RULESET.md` for the six-arm house extension and strategy limits.
- In Between solo: `src/games/inbetween/computer.ts` owns restricted observations/odds/wagers; `computer.test.ts` verifies privacy, penalties and full tables. `app/play/in-between.tsx` queues accepted wagers while `src/components/InBetweenFelt.tsx` deals the posts, flips the third card and transfers chips. The transfer uses the engine’s signed wager result before any boot refill. Read `docs/IN_BETWEEN_RULESET.md`.
- Joker solo: `src/games/joker/table.ts` owns setup/preparation/draw/pair/loser transitions; `computer.ts` chooses positions using only a card count and executes shuffles; `computer.test.ts` verifies complete games, draw traces, and safe-seat handling; `app/play/joker.tsx` sequences the shared deal and card transfers before committing each turn. `src/components/JokerMotion.tsx` renders the discard pile and final flip. Read `docs/JOKER_RULESET.md` for random-only behavior.
- Call Break solo: `src/games/callbreak/table.ts` owns bid/play/history/scoring transitions; `computer.ts` owns restricted observations and strategies; `computer.test.ts` verifies full five-deal matches; `app/play/call-break.tsx` owns scheduling and private/public presentation. The shared card transfer animates plays and collection with targets from `src/games/callbreak/presentation.ts`. See `docs/CALL_BREAK_RULESET.md`.
- Kitti solo: `src/games/kitti/computer.ts` owns private-hand split strategies; `computer.test.ts` verifies all difficulties and settlements; `app/play/kitti.tsx` schedules bots and commits accepted deals and settlements once, even if playback is interrupted. `CardDealMotion.tsx` animates the hidden deal, and `src/components/kitti/KittiShowdown.tsx` handles the three flips and chip payout or carry. See `docs/KITTI_RULESET.md` for the 280-partition Hard search and remaining variants.
- Dhumbal and Jutpatti share `src/components/DrawPairsTable.tsx` for deal, draw, discard, and settlement playback. `src/games/drawpairs/presentation.ts` projects private and public card flights. `src/components/DrawPairsReveal.tsx` flips all Dhumbal hands or the three Jutpatti pairs validated by `src/games/drawpairs/engine.ts`. See `docs/DRAW_PAIR_RULESETS.md`.
- `src/components/CardTable.tsx` renders the public wood-rimmed tabletop and avatar seats for all eight card games. `PlayColumns.tsx` places the table or board beside turn controls in landscape. Marriage uses a full-width table and a bottom card fan. `TableScenery.tsx` loads the device's background preference. Add artwork in `assets/backgrounds/` and icons in `assets/icons/`. The seat avatar is the future opt-in video display slot. Current play is local.
- `src/games/cardOrder.ts` and `src/hooks/useHandOrder.ts` provide suit order and private, per-seat hand arrangement. Joker's explicit Shuffle and Switch also change its draw order as before. In Between deals table posts in their play order.
- Marriage stores the latest throw and normalized landing spots in the screen. `DiscardFelt.tsx` stacks nearby cards and only offers the current top card for drawing. `CardDragGesture.tsx` handles pointer and touch drags, and `useMarriageDrag.ts` moves the preview and scrolls near edges. A hand drop inserts within the private order. The Groups tab opens a private tray above the hand. It holds the Tiplu, opening groups and editable final groups. Dropping a selected stack on the tab or in the final-group tray uses the existing group action. The `extend-final` action validates adding a loose card to an existing final group. The action dock offers button-based throws. After seeing maal, final groups can be created or edited before or after drawing. Keep at least one loose card after the draw so the last card can be discarded to declare. `return-final` releases one card if the remaining group is valid, or returns the whole group. Public Seen badges carry no score information. The viewer's private live maal total uses the same calculation as settlement.
- Flash uses `src/games/flash/table.ts` for rules and settlement and `computer.ts` for privacy-filtered strategy. `app/play/flash.tsx` waits for wager and reveal playback before settling accepted actions. `src/components/flash/FlashMotion.tsx` renders chips and card flips. Flash and Marriage share `src/components/CardDealMotion.tsx`. See `docs/FLASH_RULESET.md`.
- Marriage uses `src/games/marriage/engine.ts` for validated actions and settlement and `computer.ts` for restricted bot observations and strategy. `presentation.ts` projects private or public card flights. `src/components/CardDealMotion.tsx` renders the shared deal and `src/components/CardTransfer.tsx` renders transfers. `app/play/marriage.tsx` coordinates playback, private hands, bot turns, and settlement.
- Marriage practice is complete for the current prototype, not a full tournament rules implementation. Remaining: dublees, foul rules, selectable regional variants, stock-exhaustion policy, stronger bot search and physical-phone playtesting. Never silently invent these rules; see `docs/MARRIAGE_RULESET.md`.
- Verify with `npm run typecheck`, `npm test`, and `npx expo export --platform web`. Start locally with `npm start` (web: `npm run web`). No environment secrets or backend are required.
- Preserve pre-existing local changes: deleted `expo-env.d.ts` and modified `tsconfig.json` were present before the computer-opponent sessions and were intentionally excluded from commits. Inspect status before editing; these local changes do not transfer through Git.
- Older handoff entries are in `docs/AGENT_HISTORY.md`. Preserve the owner’s Git identity above and inspect diffs before committing.

## Handoff log

### 2026-11-29T17:37:01-05:00 — Codex

- Set native Gamepal to landscape, with full-screen orientation support on iPad and safe-area spacing around the game content. Web retains a portrait layout for narrow viewports.
- Expanded the green tables in all eight card games, using a full-width table and a bottom card fan in Marriage. Ludo, Baghchal, Carrom and Snakes & Ladders place the board beside turn controls.
- Added a collapsible Marriage Groups tray that keeps the hand reachable. It shows the player's Tiplu and opening or final groups. Drag single cards between the tray and hand, or drop a selected stack onto the Groups tab or final tray to group it. The tray closes at private handoff.
- Verified the generated native orientation settings, 214 tests, TypeScript and Expo exports for web, iOS and Android. Landscape browser checks covered all twelve games, the 568×320 Marriage layout, touch-emulated grouping through declaration, five Marriage seats and the 17-seat Flash rail. Next: verify orientation and gesture feel on physical phones.

### 2026-11-29T17:24:11-05:00 — Codex

- Reframed Ludo for portrait play. The classic board pairs each player avatar with its yard. The six-arm layout fits up to six seats in two rows. Seats show home counts and highlight the current turn.
- Moved the tappable animated die and move prompt below the board. Kept direct token taps and put numbered moves and standings in expandable sections. Starting a match resets the setup scroll position.
- Verification covered 214 tests, TypeScript and Expo exports for web, iOS and Android. Portrait browser checks covered every player count, a five-player solo table at 320 pixels, direct and numbered moves, computer rolls, turn updates and exit locks. Native phone layout remains open.

### 2026-11-29T17:18:54-05:00 — Codex

- Updated both Ludo boards with square 2×2 yard grids and centered team-colour pieces with white labels.
- Enabled direct taps for legal pieces after a roll. A movable token appears at the front of a stack. Full-size buttons below the board let players choose any legal token.
- Verification covered 214 tests, TypeScript, and Expo exports for web, iOS, and Android. Phone-width browser checks covered both layouts, a touch-emulated tap on the six-arm board, stacked pieces, and input locking during exit confirmation. Physical-device taps and readability remain open.

### 2026-11-29T15:34:16-05:00 — Codex

- After seeing maal in Marriage, select cards and drag any of them into the final group panel to make a new group. The preview shows a stack and card count, and the panel accepts drops even before its first group. Dropping a stack over an existing group creates a separate group.
- Reused group validation and the final discard requirement. If a drop fails validation, the cards stay selected so the player can adjust them.
- Verified 213 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered invalid selections, empty and occupied final group panels, same-turn declaration, and bundle edge scrolling with emulated touch at 320px. Next: check drag feel on physical phones.

### 2026-11-29T12:54:01-05:00 — Codex

- Replaced the Marriage arrange toggle and two-card swaps with drag insertion, keyboard nudges, and screen-reader move actions. Dragging near the edge scrolls the hand or the final-group strip.
- A card can drop directly into an existing final group or return to a chosen position in the loose hand. Adding a card revalidates the group and preserves a loose discard after drawing. Dragging to the felt still discards.
- Verified 213 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser play covered drag and keyboard reordering, an invalid drop, extending and editing with the drawn card, same-turn declaration, drag-to-discard, horizontal edge scrolling, and touch-emulated vertical edge scrolling at 320px. Next: check drag feel on physical phones.

### 2026-11-29T12:35:12-05:00 — Codex

- Enabled final grouping after a draw in Marriage. A completing stock or discard draw can enter a valid group and lead to a declaration on that turn. Final group edits remain private.
- Kept opening qualification before the draw and reserved one loose card for the last discard. Computers use the same timing to group a completing draw.
- Verified 209 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser rounds at 390px and 320px covered both draw sources, editing after drawing, reserving one loose card, and declaring on the same turn. Next: check the post-draw grouping controls on physical phones.

### 2026-11-29T12:31:59-05:00 — Codex

- Made Marriage final groups editable after seeing maal. Players can return a single card from a valid group or return the entire group to their hand. Removing a card that breaks the group returns every card in it. The return animates privately, including after a draw.
- Opening groups remain committed. Final groups can be built before drawing, and declaration still requires just one loose card after the draw. Maal and balances use the same settlement.
- Verified 205 tests, strict TypeScript, and Expo exports for web, iOS, and Android. A 390px browser round covered single and full returns, a broken group, edits after drawing, a private handoff, regrouping, and a winning declaration. Next: check the edit controls and return animations on physical phones.

### 2026-11-29T12:19:35-05:00 — Codex

- Polished Carrom’s striker pull and snap release. Live gotis interpolate between fixed Planck positions, with short trails at speed and brief marks at significant piece and cushion contacts.
- Captured gotis and strikers shrink and fade into the pocket. Scoring and turn changes wait for the last drop and use the exact settled physics state. The shot continues while visiting Settings.
- Verified 201 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Mobile-width browser checks covered direct pull, rack and cushion rebounds, two gotis dropping before scoring, a striker foul, and four-seat solo playback through Settings. Next: check touch and animation pacing on physical phones.

### 2026-11-29T12:12:33-05:00 — Codex

- Animated Jutpatti’s five-card deal, stock and public discard draws, and single-card discards in solo and local play. Both draw-and-discard games share the same motion and commit accepted actions once.
- Jut declarations flip only the winning hand in three groups. The engine returns the exact pairs, including same-rank matches and wilds. The reveal identifies the wild rank and the score screen keeps the pairs grouped.
- Verified 197 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Mobile-width browser play covered both draw piles, single-discard validation, a human wild-assisted win, a computer two-wild pair, exactly-once scoring when Settings interrupts a reveal, and Dhumbal’s shared reveal. Next: check animation pacing on physical phones.

### 2026-11-29T11:30:54-05:00 — Codex

- Animated the face-down five-card Dhumbal deal for each seat. Stock draws travel face down, public discard draws show the lifted card, and same-rank groups fly into the pile in engine order.
- A human or computer Dhumbal call flips every hand and shows its points before the score table. The throw-limit settlement uses the same reveal. Accepted moves and score changes commit once after playback or on navigation blur. Jutpatti retains its separate turn and declaration flow.
- Verified 194 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser play covered both draw piles, set discards, a caught caller, a computer declaration, dealer rotation, a six-seat reveal at 320px, exactly-once settlement after visiting Settings, and a Jutpatti declaration. Next: check touch and animation pacing on physical phones.

### 2026-11-29T11:08:58-05:00 — Codex

- Animated both In Between posts in order, followed by the third-card flip after a wager. On a win chips move from the pot to the active seat. On a loss they move into the pot, including double-post penalties. Passes consume no card and move no chips.
- Kept turn controls and the computer scheduler gated through playback. The transfer shows the exact wager change, then the game commits the ledger and any pot refill once. Opening Settings during playback preserves the accepted result.
- Verified 192 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered solo and local play, pot refill, double-post loss, forced pass, and a 17-seat table at 320px. Next: check animation pacing and touch targets on physical phones.

### 2026-11-29T10:34:12-05:00 — Codex

- Animated Joker’s shuffle and 53-card deal, followed by the face-down opening-pair sweep. The selected card leaves the next player’s hand face down and matched pairs slide into the shared discard pile.
- The active human sees the received card after landing. Computer draws and pairs stay face down. The last Joker flips publicly before the full pair-count table. The existing random draw and private hand controls still work.
- Verified 192 tests, strict TypeScript, and web, iOS, and Android exports. Mobile-width browser checks covered complete local and solo rounds, opening and matched-pair discards, manual and random pulls, computer privacy, final results, and returning from Settings mid-animation. Also checked Kitti’s shared deal. Next: check animation pacing and touch targets on physical phones.

### 2026-11-29T10:24:34-05:00 — Codex

- Animated the shuffle and all nine face-down cards per seat in Kitti. Local and solo play reveal one group at a time after all splits are committed and identify the winner of each comparison.
- Animated the chip stack landing at the winning seat, including pack wins. The carry stack stays centered and remains visible through the next shuffle. The results screen still shows the full deal ledger and optional hand details. Playback uses the existing rules and pot settlement.
- Verified 192 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Mobile-width browser play covered private dealing, sequential reveals, an accumulated-pot payout, five-seat solo Hard, and exactly-once settlement after visiting Settings mid-animation. Next: check animation pacing on physical phones.

### 2026-11-29T09:24:58-05:00 — Codex

- Added always-visible score tables below the result headline in Flash, Kitti, In Between, Call Break, Joker, Dhumbal, and Jutpatti. The table uses each game's chip, point, or round-win totals. Joker lists the safe players and the final Joker holder. Selected games keep full hand details available below the scores.
- Expanded the Call Break tabletop. Each played card flies face up from the hand or computer seat, the four-card trick pauses in view, then collects to the winner's pile. Solo and local play share the animation and preserve private handoffs.
- Verified 192 tests, TypeScript, and exports for web, iOS and Android. Browser checks covered the score tables in all seven games, a full 52-card Call Break deal, computer collection, the 320px results layout, and Marriage's shared draw and discard playback. Physical-phone animation pacing remains open.

### 2026-11-29T09:10:21-05:00 — Codex

- Restored the always-visible Marriage settlement table below the winning hand, with per-seat maal, signed round change, closing balance, and itemized maal. Corrected the solo win heading.
- Verified 191 tests, TypeScript, and the web export. A browser round through declaration showed matching +$20 and −$20 changes and an itemized 10-maal hand. The balance column fit at 320px.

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
