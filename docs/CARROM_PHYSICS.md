# Carrom physics and controls

## Current engine

Planck 1.5.1 replaces the original hand-written pairwise impulse loop. [Planck](https://github.com/piqnt/planck.js) is a JavaScript/TypeScript implementation of Box2D, licensed MIT. Its core runs independently of rendering. [Box2D's simulation documentation](https://box2d.org/documentation/md_simulation.html) explains contact impulses, restitution, damping and continuous collision. [Matter.js](https://github.com/liabru/matter-js) was also reviewed; Planck was selected for circle bodies and its Box2D contact/continuous-collision machinery. This is an integration, not copied proprietary pool-game code.

`src/games/carrom/physics.ts` owns a zero-gravity world for each shot. Coins and striker are circular bodies; cushions are static edges. Bodies use bullet mode and 1/240-second fixed steps. The frame loop accumulates elapsed time, producing identical simulation results at ordinary 30/60/120-Hz render rates. Background gaps are capped at 100 ms. No arbitrary 15-second shot cutoff remains.

`src/components/CarromPieces.tsx` owns the visible shot. The striker draws back along the locked aim, then snaps to the launch point before the first physics step. Live positions interpolate between fixed steps, and Planck contact impulses trigger brief marks at significant piece and cushion impacts. Each captured piece shrinks and fades toward the pocket centre. A shot settles once the physics is at rest and the last pocket drop has finished. Scoring uses the exact physics snapshot.

## Tunable approximations

- The 1,000-unit drawing maps to a one-metre simulation board, a numerical scale rather than a measured physical board.
- Piece mass is 1; striker mass is 2.8. Collision impulses account for these relative masses and impact direction.
- Restitution is 0.85 between pieces and 0.8 against cushions. Contacts lose energy.
- Constant sliding deceleration is 0.17 m/s²; contact friction is zero. This approximates board drag separately from piece contact.
- Planck's global velocity threshold is reduced to 0.01 m/s for tabletop-speed rebounds. Any future Planck worlds share that setting.
- Pocket capture uses a centre-distance check, radius 0.031 m, followed by body removal. The visible drop starts at the captured position after removal.
- Rotation is fixed. No spin, rolling/sliding transitions, board powder variation, or calibrated material measurements are claimed. Carrom discs slide; copying pool ball spin parameters would not make this model realistic.

Tests check head-on and glancing hits, follow-through, energy loss, maximum launch speed, friction, cushions, pockets, frame-rate equivalence and rack settling. These validate implementation behaviour, not real-world accuracy. Next calibration should compare known shots: straight free-slide distance, cushion rebound distance, and a thin cut toward a pocket, on both a real phone and a real board if available.

## Power repair

The default input now uses `CarromBoardControls`: a 52-point hit area around the striker, a 7-point movement threshold to distinguish baseline sliding from pulling, and pull projection opposite the locked aim (100 points for full power). Board aiming and positioning use the inner board width. Power appears as a ring and percentage near the striker. Returning to the origin or responder termination cancels. The optional Button controls panel includes the separate `CarromPower` bar.

Direct-control browser verification: slid the striker along the bottom line, tapped the rack to aim diagonally, pulled back from the striker and released, then observed rack breakup, rest, and turn transfer. Pure control tests cover pull direction, cancellation, placement orientation and gesture classification. Native touch testing remains outstanding.

The original handler used target-relative `locationY`, so power depended on the grab position and could conflict with scrolling. `CarromPower` now owns a stable [PanResponder](https://reactnative.dev/docs/panresponder), claims the gesture, blocks scrolling takeover and browser touch scrolling, and uses accumulated downward distance. A 120-point pull gives full power wherever the gesture begins; returning to the origin cancels. Termination cancels without firing. Button power/shoot remains available. The board's inner width is used for aim conversion, excluding its border.

Desktop browser verification: a 115-point pull registered 96%, released to fire, and settled the rack into the next player's turn. Native touch testing is still needed.
