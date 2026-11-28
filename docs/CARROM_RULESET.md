# Carrom — owner-carrom-v2

Research: [Nepali Games carrom guide](https://nepali.games/carrom/how-to-play), checked 2026-11-27. The previously linked federation page was unavailable. This is a documented local single-board preset, not a full tournament-laws implementation.

Two players sit opposite. Four players alternate teams, partners opposite. White breaks. Nine pieces per colour and one queen are racked centrally. Own pockets retain the turn; opponent pockets count for that side and end the turn. Queen eligibility requires an own piece pocketed on an earlier shot; cover with an own piece on the same or next shot, otherwise return her. A striker foul returns own pieces pocketed on that shot plus one due. Unpaid dues carry forward. Clearing your colour after queen cover wins; clearing it before cover loses. Pocketing the opponent's last piece loses. Normal points count remaining opponent pieces, plus three when the winner covered the queen.

Explicit simplifications: one board rather than a multi-board match; every striker foul ends the turn; missed breaks pass without retry; geometric alternating-colour rack rather than tournament Y arrangement. Early-last-piece loss awards three; opponent-last loss awards remaining own pieces plus three. These choices are shown/documented for later owner review.

## Protected baseline and arrows

The owner requested indirect-only hits on pieces at their side's markings. [IPSF's published event rules, item 2](https://sites.google.com/view/ipsf-2026-coppell/General-guidelines/carrom-rules) describe the corresponding baseline/arrow restriction and allow a cushion or another piece first. This is a named house preset, not a claim that every tournament uses it. The [All India Carrom Federation laws](https://www.indiancarrom.co.in/laws-of-carrom/) also describe arrow markings and restrictions on striker placement/body position; those are distinct from this coin-contact rule.

`CARROM_RULES` in `src/games/carrom/board.ts` defines `owner-carrom-v2`. Relative to the current seat, pieces touching or behind the inner baseline, or touching either of the two near corner arrow shafts, are protected. Piece radius counts when deciding whether it touches a line; opposite-side arrows are not this player's protected arrows. Four-seat and opposite-seat singles use the same rotated geometry as the artwork.

The app blocks an aim whose first straight-line contact is a protected piece, outlines that piece and asks for a new aim. A cushion or unprotected piece first is allowed, including subsequent chain collisions. This pre-shot guard is an explicit app adaptation: it does not invent a foul payment, simulate an illegal stroke, or consume the turn. It checks aim regardless of whether the chosen power could reach the piece. The decorative curls are not additional protected areas. Baseline-circle placement rules remain simplified as in v1.

## Controls and simulation

Primary controls live on the board: slide the striker along the baseline (or touch another spot on the line), tap/drag elsewhere to aim, then grab the striker and pull backward from its aim line. Release to shoot; return to the grab point to cancel. A growing ring and percentage show power. A movement along the baseline is interpreted as placement; a movement across it starts the pull, with power measured opposite the locked aim. This distinction can make very shallow-angle pulls awkward; precision controls remain available.

The collapsed “Precision / button controls” panel retains baseline buttons, semicircle fine-aim indicator, quarter-degree arrows, separate power bar and power/shoot buttons. Placement rejects overlapping pieces; controls lock while pieces move.

A compact semicircle with 44-point arrow buttons now follows the striker on its inward side. Each tap adjusts by 0.25° and displays the angle. It hides during board drags/shots so it cannot take over a power pull. The board uses paired baseline lines, red end circles, four diagonal arrows/curls and a central star inspired by the owner's reference, with shared rule/drawing coordinates.

Planck/Box2D circular collisions, heavier striker, cushion restitution, sliding drag, corner pocket detection, and collision-free centre respots. Elapsed time drives fixed 1/240-second steps until rest. Power uses pull distance from the grab point. See [physics and calibration notes](./CARROM_PHYSICS.md). Basic board drawing follows the owner's reference. No spin, bots, networking, payments, accounts, or persistent match scores. Physical-device touch and performance tuning remain necessary.
