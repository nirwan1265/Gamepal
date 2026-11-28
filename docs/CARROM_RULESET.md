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

Planck/Box2D circular collisions, heavier striker, cushion restitution, sliding drag, corner pocket detection, and collision-free centre respots. Elapsed time drives fixed 1/240-second steps until rest. Power uses pull distance from the grab point. See [physics and calibration notes](./CARROM_PHYSICS.md). Basic board drawing follows the owner's reference. No spin, networking, payments, accounts, or persistent match scores. Physical-device touch and performance tuning remain necessary.


## Solo practice and contact preview — 2026-11-28

Choose Easy/Medium/Hard, White or Black, and two or four seats. The human occupies seat 0 (White) or 1 (Black). In doubles the opposite same-colour seat is a computer partner. Local two/four-player play remains available, and White still breaks.

Computers use public board positions and the same `launch` → Planck physics → `settle` path as humans, including protected baseline/arrow restrictions, queen eligibility/cover, fouls, due pieces, extra shots, and victory. Easy randomly picks among plausible candidates with aim/power error. Medium ranks ghost-ball pocket approaches for alignment, distance, obstructions and queen eligibility, with cushion fallback. Hard tests at most twelve candidates (direct shots, stronger power and sampled banks) in the existing physics engine, valuing own pockets/queen cover and penalizing fouls, opponent pockets and premature finishes. Search yields between trials and is cancellable. Difficulty is heuristic and not a guarantee that Hard always wins; search/phone calibration remains future work.

Bot controls are locked; the selected aim/power is briefly previewed before shooting. Timers stop on exit confirmation or navigation. Leaving during an animated shot cancels that uncommitted shot and retains the last settled board. A search/physics error offers retry; a fully obstructed sampled baseline reports that it cannot find placement, without inventing a pass rule. Rematches and return to setup remain available.

The aim guide now stops at the first direct piece or cushion. On contact it draws a ghost striker circle and a short arrow along the line from the striker's contact centre to the goti's centre: the initial normal impulse direction. A cut shot therefore shows a different outgoing direction from the incoming aim. It ignores already-pocketed pieces, uses the same circle radii as collision detection, and marks protected aims red. It is a geometric initial-direction preview, not a prediction of final position, shot reach at low power, spin, later collisions, or bank paths.

Files: `src/games/carrom/computer.ts` contains strategies and bounded simulation evaluation; `aim.ts` contains pure contact geometry; `computer.test.ts` covers legal shots for all seats, simulation conservation, cancellation, a physics-resolved winning shot and direction geometry. `src/components/CarromAimGuide.tsx` draws the preview; `app/play/carrom.tsx` owns solo setup, scheduling and shared shot animation.
