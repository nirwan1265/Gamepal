# Football

`gamepal-football-v1` is Gamepal’s original enclosed street football preset. Open **Outdoor → Football → Play** for a solo match against the computer. Your studio character starts at centre forward. Each team has a keeper, two backs, a pivot, two wide players and a striker. Clothing and appearance have no effect on play.

## Match

- Attack the goal on the right. The yellow arrow and ring follow the player you control. Move, pass or shoot to start the clock.
- Win by reaching five goals or leading after 90 seconds of play. A tie at full time goes to golden goal. The clock stops during celebrations and restarts with the conceding team. Opening Settings or the quit dialog pauses play.
- Shots score between the posts and below the bar. Misses and balls hitting walls bounce back into play. The enclosed court has no throw-ins, corners, offside, fouls or penalties.
- Your keeper moves, saves and distributes automatically. You can also pass or lob during a catch. Your teammates provide cover and run into space.
- Completed matches count toward local stats and earn 25 stars for a win or 10 for a loss. Quitting early gives no result or reward.

## Controls

The stick starts on the right, with the actions on the left. Main **Settings → Joystick position** switches sides for all three sports.

| Web key | With the ball | Defending |
| --- | --- | --- |
| Arrows | Move, steer a pass or aim a shot | Move |
| A | Hold to sprint | Hold to sprint |
| S | Ground pass to a teammate | Switch to another nearby player |
| W | Lob into space | Hold to press the carrier |
| D | Tap or hold and release to shoot | Slide tackle toward the ball |

The dotted ring shows the short pass target. Control transfers to your receiving teammate. Sprint in bursts so stamina can refill. A missed tackle leaves a short recovery window.

Tap Shoot for a quick strike. Without directional input the shot favours the far post. Hold Shoot to slow play briefly and charge. Steer up or down to choose a corner and release to kick. The dotted guide shows the intended line. Longer shots have more error.

## Powers and kits

Choose a default in the Football shop, drag from Shoot to a power and release, or use keys 1–8. Special shots share seven seconds of cooldown. You can still shoot normally during that time.

| Key | Shot | Effect |
| --- | --- | --- |
| 1 | Normal | Straight drive with no cooldown |
| 2 | Fire | Faster strike with a flame trail |
| 3 | Banana | Bends around a defender toward the target |
| 4 | Magic | A decoy can trick the keeper into moving the wrong way |
| 5 | Frost | Freezes one of the two nearest opposing runners for a second |
| 6 | Drop | A high chip that dips under the bar |
| 7 | Shadow | Slips past outfield players but can still be saved |
| 8 | Thunder | A fast shot that swerves in both directions |

All shots and the Royal, Mint and Midnight kits are unlocked. Football gear saves separately from Volleyball spikes.

## Implementation

`src/games/football/engine.ts` advances in fixed 1/120-second steps using a seeded random stream. The screen translates touch and keyboard input into actions. The renderer shares the studio model, animation shader and sprite batching with Volleyball. The UI and artwork take inspiration from the owner's reference screenshots, [Street Futsal](https://play.google.com/store/apps/details?id=com.football.soccer.pro.league.score.star.Futsal) and [EA’s mobile controls guide](https://www.ea.com/news/gameplay-guide-button-controls?isLocalized=true). Gamepal defines the match length, goals, powers and controls above.
