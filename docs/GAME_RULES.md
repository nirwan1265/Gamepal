# Game rules research

[Kathmandu Dash](../src/games/run/engine.ts) is a local Gamepal trial using house preset `kathmandu-dash-v2`. The [route](../src/games/run/route.ts) reverses automatically at Jamal and Swayambhu. Swipe left or right to dodge shoppers and porters, up to jump pottery or baskets, down to slide under garlands or a carried goat. Arrow keys and WASD work too. Three lanes narrow to two beyond Sukra Path. One collision ends the run. Distance and clear counts reset on retry. Speed starts at 23 km/h (6.4 m/s) and rises steadily to 36 km/h (10 m/s) at three minutes. Each new obstacle starts about 4.6–5.4 seconds away at first and 3.05–3.85 seconds away at top speed. Corners and lane changes can add extra time.

[New Skate Park](../src/games/skate/engine.ts) (formerly Monkey Skate Park) uses the original Gamepal house preset `monkey-jam-v5`. Free skate is untimed. The solo Jam gives you 60 seconds to reach 2,500 points and saves your best Jam score on the current profile. Trick points and time on a rail or manual build a combo. Multiply the rounded base by the number of distinct moves. Each repeat within that combo earns 25 percentage points less, down to 25%. Landing a first ollie plus kickflip earns (60 + 150) × 2 = 420. Roll for 0.28 seconds to bank the combo. A revert within 200 ms of a vert landing extends the window by 0.35 seconds. The [four-button controls](../src/games/skate/controls.ts) retain released directions for 120 ms and allow 250 ms for paired manual inputs. Tap Flip again within 260 ms for the next bigger flip, up to a triple; the second flip of one jump is a late flip. Tap then hold Grab for a second set of grabs. On a rail the Manual and Grab buttons become Grind and Slide, in a manual Grab becomes Trick, and riding up to the edge of a bowl Manual becomes Lip (then Stall, Plant and Drop). The back wall can also be ridden along (Wallride, then Jump for a Wallie) or planted with ↓ (Wall Plant). All of it is in [tricks.ts](../src/games/skate/tricks.ts). A held grab scores after 80 ms. Rail landings select the grind from the current direction and give 150 ms to start balancing. An airborne rebound against the marked back wall below 4 m with a sufficient approach angle adds 450 base points. A bail loses the open combo. At time, grounded points count and airborne points are lost. [Tests](../src/games/skate/engine.test.ts) cover scoring, balance, travel and landing.

[Skate specials](../src/games/skate/specials.ts) use one button, SPECIAL, beside the other four (Space on a keyboard). It fills by 1% per 30 banked points and lights at 100%. It stays lit until a bail or a complete drain; after four seconds of just rolling it loses five percentage points per second. What you are doing picks the kind and the stick picks which one. There is no height rule: pressing it on the ground or in the air lifts the rider exactly as high as the trick needs (owner decision, 31 December 2026). In the air the button reads AGAIN for 400 ms and turns the trick into the bigger one. Each repeat of a special within a run pays 25 percentage points less, down to 25%.

| Stick | In the air or rolling, then AGAIN | On a rail | In a manual |
| --- | --- | --- | --- |
| rest | Indy Backflip › Kickflip Backflip | Darkslide | Handstand Manual |
| ↑ | Indy Frontflip › Kickflip Superman | Hang Ten Nosegrind | One Foot Nose Manual |
| ↓ | Weddle Backflip › Coffin | Crail Slide | Rusty Slide Manual |
| ← | McTwist › Kickflip McTwist › 360 Varial McTwist | Hurricane | Handstand Manual |
| → | FS 540 › The 900 | Fandangle | Handstand Manual |
| ↖ | Christ Air › Racket Air | Fingerflip Crooks | One Foot Nose Manual |
| ↗ | Misty Flip › Pizza Guy | Ho-Ho | One Foot Nose Manual |
| ↙ | Ghetto Bird › Hardflip Late Flip › Nollie Flip Underflip | One Foot Smith | Rusty Slide Manual |
| ↘ | Quad Heelflip › Casper Flip 360 Flip | Heelflip Darkslide | Rusty Slide Manual |

On the edge of a bowl it is always Hardflip Nose Pick. Special grinds, manuals and stalls are 40–90% harder to balance. Skitching is not in the game because no vehicles enter the park. Names of real skaters from other games' specials are not used. Every trick's look is in [pose.ts](../src/games/skate/pose.ts). [Special tests](../src/games/skate/specials.test.ts) and [trick tests](../src/games/skate/tricks.test.ts) perform every one.


[Soltini practice slots](../src/casino/round.ts) use the house option `soltini-cross-lines-v2`. All cabinets start on the center row. **Lines** can enable the cabinet’s full row set with or without two diagonals. The total is the stake per line times the active line count, a [common multi-line convention](https://www.kingcasino.com/blog/how-to-play-multi-line-slot-machines/). From the left, rows need two matches and diagonals need three. Diagonals reverse at the opposite edge on wider cabinets. Each line pays its longest run. Returns of 2×, 8×, 25× and 75× for 2–5 matches apply independently to each winning line’s stake. The Lotus wild substitutes on either path.

[Rosie Darts](ROSIE.md#darts) follows the [Nepal Darts Association board specification](https://nepaldarts.wordpress.com/dartboard/), [WDF rules and measurements](https://site.dartswdf.com/wp-content/uploads/2020/05/2018-02-28_WDF_Playing_and_Tournament_Rules_rev20.pdf) and [PDC 501 overview](https://www.pdc.tv/play-darts/rules-of-darts). The nine-dart high-score game, player order, four-player option, swipe calibration and dart attributes are local arcade choices.

[Rosie Snooker & Pool](ROSIE.md) at the Jamal arch uses two single-frame house presets. The references are the [WPA rules for eight ball](https://wpapool.com/wp-content/uploads/2024/01/WPA_New_Rules_01MAR2016-fixed-spelling.pdf#page=9) and the [WPBSA rules for snooker](https://www.wpbsa.com/rules/). The linked preset notes describe the simplified break, fouls, colour selection and tie procedure.

[Soltini Casino](../src/casino/floor.ts) is a local practice floor at the Soltini entrance on Durbar Marg. Solo casino games require play chips. The [local exchange](../src/casino/exchange.ts) converts one in-game cash into 10,000 chips or one coin into one chip. Returning chips incurs a 1% fee. Returns can credit cash or coins. Fractional proceeds accumulate separately for each currency until a whole unit can move into the wallet. Balances persist between visits. Complimentary drinks and the nine Chautari card games remain separate. Nothing has real-world value.

[Soltini house rules](../src/casino/round.ts) (`soltini-arcade-v1`) are simplified arcade variants designed for this floor. Stakes are 5, 10, 25 or 50. Each roulette pick keeps its own stake. Tapping the same denomination again clears that pick and a new denomination replaces it. Displayed returns include the stake. Leaving an unfinished round forfeits the amount in play. Blackjack wins pay even money. Both baccarat hands independently draw once on five or less. The poker tables compare hands against one dealer, with staged raise decisions in Ultimate Hold’em. Craps offers the pass line. [Machine layouts](../src/casino/floor.ts) specify the active rows and symbols for each original slot theme. [Round tests](../src/casino/casino.test.ts) cover scoring and settlement.

[Nepville](../src/nepville/farm.ts) is an original farming game, reached by the bus from Chautari or Kathmandu, or from Places. All of its rules are our own house rules and nothing has real-world value. Timers use the device clock, including time away.

- **Growing.** Put down a soil bed, sow a seed, then water it: nothing grows without water. [Crops](../src/nepville/crops.ts) that take more than four minutes stop halfway and need a second watering. There are 42 crops and 12 fruit trees. A bed or a tree gives two of its crop; a tree has to be watered again for each lot of fruit.
- **Water.** The well fills by itself, one water every 10 seconds up to 15. Tap it to collect. You can carry 10, and each water tank holds 30 more.
- **Animals.** [Homes](../src/nepville/homes.ts) hold a few animals each: 4 hens, 2 cows, 3 goats, 3 ducks, 3 bees, 2 pigs, 2 buffaloes, 3 sheep, 2 yaks. Each animal eats one crop and then gives one thing. Pigs dig up mushrooms.
- **Mills and food.** [Seven mills and eleven food stations](../src/nepville/stations.ts) stand on the farm, from the water mill to the momo station. Each makes up to three things in a row. A dish always sells for more than what goes into it.
- **Storage.** Crops and fruit go in the silo, everything else in the barn. When one is full, nothing more can be collected into it. Both can grow to size 12.
- **Orders.** Three neighbours at a time pay half as much again as the market. A turned-down order is replaced after 90 seconds.
- **Levels and land.** Picking, collecting, cooking, orders and building give XP. Level L needs 20 × (L − 1) × (L + 3) XP. Levels open crops, homes, stations and more beds. The [land](../src/nepville/grid.ts) is 25 squares; four are yours at the start, and the grey ones each need a level and then coins, next to land you have. Farm XP also counts toward the profile level. Riverside fishing opens at level 10: walk to the bank and tap the water.
- **Looks.** The house has six styles, the barn three, the silo five and the water tank four, with 25 fences and 13 decorations.

Farms saved before this version are [moved over](../src/nepville/oldFarm.ts) with every crop, animal, good, fence and XP point. Pictures: [NEPVILLE_ART](NEPVILLE_ART.md).

[Chautari](../src/lounge/foothills.ts) starts on the gate landing. Turn around to face downhill. The bus stops beside the steps and returns to the tunnel through the open terraces. The market to the left has the [card houses](../src/lounge/village.ts), board games, Chiya Pasal, clothing and shoe shops, rentals, police and a health centre. The homes to the right have Carrom, table tennis, football, volleyball, street games and Bishnu Baba. Tap Play at a game or walk through its doorway. Jewellery is on Durbar Marg in Kathmandu.

The old [highland trails](../src/lounge/highlands.ts) are no longer part of this village. Horse riding and the [fishing pier](../src/lounge/fishing.ts) are retained for future use in Pokhara and are unavailable in Chautari.

[Highland Gallop](../src/lounge/gallop.ts) is an original local arcade sprint, preset `highland-gallop-v1`. The player runs 98 metres at 7 m/s after a three-second countdown. Press Jump or Space before each of five rails. Each jump lasts one second and must clear 0.65 m when crossing the rail. A miss adds 0.85 seconds. Two computer riders finish in 14.70 and 15.55 seconds. The best time is saved on the device, separate from the wallet and catalog results.

Chautari’s [street challenges](../src/lounge/challenges.ts) use the Gamepal house preset `chautari-street-v2`. The following short targets and controls are local arcade design choices. They do not define traditional rules or affect the seventeen catalog games.

- Dandi Biyo gives one first-person toss and one strike. Flick up to launch, then flick up when the falling biyo crosses the center mark. A harder, off-center launch spins faster and raises the distance ceiling. Strike speed and timing determine distance. Catches and misses score zero. Beat 4.5 m solo or select two players and pass the device after the first result. The longest uncaught hit wins.
- Guchha gives one rightward flick from 4.75 m away from the circle center. Knock at least two other marbles outside the chalk circle to win. The shooter never scores itself.
- In Chungi the player character automatically juggles the tire-strip bundle. Swipe or drag across a translucent ring to score one kick. Each hit moves the target and gradually reduces its size and lifetime. A missed deadline ends the run. Beat ten kicks to win.

Matching the target ties. The record board stores the best result on this device, including both players’ distances, independently of the wallet and match statistics. The new preset has its own scores so previous records remain separate.

Bikes ([rules](../src/vehicles/garage.ts)) come from [Pangra Cycles](PAHIRAN.md#pangra-cycles) in Chautari and the faster [Phatphate](PAHIRAN.md#phatphate) in Ason. A rental lasts six real hours, including time away; one bicycle and one motorbike may be rented at once. A bought bike stays in the wallet for good, and you can own as many as you like. Tap the bike button in any world to ride or walk. Hold it to change bike, rent, or end a rental early without a refund. Buying is only at the shop that sells the bike. Play coins have no real-world value.

The [Fishing pier](../src/lounge/fishing.ts) uses the local arcade preset `chautari-pier-v2`. Five play coins buy five minutes of rod fishing. Flick upward to aim by direction and swipe length. The bait takes 180 ms to land. Aim at the center of a bubbling patch before it fades. A glancing cast can miss. Silver fish appear for three seconds and pay five play coins. Gold fish appear for one second and pay 25. Flick down within 1.3 seconds of a bite to collect. Casts are five seconds apart, including misses. The [wallet](../src/arcade/shop.ts) saves the session, cooldown and catches. Time runs while away. An unfinished v1 cast is refunded on migration.

Spear fishing is free. Tap fish for 60 seconds with 420 ms between thrusts. Silver, orange, purple and rare gold fish award 1, 3, 5 and 10 points respectively. These are illustrated arcade fish. Spear points do not affect the wallet. Each tier has four collectible varieties. Successful reels and spear hits unlock the matching fish in Profile → Fish. Only active legacy rod sessions have recoverable counts.

All nine card games share [Gamepal’s deck preparation and pickup procedure](./DECK_PREPARATION.md).

Football uses [Gamepal’s 7v7 street preset](./FOOTBALL_RULESET.md) with automatic saves, keeper runs and manual distribution, four formations, through balls, first-time finishes, corners, free kicks, penalties, timed suspensions, throw-ins, end-board rebounds, shot powers and golden goal. The goal proportions use the [FA small-sided playing area guide](https://www.thefa.com/football-rules-governance/lawsandrules/laws/football-5-5/law-1---the-playing-area) as a reference.

The footwork draws on [ActiveSG’s dribbling guide](https://www.activesgcircle.gov.sg/learn/football/how-to-dribble-in-football?tab=training_method) and [Howcast’s stepover demonstration](https://www.youtube.com/watch?v=cME8ZKE983U). Glove contact and deflections draw on [England Football’s saving techniques](https://learn.englandfootball.com/articles-and-resources/coaching/resources/2023/Different-saving-actions-for-goalkeepers?q=Goalkeeping). The control gestures, timing, passing assist and catch distances are Gamepal design choices.

Table Tennis uses the [Gamepal arcade singles preset](./TABLE_TENNIS_RULESET.md) with alternating service every two points.

Volleyball uses the original [Gamepal 3v3 and 2v2 house preset](./VOLLEYBALL_RULESET.md) for local matches to 5, 10, 15 or 25, practice drills and knockout tournaments.

29 supports four-seat local play and solo with a computer partner. Its two-part deal, auction, hidden trump and team scoring follow the [Nepali Games guide](https://nepali.games/29/how-to-play). See [TWENTY_NINE_RULESET.md](./TWENTY_NINE_RULESET.md) for the named preset and variants.

Chess supports two-player local play and three offline computer levels. The [Chess preset](./CHESS_RULESET.md) documents the [FIDE move rules](https://handbook.fide.com/chapter/e012023) and Gamepal’s automatic draw policy for casual play.

Dhumbal/Jhyap and Joot Paati/Jutpatti support local play and solo Easy/Medium/Hard computer opponents. Named defaults and sources: [draw-and-pair presets](./DRAW_PAIR_RULESETS.md), [Dhumbal rules](https://nepali.games/dhumbal/how-to-play), [Jutpatti rules](https://nepali.games/jutpatti/how-to-play).

This is the product team’s rules inventory, not a claim that every Nepali household plays identically. Rules were researched on 2026-11-26 and condensed into `src/data/games.ts` for the app.

## Source map

| Game | Working interpretation | Sources | Confidence / open question |
| --- | --- | --- | --- |
| Marriage | Nepali 21-card rummy with three decks, hidden tiplu/maal, pure combinations, optional dublee route, and maal settlement. | [Nepali Games](https://nepali.games/marriage/how-to-play), [Pagat overview](https://www.pagat.com/rummy/marriage.html), [Bhoos video](https://www.youtube.com/watch?v=MKRTnP4z6o4) | High on the core loop; low on a universal scoring table because house rules vary. |
| Flash / Faras | Nepal’s name for Teen Patti / three-card brag: three cards, blind or seen betting, and six ranked hand types. | [Teen Patti rules](https://nepali.games/teen-patti/how-to-play), [Pagat](https://www.pagat.com/vying/teen_patti.html) | High on the core rules. The app supports the owner’s theoretical 2–17 range; 3–6 is the recommended table size. |
| Kitti / Kity | Nine cards arranged strongest-first as three hands; win two comparisons in succession or carry the pot. | [Nepali Games](https://nepali.games/kitti/how-to-play), [Pagat](https://www.pagat.com/partition/kitti.html) | High on the core loop; Salami and special-hand variants remain optional. |
| Call Break | Four-player trick game: 13 cards each, private calls, permanent spade trump, forced following/beating/trumping, and five-deal decimal scoring. | [Nepali Games rules](https://nepali.games/call-break/how-to-play), [Nepali Games scoring](https://nepali.games/tools/call-break-score/how-to-play), [Pagat: Call Bridge](https://www.pagat.com/auctionwhist/call_bridge.html) | High for the named Nepali preset. Some Call Bridge tables play counter-clockwise or score differently. |
| Joker | Owner-confirmed four-player Old Maid / Black Peter variant: deal 52 cards plus a joker, discard equal-rank pairs, draw clockwise from the next nonempty hand, and leave the final joker holder as loser. | [Pagat: Old Maid](https://www.pagat.com/passing/oldmaid.html), product owner descriptions on 2026-11-26 and 2026-11-27 | High for the owner-approved local preset. Shuffle/switch controls affect presentation only, never ownership or outcome. |
| In Between | Two post cards and a wager/prediction on whether the third rank lies strictly between. | [Nepali Games](https://nepali.games/in-between/how-to-play), [Pagat](https://www.pagat.com/banking/ace_of_spades.html) | High on the loop; post-hit and ace rules vary. |
| Ludo | Standard cross-and-circle race game. | [Masters Traditional Games](https://www.mastersofgames.com/rules/ludo-rules-instructions-guide.htm) | High; common mobile house rules still need product choices. |
| Carrom | Pocket assigned pieces with a striker and cover the queen. | [International Carrom Federation laws](https://www.carrom.co.uk/official-carrom-rules/) | High at a summary level; a complete simulation must follow a selected formal ruleset. |
| Baghchal | Four tigers vs. twenty goats on a connected 25-point board. | [Lemery Games rulebook](https://c.tabletopia.com/games/bagh-chal-the-ancient-game-of-nepal/rules/bagh-chal-rulebook/en), [Nepali Games](https://nepali.games/baghchal/how-to-play) | Playable solo or two-player preset; capture targets and repetition conventions vary. |
| Snakes & Ladders | Roll-and-move race with immediate snake and ladder transitions. | [Britannica](https://www.britannica.com/topic/snakes-and-ladders) | High; start and exact-finish rules vary. |

Marriage supports solo Easy/Medium/Hard computers as well as local play. The first playable Marriage preset is defined in [`MARRIAGE_RULESET.md`](./MARRIAGE_RULESET.md). Bhoos/Pagat is the default; MaalTrack is reserved for a separate future preset and must not be mixed into the same engine configuration.

In the default Marriage preset, opening groups qualify for maal before a discard on the player's first turn. Later qualification reveals maal after that turn's discard under the owner's house rule. Seven exact Dubli pairs qualify for maal. Under the owner’s house rule, the eighth pair laid down on your turn wins immediately without a final discard. When stock runs out, the latest discard stays face-up while the older discards are shuffled into stock above the Tiplu. [Pagat’s Marriage rules](https://www.pagat.com/rummy/marriage.html)

Gamepal extends the final same-rank group to four distinct suits as an owner-requested house rule. Maal jokers can take the missing suits. The published Bhoos guide describes a three-card trial. [Bhoos Marriage rules](https://bhoos.games/blog/learn-to-play-the-best-marriage-card-game/)

A natural Jhiplu–Tiplu–Poplu trio scores 15 when it was in a single pure opening run before the player saw maal. Otherwise it scores 10. Gamepal documents how it combines the opening and regular scoring tiers in the Marriage preset. [Play Marriage scoring tiers](https://playmarriage.app/rules/) [Pagat scoring table](https://www.pagat.com/rummy/marriage.html)

Flash supports solo Easy/Medium/Hard opponents and local pass-and-play. The first playable Flash preset is defined in [`FLASH_RULESET.md`](./FLASH_RULESET.md). “Blind” and “seen” here refer to whether a player has looked at their three-card hand.

In Gamepal, seeing any one card switches the player to seen. A side show with at least three active players compares only the requester and the previous bettor, with both seen. The previous bettor can decline and the requester loses ties. [Octro side-show rules](https://tpf2.octrocdn.com/learn-teen-patti/index.html), [Pagat tie rule](https://www.pagat.com/vying/teen_patti.html).

The first playable Kitti preset is defined in [`KITTI_RULESET.md`](./KITTI_RULESET.md). A “kitti” is an undecided deal where nobody wins two showings consecutively; its pot carries forward.

The first playable Call Break preset is defined in [`CALL_BREAK_RULESET.md`](./CALL_BREAK_RULESET.md). It follows Nepali Games’ clockwise forced-play rules and five-deal decimal scoring.

The optional play-chip stake settles final totals relative to the table average, as in the [Nepal Tools Call Break calculator](https://jameskulu.com.np/tools/games/call-break-calculator/).

The first playable Joker preset is defined in [`JOKER_RULESET.md`](./JOKER_RULESET.md). It is the owner’s four-player Old Maid-style game, not a generic game sharing the same name.

## Product rule

Carrom now has a playable 2/4-player local single-board preset in [`CARROM_RULESET.md`](./CARROM_RULESET.md), researched against [Nepali Games](https://nepali.games/carrom/how-to-play). Its simplified foul/break handling is explicitly documented; do not describe it as full tournament-law compliance.

The owner's `owner-carrom-v2` adds protected own-baseline/near-arrow shots, with the indirect-contact rule corroborated by [IPSF event rules, item 2](https://sites.google.com/view/ipsf-2026-coppell/General-guidelines/carrom-rules). Direct blocked aims must be changed before shooting; cushions and other-piece rebounds remain valid. This is separate from the striker-placement and body-position arrow rules in the [All India Carrom Federation laws](https://www.indiancarrom.co.in/laws-of-carrom/). See the preset for exact geometry and app adaptations.

Snakes & Ladders is playable under [`SNAKES_AND_LADDERS_RULESET.md`](./SNAKES_AND_LADDERS_RULESET.md): [Nepali Games core rules](https://nepali.games/snakes-and-ladders/how-to-play), with owner-requested nine fixed layouts ending at 100/250/500. Choose an exact or reach-or-pass finish and roll once per turn with no entry six. The Gamepal levels vary the snake and ladder mix. On Hard, snake heads patrol adjacent squares and can bite resting tokens before a roll.

Ludo supports Easy/Medium/Hard solo opponents or local players, with classic 2–4 and Gamepal six-arm 2–6 boards under [`LUDO_RULESET.md`](./LUDO_RULESET.md), following [Nepali Games](https://nepali.games/ludo/how-to-play). The default has safe stars, no blocking stacks, bonus rolls for six/capture/home, exact finish, and third-six forfeiture. Masters' differing entry/blockade rules remain separate variants.

In Between is now playable using [`IN_BETWEEN_RULESET.md`](./IN_BETWEEN_RULESET.md). The source's recommended table is 2–6 players; Gamepal explicitly extends this to 17 and uses a boot-only ledger with no wallet cap. Aces are high; post penalties are selectable at setup.

Every playable engine must have a versioned default ruleset. Options that change legal moves or scoring belong in typed configuration rather than scattered UI conditions. The rules screen must display the active configuration before a match begins.

Baghchal is playable under [`nepali-baghchal-v1`](./BAGHCHAL_RULESET.md): solo against Easy/Medium/Hard or shared-board two-player play, with a beginner guide. Both modes use identical rules. The document records source differences, exact movement graph, chosen end-condition policy and computer search limits.

Kitti supports solo Easy/Medium/Hard opponents and local play; implementation and strategy boundaries are in [KITTI_RULESET.md](./KITTI_RULESET.md).

Call Break supports solo Easy/Medium/Hard opponents; see [CALL_BREAK_RULESET.md](./CALL_BREAK_RULESET.md) for the shared rules and strategy boundaries.

Joker supports solo random computers and local play; see [JOKER_RULESET.md](./JOKER_RULESET.md). There is no difficulty selector.

In Between supports solo Easy/Medium/Hard betting strategies; see [IN_BETWEEN_RULESET.md](./IN_BETWEEN_RULESET.md) for information boundaries and setup.

The six-arm Ludo geometry is an explicit Gamepal extension, not a universal traditional rule. The [Aquamarine manufacturer manual](https://static1.squarespace.com/static/61011e4a5647e93064a06914/t/674f2ad6342b894b97c64fe9/1733241558910/manual%2BCPES02.pdf) provides a four/six-player format reference but uses different Parchis-style rules; see `LUDO_RULESET.md` for the separation.

Carrom now supports solo Easy/Medium/Hard opponents in singles or doubles and a geometric initial goti-direction preview; see [CARROM_RULESET.md](./CARROM_RULESET.md). These additions preserve `owner-carrom-v2` and its existing sources/house-rule boundaries.
