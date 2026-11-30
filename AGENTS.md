# Gamepal agent guide

This file is the durable handoff between Codex, Claude, and future contributors. Read it before changing the repository. Keep it concise, factual, and current.

## Product

Gamepal is a cross-platform mobile collection of Nepali card and board games for iOS and Android. The catalog includes Marriage, Flash/Faras, Kitti, Call Break, Joker, In Between, Ludo, Carrom, Snakes & Ladders, Baghchal, Dhumbal/Jhyap and Joot Paati/Jutpatti.

Current milestone: all twelve catalog games have local playable prototypes. Ludo supports Easy/Medium/Hard solo opponents and local play on classic 2–4 or six-arm 2–6 boards with animated dice, movement, and captures. In Between supports solo against 1–16 Easy/Medium/Hard computers. Snakes & Ladders has random Easy, Medium, and Hard boards at four lengths, moving snake heads on Hard, animated dice and token movement, and solo against one to three computers that roll automatically. Human turns default to drag-to-move, with an Auto-move toggle. Joker supports solo against three random computers. Call Break supports solo against three Easy/Medium/Hard computers. Kitti supports solo against 1–4 Easy/Medium/Hard computers. Flash supports solo against 1–16 Easy/Medium/Hard computers and animates the shuffle, deal, wagers, and paid showdown. Marriage supports solo against 1–4 Easy/Medium/Hard computers and animates the shuffle, deal, draws, discards, and groups. Dhumbal and Jutpatti support solo against 1–5 Easy/Medium/Hard computers and local pass-and-play. Baghchal supports solo as Tigers or Goats against Easy/Medium/Hard, plus two-player local play, a beginner guide, legal-move highlights, and animated placements, steps, and captures. Carrom supports Easy/Medium/Hard solo singles/doubles as either colour, a computer partner in doubles and initial goti-direction previews. It uses a single-board preset with simplified foul/break handling; see its rules document. Board-game visuals and touch/physics feel still need owner playtesting. No game has persistent accounts or online play. Do not add networking, deposits, withdrawals, real-money payments, or a final visual system until the owner approves those decisions. Play-money ledgers have no real-world value.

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
- Snakes & Ladders uses `gamepal-random-v2`. `src/games/snakes/engine.ts` owns board generation and resolves each turn into bites, a landing, and an optional jump. `src/games/snakes/paths.ts` shares the board geometry with playback. `src/components/snakes/useTurnPlayback.ts` controls the animation sequence and pauses a manual turn on its rolled landing square before any slide or climb. `app/play/snakes-and-ladders.tsx` validates drops and pans to offscreen targets. The Move to square button and Auto-move toggle use the same playback, and computer turns bypass the pause. See `docs/SNAKES_AND_LADDERS_RULESET.md`.
- Baghchal uses `src/games/baghchal/engine.ts` for legal moves and outcomes and `computer.ts` for solo choices. `app/play/baghchal.tsx` glows on piece contact and accepts a drag onto a highlighted intersection. Goats can be dragged from the reserve during placement. Tap-to-place and tap-to-move use the same action, which animates captures using `lastMove.capturedAt` before the handoff. See `docs/BAGHCHAL_RULESET.md`.
- Carrom: `src/games/carrom/computer.ts` owns legal shot search and `physics.ts` owns fixed Planck steps and live contact reports. `CarromBoardControls.tsx` preserves the striker grab offset on a baseline drag and tracks the held state. `src/components/CarromAimGuide.tsx` draws the white aim line, contact ring, and short direction guide from the first goti. `src/components/CarromPieces.tsx` shows the held glow and hand icon, runs the release, interpolates motion, and plays pocket drops. `app/play/carrom.tsx` validates shots and settles the exact simulation snapshot after the last drop. The seat counters show regular gotis still pocketed by each shooter. Settlement retains team scoring by colour and clears attribution on respot. Read `docs/CARROM_RULESET.md` and `docs/CARROM_PHYSICS.md`.
- Ludo uses `src/games/ludo/engine.ts` for rules and move traces, `board.ts` for both layouts, and `computer.ts` for solo strategies. `src/components/LudoBoard.tsx` draws the four-slot yards, glows on contact, and lets a legal token move by tap or by dropping it on its highlighted destination. Both gestures use the existing animated move path. `src/components/ludo/LudoArena.tsx` seats players and houses the turn prompt and tappable die beside the landscape board. `src/components/ludo/useLudoPlayback.ts` sequences actions, and `app/play/ludo.tsx` schedules computer turns after settlement. Both Ludo and Snakes & Ladders use `src/components/AnimatedDie.tsx`. Read `docs/LUDO_RULESET.md` for the six-arm house extension and strategy limits.
- In Between solo: `src/games/inbetween/computer.ts` owns restricted observations/odds/wagers; `computer.test.ts` verifies privacy, penalties and full tables. `app/play/in-between.tsx` queues accepted wagers while `src/components/InBetweenFelt.tsx` deals the posts, flips the third card and transfers chips. Drag the wager chip beside the hand onto the highlighted pot, or use Bet & reveal, Bet the pot, or Pass. The chip uses `useTableDrag.ts` and appears when the turn allows a wager. The transfer uses the engine’s signed wager result before any boot refill. Read `docs/IN_BETWEEN_RULESET.md`.
- Joker solo: `src/games/joker/table.ts` owns setup/preparation/draw/pair/loser transitions; `computer.ts` chooses positions using only a card count and executes shuffles; `computer.test.ts` verifies complete games, draw traces, and safe-seat handling; `app/play/joker.tsx` sequences the shared deal and card transfers before committing each turn. Drag a concealed card from the next player’s row onto your hand, tap that card, or use Random shuffle & draw. `CardDragGesture.tsx` allows a vertical lift on touch while the hidden row remains horizontally scrollable. `src/components/JokerMotion.tsx` renders the discard pile and final flip. Read `docs/JOKER_RULESET.md` for random-only behavior.
- Call Break solo: `src/games/callbreak/table.ts` owns bid/play/history/scoring transitions; `computer.ts` owns restricted observations and strategies; `computer.test.ts` verifies full five-deal matches; `app/play/call-break.tsx` owns scheduling and private/public presentation. Tap a legal card or drag it onto the highlighted trick felt to play. Drops within the hand reorder the local fan. The shared card transfer animates plays and collection with targets from `src/games/callbreak/presentation.ts`. See `docs/CALL_BREAK_RULESET.md`.
- Kitti solo: `src/games/kitti/computer.ts` owns private-hand split strategies; `computer.test.ts` verifies all difficulties and settlements; `app/play/kitti.tsx` schedules bots and commits accepted deals and settlements once, even if playback is interrupted. `CardDealMotion.tsx` animates the hidden deal, and `src/components/kitti/KittiShowdown.tsx` handles the three flips and chip payout or carry. Select three cards and drag any of them to the numbered felt target to stage them together, or tap Add as group. Drag a staged group onto another to swap slots, or back to the highlighted hand to free its slot. Alt+arrow and screen-reader move actions also swap adjacent groups. Undo last group removes the most recently staged group even after a swap. The split is checked strongest to weakest at commit. In-hand drops reorder only the grabbed card. See `docs/KITTI_RULESET.md` for the 280-partition Hard search and remaining variants.
- Dhumbal and Jutpatti share `src/components/DrawPairsTable.tsx` for deal, draw, discard, and settlement playback. Tap either pile or drag from stock or the top discard into the highlighted hand. Stock stays face-down until it reaches the hand. After drawing, drag a single card from the fan onto the discard pile or use Discard selected. Dhumbal also accepts same-rank sets through the selection controls. `src/games/drawpairs/presentation.ts` projects private and public card flights. `src/components/DrawPairsReveal.tsx` flips all Dhumbal hands or the three Jutpatti pairs validated by `src/games/drawpairs/engine.ts`. See `docs/DRAW_PAIR_RULESETS.md`.
- `src/components/CardTable.tsx` seats opponents on the left, right, and across the felt in landscape. Large tables can scroll the far row while the side seats stay visible. `PlayColumns.tsx` places the table beside turn controls and pins `TableHand.tsx` across the bottom in landscape. The hand fans to fit beside the viewer’s avatar. `TableHand.tsx` uses the shared `CardDragGesture.tsx` for direct moves, Alt+arrow keys, and screen-reader reorder actions. `handLayout.ts` shares spacing and insertion logic with Marriage. `TableScenery.tsx` loads the device's background preference. Add artwork in `assets/backgrounds/` and icons in `assets/icons/`. The seat avatar is the future opt-in video display slot. Current play is local.
- `src/games/cardOrder.ts` and `src/hooks/useHandOrder.ts` provide suit order and private, per-seat hand arrangement. Dragging within Joker’s own hand, Shuffle and Switch update the order other players draw from. In Between lets players rearrange their two posts after dealing and keeps the wager state tied to the original cards.
- Marriage stores the latest throw and normalized landing spots in the screen. `DiscardFelt.tsx` stacks nearby cards and only offers the current top card for drawing. Tap either pile or drag a stock card or the top discard into the highlighted hand. A stock drag stays face-down until the card arrives. `CardDragGesture.tsx` handles pointer and touch drags, and `useMarriageDrag.ts` moves the preview and scrolls near edges. A hand drop inserts within the private order. The Groups tab opens a private tray above the hand. It holds the Tiplu, opening groups and editable final groups. Dropping a selected stack on the tab or in the final-group tray uses the existing group action. The `extend-final` action validates adding a loose card to an existing final group. The action dock offers button-based throws. After seeing maal, final groups can be created or edited before or after drawing. Keep at least one loose card after the draw so the last card can be discarded to declare. `return-final` releases one card if the remaining group is valid, or returns the whole group. Public Seen badges carry no score information. The viewer's private live maal total uses the same calculation as settlement.
- Flash uses `src/games/flash/table.ts` for rules and settlement and `computer.ts` for privacy-filtered strategy. `app/play/flash.tsx` waits for wager and reveal playback before settling accepted actions. Drag the chip beside your hand to the pot to wager the entered amount, or tap Put chips in. Flash, In Between, and Joker share `useTableDrag.ts` for the floating preview and drop hit test. `src/components/flash/FlashMotion.tsx` renders chips and card flips. Flash and Marriage share `src/components/CardDealMotion.tsx`. See `docs/FLASH_RULESET.md`.
- Marriage uses `src/games/marriage/engine.ts` for validated actions and settlement and `computer.ts` for restricted bot observations and strategy. `presentation.ts` projects private or public card flights. `src/components/CardDealMotion.tsx` renders the shared deal and `src/components/CardTransfer.tsx` renders transfers. `app/play/marriage.tsx` coordinates playback, private hands, bot turns, and settlement.
- Marriage practice is complete for the current prototype, not a full tournament rules implementation. Remaining: dublees, foul rules, selectable regional variants, stock-exhaustion policy, stronger bot search and physical-phone playtesting. Never silently invent these rules; see `docs/MARRIAGE_RULESET.md`.
- Verify with `npm run typecheck`, `npm test`, and `npx expo export --platform web`. Start locally with `npm start` (web: `npm run web`). No environment secrets or backend are required.
- Preserve pre-existing local changes: deleted `expo-env.d.ts` and modified `tsconfig.json` were present before the computer-opponent sessions and were intentionally excluded from commits. Inspect status before editing; these local changes do not transfer through Git.
- Older handoff entries are in `docs/AGENT_HISTORY.md`. Preserve the owner’s Git identity above and inspect diffs before committing.

## Handoff log

### 2026-11-29T20:47:41-05:00 — Codex

- Fit all three staged Kitti groups in a compact row. Mouse and touch drags swap occupied slots or return a group to the hand. Keyboard and screen-reader actions swap neighboring groups. Undo still follows staging order, and commit validates strongest to weakest.
- Verified all 225 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered the 568×320 touch and mouse swaps, canceled drops, Undo after a swap, order validation, private handoffs, and drag-to-stage through a five-seat solo showdown. Next, check group drag and readability on physical phones.

### 2026-11-29T20:37:56-05:00 — Codex

- Added Kitti drag-to-return for any staged three-card group, including when the hand is empty. A valid drop frees that group’s original numbered slot and restores all three cards to the hand. Other groups keep their slots. Undo last group follows staging order, and the split still validates strongest to weakest at commit.
- Verified 225 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered mouse and touch-emulated returns, canceled drops, rebuilding groups 1 and 2, Undo after refilling a slot, and commit with a private handoff. Also verified the original drag-to-stage flow through a five-seat solo showdown. Physical-phone testing remains open.

### 2026-11-29T20:33:51-05:00 — Codex

- Added drag-to-draw from stock or the top discard in Dhumbal and Jutpatti. The private hand highlights during the drag. Stock stays face-down, an off-hand drop cancels, and an accepted draw uses the existing transfer animation. Pile taps and the Draw stock and Take top discard buttons are available.
- Verified 225 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks at 568×320 and 390×760 covered both games, face-down stock previews, exact top-discard draws, canceled drops, private handoffs, second-draw blocking, tap controls, hand reordering, and drag-to-discard. Physical-phone testing remains open.

### 2026-11-29T20:01:16-05:00 — Codex

- Added Marriage drag-to-draw from stock or the top discard through the existing draw action. The hand highlights during the drag, a drop outside the visible hand cancels, and a successful drop animates from the release point. Stock stays face-down until the draw reaches the hand. Tap draws and existing hand and group drags remain available.
- Verified 223 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered mouse stock and touch-emulated discard draws at 568×320, the exact discarded card and New marker, cancellation, pre-reveal and second-draw guards, tap draws, and the opening and final group workflow through declaration. Physical-phone testing remains open.

### 2026-11-29T19:49:15-05:00 — Codex

- Added touch glow and drag-to-move in Snakes & Ladders. A manual roll highlights its landing square. The board pans during a drag when the target is offscreen, and an invalid drop leaves the turn open. Valid drops, token taps, and the Move to square button resume the existing animation. Auto-move is selectable in setup and during a match. Computers move automatically.
- Verified 222 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered glow, wrong-drop retry, ladder climbs, snake slides, Hard-mode bites, the tap fallback, and switching on Auto-move during a pending roll. Verified touch-emulated panning and drag on a 1,000-square solo board, computer moves, and an exact-roll finish on portrait web. Physical-phone testing remains open.

### 2026-11-29T19:43:50-05:00 — Codex

- Added a glow and hand icon when the Carrom striker is held. Sliding keeps the original grab offset on the active baseline, and aim, pull-to-shoot, and Button controls remain available.
- Replaced the dotted guide with a white aim line and a first-contact ring. The first legal goti has a short initial-direction arrow. Added a pocket counter beside each seat for regular gotis the player sank and that are still pocketed. Team scoring remains by colour.
- Verified 222 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered bottom-baseline mouse and left-baseline touch-emulated movement, held cues, tap aim, a cushion-only guide, pull release and cancellation, and a real four-player shot updating the shooter’s pocket counter. Physical-phone testing remains open.

### 2026-11-29T19:34:29-05:00 — Codex

- Added Baghchal piece glow on contact. Drag a tiger or a movable goat onto a highlighted intersection, or drag a goat from the reserve while placing. Off-board and illegal drops leave the turn open. Tap placement, tap movement, and capture animation still run through the same validated move.
- Verified 221 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered reserve drag, illegal drops, tiger glow and jump captures, tap controls, a touch-emulated goat move after the twentieth placement, and a solo computer turn. Physical-phone testing remains open.

### 2026-11-29T19:20:26-05:00 — Codex

- Added press glow to Ludo pieces and drag-to-move after a roll. Touching a movable piece highlights its one legal landing square. A drop elsewhere cancels the drag. Tap-to-move and the numbered picker still work, and accepted drag moves use the engine’s existing step and capture playback.
- Verified 220 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered the classic and six-arm boards, mouse and touch-emulated drops, press glow, drag preview, neighboring-square and rotated-corner cancellation, tap movement, a drag capture with return to base and bonus roll, and solo computer turns. Physical-phone testing remains open.

### 2026-11-29T19:13:26-05:00 — Codex

- Added an In Between wager chip beside the active posts. Dropping it onto the highlighted pot submits the entered whole-chip amount through the existing wager action and starts the third-card reveal. Off-pot drops cancel. The chip is disabled for invalid amounts and absent on forced passes. Bet & reveal, Bet the pot, Pass, and post reordering remain available.
- Verified 219 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks at 568×320 and 390×760 covered mouse and touch-emulated drops, rejected wagers, off-pot cancellation, post reordering, a double-post loss, a full-pot win and refill, the tap controls, forced passes, handoff, and a solo computer payout. Physical-phone testing remains open.

### 2026-11-29T18:52:19-05:00 — Codex

- Added a Flash chip beside the active hand carrying the current bet amount. The pot highlights during a drag. A drop on it uses the existing validated bet action and animates chips from the release point. Off-pot drops cancel, and invalid amounts disable the chip. Put chips in, Min, Max, and the other tap controls remain available. When the minimum falls between whole chips, the default amount and Min select the next whole chip.
- Verified 219 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks at 568×320 and 390×760 covered blind and seen wagers, whole-chip minimums, custom and invalid amounts, mouse and touch-emulated drops, off-pot cancellation, tap bets, private handoffs, paid showdown, and a solo computer wager. Reran Joker drag, scroll, tap, and random-draw checks after extracting the shared preview. Physical phones remain to be tested.

### 2026-11-29T18:39:12-05:00 — Codex

- Added Joker drag-to-draw from the next player’s face-down row onto the highlighted private hand. The preview stays face-down, and dropping on the hand selects the exact position and uses the existing draw and pair animation. A canceled drop leaves the turn active. Taps, Random shuffle & draw, and private hand reordering are still available.
- Verified 219 tests, strict TypeScript, and Expo exports for web, iOS, and Android. Browser checks at 568×320 and 390×760 covered mouse and touch-emulated draws, exact-card selection, face-down preview, canceled drops, horizontal scrolling to the thirteenth card, reordering, tap and random draws, pair discards, private handoffs, and a solo computer turn cycle. Physical phones remain to be tested.

### 2026-11-29T18:34:46-05:00 — Codex

- Added a numbered drop area on the Kitti felt. Select exactly three cards and drag any one of them to lift all three together and stage the next group. In-hand drops rearrange only the grabbed card and preserve the selection. Add as group, Undo, and strongest-first split validation still use the existing flow.
- Verified 219 tests, strict TypeScript, and Expo exports for web, iOS and Android. Browser checks covered the three-card preview, mouse and touch-emulated drops, incomplete and unselected drops, in-hand reordering, tap grouping, and Undo. Also checked 390×760 local handoffs and a five-seat solo deal through showdown at 568×320. Physical-phone testing remains open.

### 2026-11-29T18:30:30-05:00 — Codex

- Added drag-to-discard after drawing in Dhumbal and Jutpatti. The discard pile highlights during the gesture, including when empty, and the card animates from the release point through the existing discard flow. In-hand drops reorder the fan. Tap selection, Dhumbal's same-rank sets, and both declaration controls remain available.
- Verified 219 tests, strict TypeScript, and Expo exports for web, iOS and Android. Browser checks at 568×320 and 390×760 covered mouse and touch-emulated drops, hand reordering, canceled stock and pre-draw drops, an empty discard pile, tap discards, private handoffs, and solo turns in both games. Physical-phone testing remains open.

### 2026-11-29T18:20:54-05:00 — Codex

- Enabled drag-to-play in Call Break. During a legal drag the trick felt highlights, and a successful drop plays through the same validated action as a tap. The card flies from the release point into the next trick slot. Drops inside the hand still rearrange the fan, including cards that cannot be played.
- Verified 217 tests, strict TypeScript, and Expo exports for web, iOS and Android. At 568×320, browser checks covered mouse and touch-emulated drops, tap-to-play, 13 visible cards, hand reordering, illegal and outside drops, and private handoffs. Played a full deal, dragged the last card from each hand, and confirmed the score table. Next, playtest drag and release on physical iOS and Android phones.

### 2026-11-29T18:14:25-05:00 — Codex

- Added direct drag-to-reorder to all seven fanned card tables. The card lifts and follows the pointer within the fan, keeping its original slot until the drop. Dropping outside the hand cancels the move.
- Call Break keeps all 13 cards visible and uses a tap to play a legal card. Unplayable cards can still be moved. Removed the two-tap arrange mode and kept suit sorting, Alt+arrow moves and screen-reader reorder actions. Existing taps still select cards in Kitti, Dhumbal, Jutpatti and Joker.
- Verified 216 tests, TypeScript and Expo exports for web, iOS and Android. Browser play covered drag and normal actions in all seven updated games at 568×320, as well as Call Break touch emulation, keyboard moves, canceled drops, private handoff and the Marriage group workflow. Next: test the gesture on physical phones.

### 2026-11-29T18:06:33-05:00 — Codex

- Replaced the scrolling private hands in the seven other card games with adaptive card fans. In landscape the hand spans both columns, and the rank and suit sit on the exposed left edge. The avatar and Call Break trick pile stay beside the hand.
- Verified all 13 Call Break ranks and suits at 568×320 and 667×375 landscape and 320px and 390px portrait. Browser checks covered touch-emulated swaps, playing a trick, the 12-card hand after play, and private handoff. Checked all seven updated games and verified 214 tests, TypeScript, and Expo exports for web, iOS, and Android. Physical phone touch remains open.

### 2026-11-29T18:00:02-05:00 — Codex

- Extended Marriage's landscape seating to Flash, Call Break, Kitti, Joker, In Between, Dhumbal, and Jutpatti. The viewer's avatar sits beside the scrollable bottom hand. Large tables keep the side seats fixed and scroll the opposite row.
- Kept private handoffs and solo seat orientation. Call Break's captured tricks fly to its player piles, and In Between deals the viewer's two posts beside their avatar while the third card flips on the felt.
- Verified 214 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser play covered all seven updated games, 568×320 and 780×390 landscape, Call Break on portrait web, Kitti solo, both 17-player rails, and the Marriage Groups tray. Next: verify scrolling and spacing on physical phones.

### 2026-11-29T17:50:02-05:00 — Codex

- Seated Marriage opponents on both sides of the landscape felt, with one or two additional opponents across. Two-player matches seat the sole opponent across. The current viewer’s avatar sits beside their cards.
- Measured the bottom card fan after reserving space for the avatar so all cards fit on smaller screens. Local pass-and-play rotates the seats around the next viewer and hides the hand during the pass.
- Verified 214 tests, TypeScript, and Expo exports for web, iOS, and Android. Browser checks covered 2–5 players, 568×320 and 780×390 landscape, draw and throw, the Groups tray, private handoff, a five-player solo turn cycle, and the portrait fallback. Next: verify the layout on physical phones.

### 2026-11-29T17:37:01-05:00 — Codex

- Set native Gamepal to landscape, with full-screen orientation support on iPad and safe-area spacing around the game content. Web retains a portrait layout for narrow viewports.
- Expanded the green tables in all eight card games, using a full-width table and a bottom card fan in Marriage. Ludo, Baghchal, Carrom and Snakes & Ladders place the board beside turn controls.
- Added a collapsible Marriage Groups tray that keeps the hand reachable. It shows the player's Tiplu and opening or final groups. Drag single cards between the tray and hand, or drop a selected stack onto the Groups tab or final tray to group it. The tray closes at private handoff.
- Verified the generated native orientation settings, 214 tests, TypeScript and Expo exports for web, iOS and Android. Landscape browser checks covered all twelve games, the 568×320 Marriage layout, touch-emulated grouping through declaration, five Marriage seats and the 17-seat Flash rail. Next: verify orientation and gesture feel on physical phones.

### 2026-11-29T17:24:11-05:00 — Codex

- Reframed Ludo for portrait play. The classic board pairs each player avatar with its yard. The six-arm layout fits up to six seats in two rows. Seats show home counts and highlight the current turn.
- Moved the tappable animated die and move prompt below the board. Kept direct token taps and put numbered moves and standings in expandable sections. Starting a match resets the setup scroll position.
- Verification covered 214 tests, TypeScript and Expo exports for web, iOS and Android. Portrait browser checks covered every player count, a five-player solo table at 320 pixels, direct and numbered moves, computer rolls, turn updates and exit locks. Native phone layout remains open.
