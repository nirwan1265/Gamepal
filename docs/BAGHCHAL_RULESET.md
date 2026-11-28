# Baghchal — nepali-baghchal-v1

Reviewed 2026-11-28. Local solo or two-player draft; no accounts, wagers, or network. Solo players choose Tigers or Goats and Easy, Medium, or Hard. Local player names identify roles; rematches can keep or swap roles. The in-game beginner guide and catalog share the same instruction data.

## Sources and chosen preset

- [Lemery Games rulebook](https://c.tabletopia.com/games/bagh-chal-the-ancient-game-of-nepal/rules/bagh-chal-rulebook/en): four corner tigers, twenty goats, goat-first placement, movement after all placements, straight-line jumps, and five-capture/all-tigers-trapped goals.
- [Nepali Games](https://nepali.games/baghchal/how-to-play): exact graph, optional single captures from the first tiger turn, no-move outcomes, and its explicit third-position/400-turn draw policy. We use these termination conventions, including side to move in the repetition key and resetting repetition after captures.
- [Nepal Med rule sheet](https://nepalmed.de/wp-content/uploads/2024/11/Bagh-Chal-Anleitung-eng-v2.pdf): corroborates no chain jumps and no returning captured goats, but uses four captures as its usual target. That target is not our default.

The sources differ on repetition: Lemery restricts consecutive back-and-forth moves and describes repeated move sequences; other versions forbid revisiting positions. Do not add those restrictions to this preset. Here, repeating a position is legal until its third occurrence in the movement phase causes a draw. The 400-turn cap counts individual player actions, not pairs of turns.

## Engine contract

`rules.ts` holds versioned constants and shared help. `board.ts` defines 25 points with 56 undirected edges. Drawings and legal movement use the same graph; diagonal edges only exist between even-parity intersections.

`engine.ts` is pure. Placement increments a lifetime placed counter, independent of captures. The twentieth placement passes to tigers; goats can move on their following turn. A capture removes exactly the midpoint goat and always passes the turn.

After an action, first check five captures, then whether the next side has any action, then repetition and turn-limit draws. Four trapped tigers are a goat win on the tiger turn; no goat action is a tiger win on the goat turn. A trapped tiger can become mobile again. Terminal games reject further moves.

## Draft UI and follow-up

The board uses labelled T/G pieces, 44-point buttons, coordinates, selection, legal step/place and capture markers, counters, role-specific tips, last-action text, and a collapsible beginner guide. Quitting requires an in-app confirmation and does not award a winner. No undo is offered.

Owner playtest: confirm the placement-to-movement teaching is clear and tune the solo difficulty from actual play. Phone touch and large-font layout need physical-device testing. Alternate targets and repetition policies should be separate named configurations.

## Computer opponent

`computer.ts` uses the same legal-move and transition functions as human play. It has no hidden information or rule exceptions. It supports either side in both placement and movement phases, including wins and the preset's draws.

- Easy: 50% random legal moves; otherwise one-action lookahead (300-node cap).
- Medium: iterative minimax through two actions (1,600-node cap).
- Hard: iterative minimax up to four actions (8,000-node cap), retaining the last fully completed depth when budget runs out.

Alpha-beta pruning and move ordering reduce work. Evaluation rewards tiger captures, mobility, central access and possible captures, and penalizes trapped tigers; goats minimize the same score. Terminal wins/losses dominate the heuristic. Tied best root moves are randomized, with injectable randomness for deterministic tests. Hard is a bounded heuristic opponent, not a solved/perfect player. No transposition cache is used because repetition history changes outcomes.

The search yields every 64 evaluated child positions to keep the UI responsive. A short opening delay makes turn changes visible. Focus-scoped cancellation stops pending or in-progress thinking on navigation, exit confirmation, restart, and unmount; state identity checks reject stale results. The board is locked on computer turns, paused exit confirmation, and after results. Computer moves are labelled in the last-action text. Cancelling exit resumes thinking; a failed search offers retry. Native-device performance still needs owner testing.
