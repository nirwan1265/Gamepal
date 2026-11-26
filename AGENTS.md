# Gamepal agent guide

This file is the durable handoff between Codex, Claude, and future contributors. Read it before changing the repository. Keep it concise, factual, and current.

## Product

Gamepal is a cross-platform mobile collection of Nepali card and board games for iOS and Android. The initial catalog is Marriage, Flash/Faras (called “Fanash/Fanas” by the owner), Kitti, Joker (an Old Maid variant), In Between, Ludo, Carrom, and Snakes & Ladders.

Current milestone: a local Marriage prototype and reviewed rules inventory. The prototype implements setup, shuffle/deal, private handoff, and draw/discard turns but not meld validation, maal reveal, winning, or scoring. Do not add networking, accounts, payments, gambling mechanics, or a final visual system until the owner approves those decisions. Use play tokens only; never imply real-money wagering.

## Stack and commands

- Expo SDK 58, React Native, Expo Router, and strict TypeScript.
- `npm install` installs dependencies.
- `npm start` starts Expo; press `i` for iOS or `a` for Android.
- `npm run typecheck` is the minimum required verification.
- App routes live in `app/`; domain data belongs in `src/`; research and decisions belong in `docs/`.

## Architecture rules

- Keep game rules as typed data/configuration, separate from screens and eventual game engines.
- Each engine must be deterministic and testable without React Native UI. Represent house rules with versioned configuration.
- Never invent a traditional rule to unblock code. Add an explicit open question and ask the owner/community.
- Marriage has substantial regional/family variation. Preserve a named default preset and expose meaningful variations.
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
