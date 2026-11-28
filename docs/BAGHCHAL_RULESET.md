# Baghchal — nepali-baghchal-v1

Reviewed 2026-11-28. Local two-player, shared-board draft; no bot, accounts, wagers, or network. Player names identify roles; rematches can swap roles. The in-game beginner guide and catalog share the same instruction data.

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

Owner playtest: confirm the placement-to-movement teaching is clear, then decide whether solo computer play is a separate next milestone. Phone touch and large-font layout need physical-device testing. Alternate targets and repetition policies should be separate named configurations.
