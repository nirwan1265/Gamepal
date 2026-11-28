# Carrom — gamepal-carrom-v1

Research: [Nepali Games carrom guide](https://nepali.games/carrom/how-to-play), checked 2026-11-27. The previously linked federation page was unavailable. This is a documented local single-board preset, not a full tournament-laws implementation.

Two players sit opposite. Four players alternate teams, partners opposite. White breaks. Nine pieces per colour and one queen are racked centrally. Own pockets retain the turn; opponent pockets count for that side and end the turn. Queen eligibility requires an own piece pocketed on an earlier shot; cover with an own piece on the same or next shot, otherwise return her. A striker foul returns own pieces pocketed on that shot plus one due. Unpaid dues carry forward. Clearing your colour after queen cover wins; clearing it before cover loses. Pocketing the opponent's last piece loses. Normal points count remaining opponent pieces, plus three when the winner covered the queen.

Explicit simplifications: one board rather than a multi-board match; every striker foul ends the turn; missed breaks pass without retry; geometric alternating-colour rack rather than tournament Y arrangement. Early-last-piece loss awards three; opponent-last loss awards remaining own pieces plus three. These choices are shown/documented for later owner review.

## Controls and simulation

Baseline position buttons; tap/drag aiming; semicircle indicator and quarter-degree arrows; downward power pull and release, with return-to-top cancellation. Power buttons and Shoot provide alternatives. Aim remains locked during the power gesture. Placement rejects overlapping pieces; controls lock while pieces move.

Planck/Box2D circular collisions, heavier striker, cushion restitution, sliding drag, corner pocket detection, and collision-free centre respots. Elapsed time drives fixed 1/240-second steps until rest. Power uses pull distance from the grab point. See [physics and calibration notes](./CARROM_PHYSICS.md). Basic board drawing follows the owner's reference. No spin, bots, networking, payments, accounts, or persistent match scores. Physical-device touch and performance tuning remain necessary.
