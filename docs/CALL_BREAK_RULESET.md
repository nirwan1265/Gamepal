# Call Break ruleset

Ruleset ID: `nepali-call-break-v1`

This is Gamepal’s first named Call Break preset. It uses the four-player clockwise rules described by Nepali Games. Pagat’s related Call Bridge description is useful background but differs on direction and some table customs.

## Setup and calls

- Exactly four players use one 52-card deck without jokers.
- A random dealer deals 13 cards to every player. The player clockwise from the dealer calls and leads first.
- Calls are private integers from 1 through 8.
- Spades are permanent trumps.

## Legal play

1. Follow the led suit when possible.
2. If no trump has entered the trick, beat the current highest led-suit card when possible.
3. When void in the led suit and no trump has entered, play a spade when possible.
4. When void in the led suit after a spade has entered, overtrump when possible.
5. If the hand cannot meet the applicable beating or overtrumping requirement, any card is legal.

The highest spade wins a trick. Without a spade, the highest card of the led suit wins. The winner leads the next trick.

## Score and match

- A player who makes the call scores the call plus `0.1` per overtrick.
- A player who misses the call scores the negative value of the call.
- Dealer rotates after each deal. A match lasts five deals and the highest total wins; tied totals share the win.
- The final screen shows each player’s points for deals 1–5 and their match total in the Points by deal table.

## Optional play-chip stake

Set the play chips per point before the first deal. A rate of zero leaves the match points-only. After deal five, the results table shows the table average, the rate, each player's signed point difference from the average, and net chips. The calculation is `(final points − table average) × chips per point`. A score equal to the average settles at zero. Higher scores receive chips and lower scores pay chips, so the table's net is zero.

This optional Gamepal house rule follows the table-average settlement in the [Nepal Tools Call Break calculator](https://jameskulu.com.np/tools/games/call-break-calculator/). The rate stays fixed through all five deals in solo and local play. The ledger uses virtual chips and retains the precision of fractional points and chip rates.

## Interface-only controls

The landscape hand shows all 13 cards without scrolling. Each card has a 44-by-56-point touch target. A second row appears on narrower phones. Drag within the hand to reorder cards, or use Sort by suit. During a trick, tap a legal card or drag it to the felt. The deal button randomizes the dealer, deck, and hands.

Sources: [Nepali Games rules](https://nepali.games/call-break/how-to-play), [Nepali Games scoring](https://nepali.games/tools/call-break-score/how-to-play), and [Pagat: Call Bridge](https://www.pagat.com/auctionwhist/call_bridge.html).

## Solo opponents and implementation handoff

Solo mode is one human against three computers at Easy, Medium or Hard. Local four-player pass-and-play remains available. All five deals, dealer rotation, calls, trick legality and decimal scoring use the same preset.

`src/games/callbreak/table.ts` contains pure validated bid/play transitions, completed public trick history and settlement. `computer.ts` receives only its own hand, public calls/trick counts, current trick and completed tricks. Other hands never enter the observation. Easy uses noisy call estimates and random legal cards. Medium estimates calls from honors and uses high leads/cheap winning cards. Hard adds trump length and void potential to calls, tracks public high cards and demonstrated suit shortages, favors established winners and saves trump when it cannot win. These are heuristic practice levels, not search-based or guaranteed optimal opponents.

`app/play/call-break.tsx` schedules automatic actions 700 ms apart, cancels pending turns on navigation/exit, hides computer hands, offers retry/end controls, and displays current/last tricks for learning. The same validated actions serve human and computer players. Calls become public after submission, matching the existing interface; unsubmitted calls are not exposed.

Tests in `computer.test.ts` complete five-deal matches at every difficulty and check legal play, 52-card conservation, 13 trick winners per deal, cumulative scores, hidden-hand independence, forbidden actions and public-information tactics. Physical-phone pacing and strength calibration remain outstanding. No multiplayer networking, accounts or alternate rules added.
