# Football

`gamepal-football-v7` is Gamepal’s original enclosed street football preset. Open **Outdoor → Football → Play** for a solo match against the computer. Your studio character starts at centre forward. Each 7v7 team has six outfield players and an automatic keeper. Clothing and appearance have no effect on play.

## Match

- The pitch measures 66 × 40 game units, 50% more area than the previous 55 × 32 pitch. Goals, player contact distances and running speeds stay the same.
- Kickoff and free kicks show the full pitch. During play, the camera follows the ball in both directions and frames the goal as you aim. Controls stay fixed. Reduce Motion keeps the wide view.
- Both teams run out of the central tunnel before kickoff. Start playing immediately to skip the entrance. Reduce Motion also skips it.
- Attack the goal on the right. The yellow arrow and ring follow the player you control. Move, pass or shoot to start the clock.
- Win by reaching five goals or leading after 90 seconds of play. A tie at full time goes to golden goal. The clock stops during celebrations and restarts with the conceding team. Opening Settings or the quit dialog pauses play.
- Shots score between the posts and below the bar. Misses and balls hitting walls bounce back into play. The enclosed court has no throw-ins, corners, offside or penalty kicks.
- Your keeper moves, saves and distributes automatically. You can also pass or lob during a catch. Your teammates provide cover and run into space.
- Players on both teams block your path, including keepers. Steer around a challenge or pass to a teammate. A slide can win the ball without moving the other player.
- Completed matches count toward local stats and earn 25 stars for a win or 10 for a loss. Quitting early gives no result or reward.

## Formations

Open the gear in Football to choose **2-2-2**, **1-3-2**, **3-2-1** or **1-2-3**. The numbers count defenders, midfielders and attackers. Both sides start in 2-2-2 on first use. Your choice stays on this device and applies on replay. Switching during play changes running assignments without moving players or interrupting a pass. Red uses 2-2-2.

- The closest available presser closes down the ball. Other defenders mark separate attackers on the goal side or cover behind the press. A heavy touch invites a tackle.
- Midfielders offer passing lanes when a defender has possession. Attackers make runs beyond midfield into space. Teammates reassess space and passing lanes every 0.22 seconds.
- You control your team's outfield ball carrier. Computer carriers look for a free teammate, lead a runner or lob over a blocked lane. When the way forward closes they can pass back to rebuild.

## Controls

The stick starts on the right, with the actions on the left. Main **Settings → Joystick position** switches sides for all three sports.

| Web key | With the ball | Defending |
| --- | --- | --- |
| Arrows | Move, steer a pass or aim a shot | Move |
| W | Hold to sprint | Hold to sprint |
| S | Tap to pass, double-tap for a ground through ball | Switch to another nearby player |
| A | Tap to lob, double-tap for a lofted through ball | Slide tackle toward the ball |
| D | Tap or hold and release to shoot | Tap for a short standing tackle |

The dotted ring shows the short pass target. Aim toward your own keeper and tap Pass or Lob for a back-pass. Control transfers to your receiving teammate. Pass or lob again to distribute from goal, or wait for the automatic clearance. Sprint in bursts so stamina can refill. A missed tackle leaves a short recovery window.

The first tap kicks immediately. Tap the same button again within 0.26 seconds while the pass is still travelling to send it ahead of the same runner. A dotted ring marks the target. The receiver chases the ball and opponents can intercept it. Back-passes to the keeper stay at the keeper's feet.

Longer passes lead the runner farther. The intended lead caps at 5.5 units on the ground and 7 for a lob. At Passing 50, the kick adds 0.8–2.5 units of excess length and can drift up to 1.85 units sideways before the pitch boundaries apply. Training reduces these errors and gives runners more time to turn. At 100 the extra error disappears. Defenders can still beat the runner.

Tap Shoot for a quick strike. Without directional input the shot favours the far post. Hold Shoot to slow play briefly and charge. Steer up or down to choose a corner and release to kick. The dotted guide shows the intended line. Longer shots have more error.

## Dribbling, tackles and training

Jog for short touches. Sprint to knock the ball farther ahead. Between touches the ball rolls under its own momentum. A defender can intercept a heavy touch immediately. Cutting at sprint speed carries the ball farther along your old line. Ease off Sprint before turning for closer control. A hard reversal can leave the ball loose.

Tap Tackle (D) for a short standing poke. Slide (A) commits feet first to a longer path and takes longer to recover. Both knock a low ball loose. Approach from the front or side.

**Free kicks.** Under Gamepal’s house rules, hitting an opponent before the ball or tackling them from behind stops play. The fouled player restarts from the contact spot. The match clock pauses and nearby players give the taker room. Aim and pass, lob or shoot directly. Movement alone leaves the ball in place. Red takes its kick automatically after a short pause.

**Dugouts.** The offender runs to the far stand, left for your side and right for Red. The first foul costs five seconds of seated playing time and each later foul costs ten. The countdown pauses at stoppages and carries through kickoff. Players run back onto the pitch through a clear sideline lane. A new match clears fouls.

**Football → Skills** uses the same stars as Volleyball with separate upgrades. Everyone starts at 50. Ball control shortens sprint touches, Passing improves through balls, Tackling extends boot reach, Pace raises sprint speed, Finishing reduces shot error and Stamina slows sprint drain. Upgrades apply to the player you control. Computer players keep baseline ratings.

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

`src/games/football/engine.ts` advances in fixed 1/120-second steps using a seeded random stream. Football and Volleyball share `src/games/playerContact.ts` to brake on contact and allow sideways movement. The screen translates touch and keyboard input into actions. The renderer shares the studio model, animation shader and sprite batching with Volleyball. The UI and artwork take inspiration from the owner's reference screenshots, [Street Futsal](https://play.google.com/store/apps/details?id=com.football.soccer.pro.league.score.star.Futsal) and [EA’s mobile controls guide](https://www.ea.com/news/gameplay-guide-button-controls?isLocalized=true). Gamepal defines the match length, goals, powers and controls above.
