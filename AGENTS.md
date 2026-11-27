# Gamepal agent guide

This file is the durable handoff between Codex, Claude, and future contributors. Read it before changing the repository. Keep it concise, factual, and current.

## Product

Gamepal is a cross-platform mobile collection of Nepali card and board games for iOS and Android. The initial catalog is Marriage, Flash/Faras (called “Fanash/Fanas” by the owner), Kitti, Joker (an Old Maid variant), In Between, Ludo, Carrom, and Snakes & Ladders.

Current milestone: a local Marriage game and reviewed rules inventory. The game implements setup, shuffle/deal, private handoff, draw/discard turns, Bhoos/Pagat opening and final groups, secure maal reveal, declarations, and local play-money scoring. It does not yet implement the dublee route, tunnella bonus exposure, fouls, or persistent accounts. Do not add networking, deposits, withdrawals, real-money payments, or a final visual system until the owner approves those decisions. Play-money balances have no real-world value.

## Stack and commands

- Expo SDK 58, React Native, Expo Router, and strict TypeScript.
- `npm install` installs dependencies.
- `npm start` starts Expo; press `i` for iOS or `a` for Android.
- `npm run typecheck` is the minimum required verification.
- `npm test` runs Marriage rules-engine tests with Vitest.
- App routes live in `app/`; domain data belongs in `src/`; research and decisions belong in `docs/`.

## Architecture rules

- Keep game rules as typed data/configuration, separate from screens and eventual game engines.
- Each engine must be deterministic and testable without React Native UI. Represent house rules with versioned configuration.
- Never invent a traditional rule to unblock code. Add an explicit open question and ask the owner/community.
- Marriage has substantial regional/family variation. Preserve a named default preset and expose meaningful variations.
- The default Marriage preset is `bhoos-pagat-v1`, documented in `docs/MARRIAGE_RULESET.md`. MaalTrack is a separate future preset; do not merge its three-Tiplu or “Unseen” descriptions into the default. In the default, seen/unseen refers to seeing maal; blind/seen play belongs to Flash/Faras.
- “Joker” is the owner’s Old Maid-style variant: deal all cards, discard matching pairs, draw from another player, and the final joker holder loses. Pair definition and turn direction still need confirmation before its engine is built.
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

## Handoff log

### 2026-11-26 22:23 America/New_York — Codex

- Corrected turn timing: opening/final groups can only be committed before drawing. After a draw, the player must discard and may discard the exact card taken from either stock or discard.
- Added a post-maal Show/Hide opening groups control so players can review their three committed primary groups.
- Added initial-deal tracking. A tunnella scores its opening bonus only when all three cards came from the deal, it was committed before that player’s first draw, and the player later saw maal.
- Expanded scoring for duplicate Tiplu, Jhiplu, Poplu, Alter, Marriage, and one/two/three opening tunnellas. Default Murder behavior now gives unseen players zero maal.
- Added a human-readable breakdown under every score-table row, such as `Tiplu ×1 = 3 + Poplu ×1 = 2 + Opening tunnella ×1 = 5`.
- Next: implement seven/eight dublees, fouls, printed jokers/Master Card, and selectable Murder/Kidnap presets.
- Verification: 12 tests pass, including Alter triple plus tunnella = 30 and two/three opening-tunnella bonuses = 15/25; TypeScript, Expo dependency checks, and web export pass. Mobile UI verification confirmed the after-draw discard-only banner and successfully discarded the exact newly drawn card.

### 2026-11-26 17:45 America/New_York — Codex

- Added a blue glow and “New” tag to the card most recently drawn from stock or discard; the marker follows that card into a committed group for the rest of the turn.
- Compressed opening and final groups into horizontally scrolling strips instead of full-width stacked rows.
- Added post-maal clean/dirty sequences, trials, tunnellas, joker groups, final legal discard, and a completed-round state. The exact owner-reported 4♦-5♦-6♦ case has an automated regression test.
- Removed Undo from committed opening and final groups at the owner’s direction.
- Replaced JavaScript maal selection with Expo Crypto native secure randomness. Random results may still repeat naturally.
- Added configurable local starting balance and dollars per point. Round settlement counts Pagat maal values and applies the total-maal formula plus 3 seen / 10 unseen winner points; balances carry into the next round. This is hypothetical play money, not a real-money account system.
- Added a round results table showing winner, seen status, maal points, money change, and closing wallet for every player.
- Next: implement the seven/eight-dublee route, initial tunnella bonus exposure, fouls, and optional Murder/Kidnap scoring. Persistent accounts require a backend milestone.
- Verification: 11 tests pass across opening groups, final groups, maal roles, maal scoring, and zero-sum settlement; TypeScript and Expo dependency checks pass. Mobile visual verification covered new-card highlighting and the compact three-group strip.

### 2026-11-26 17:22 America/New_York — Codex

- Promoted Bhoos/Pagat to the named default Marriage preset and documented MaalTrack as a separate future variant. Confirmed with the owner that blind/seen play belongs to Flash, not default Marriage.
- Added multi-card selection and a private opening-group tray. Players can stage/undo three groups before declaring them to see maal.
- Added pure validation for same-suit sequences of three or more (A-2-3 and Q-K-A allowed) and exact three-copy tunnellas. Mixed suits, gaps, repeated sequence ranks, ordinary trials, and short groups are rejected with an explanation.
- Added shared maal selection on the first valid opening. Qualified players see Tiplu, and their Jhiplu, Poplu, Alter, and ordinary-joker cards are labelled in-hand.
- Added Vitest and five rules-engine test groups covering valid/invalid openings and maal classification.
- Next: implement the seven-dublee/eighth-dublee route, then post-maal groups, final declaration, fouls, and settlement for `bhoos-pagat-v1`.
- Verification: `npm test` (5 passed), `npm run typecheck`, and Expo web export passed. At 390×844, visually verified the opening tray, invalid repeated-rank rejection, and a valid 4♥-5♥-6♥ pure sequence moving into the tray.

### 2026-11-26 17:04 America/New_York — Codex

- Identified Joker as an Old Maid / Black Peter variant from the owner’s description and updated its rules and source map. Pair definition and turn direction remain open.
- Built the first Marriage play route for 2–5 local pass-and-play users: player names, a real 156-card/three-deck shuffle, 21-card deal, private handoff, card faces, stock/discard piles, and draw/discard turn rotation.
- Kept the pure deck module separate from UI and made shuffling injectable/deterministic for future automated tests.
- Enforced draw-before-discard and prevented immediately returning a card taken from the discard pile. Melds, maal/tiplu reveal, declarations, end conditions, scoring, and configurable presets are not implemented yet.
- Corrected the catalog navigation so card rows render properly on web as well as native.
- Next: add automated engine tests, pick a named default Marriage rules preset, then implement pure sequence/tunnella detection and the “see maal” flow.
- Verification: `npm run typecheck` and `npx expo export --platform web` passed. Visually tested a 390×844 mobile viewport through five-player setup, shuffle/deal (21 cards each, 50-card stock plus one discard), private reveal, stock draw, discard, and handoff to Player 2.

### 2026-11-26 16:57 America/New_York — Codex

- Created the Expo/React Native TypeScript skeleton with catalog and per-game rule screens.
- Added typed summaries for eight requested games and documented the research source map.
- Interpreted Fanash/Fanas as Flash/Faras (Teen Patti); owner confirmation is still needed.
- Left Joker explicitly unresolved because its name is ambiguous.
- Next: collect the owner’s visuals, confirm the Joker description and default house rules, then choose the first game engine to implement.
- Verification: `npx expo install --check`, `npm run typecheck`, and `npx expo export --platform web` all passed. Production audit reports three moderate issues in Expo’s transitive fingerprint/minimatch dependency; the suggested forced fix incorrectly downgrades Expo to SDK 52, so it was not applied.
