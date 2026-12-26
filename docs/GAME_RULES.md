# Game rules research

[Soltini Casino](../src/casino/floor.ts) is a local practice floor at the Soltini entrance on Durbar Marg. Each visit starts with 500 play chips. The nine Gamepal card games use their existing rules and ledgers, independently of this practice stack. Neither the stack nor the complimentary drinks affect wallet balances.

[Soltini house rules](../src/casino/round.ts) (`soltini-arcade-v1`) are simplified arcade variants designed for this floor. Stakes are 5, 10, 25 or 50. Displayed returns include the stake. Leaving an unfinished round forfeits the amount in play. Blackjack wins pay even money. Both baccarat hands independently draw once on five or less. The poker tables compare hands against one dealer, with staged raise decisions in Ultimate Hold’em. Craps offers the pass line. [Machine layouts](../src/casino/floor.ts) specify the active rows and symbols for each original slot theme. [Round tests](../src/casino/casino.test.ts) cover scoring and settlement.

[Nepville](../src/nepville/farm.ts) is an original Chautari farming game. Walk to the bus stop or visit it from Places. Open Bus stop, wait for the bus, board and choose Nepville. Chautari lets you step back onto the platform. The v1 farm on each local profile starts with six free beds, four ripe crops, an apple tree and a hen. Tap an empty soil patch and choose a crop to plant there. Timers use elapsed device time, including time away. In the [walkable farm](../src/nepville/FarmStage.tsx), move with the stick, arrow keys, WASD or a tap on grass. Drag to orbit or tilt and use the view controls to zoom or return to the plot. Tap soil to send your character to sow. Tap a ripe crop, fruit tree or animal to collect into the barn.

[Crop growth](../src/nepville/plot.ts) uses each crop's duration. Sown seeds sprout at 15%, become growing plants at 50%, and ripen at 100%. The progress label shows the current phase and time left. Expansion adds strips of soil without moving existing beds. Trees and animals produce again after collection. Crops need replanting.

The [catalog and recipes](../src/nepville/farm.ts) define prices and times for 25 crops, four trees, four animals and mill products. Tomatoes take 30 seconds, cost 10 and sell for 12. The juice house makes apple juice. The grinder mill processes harvested wheat or rice into the matching flour. Fence styles cost 10–50 play coins on first purchase. The starter fence and previously equipped style are available without charge. Four storage house tiers add visible storage wings. Only selling from the barn pays coins. Drag a translucent bed onto an open field site and confirm to spend 25 coins. Each placement offers another preview. Fields open at farm levels 5, 15 and 30, with 220 possible beds in total. Riverside fishing opens at farm level 10. Walk east to the bank and tap the water. Harvest XP and the 10 XP per dish count toward both Nepville and profile XP, without adding catalog plays. Land, stock, timestamps, XP and play coins share one wallet save. The [illustrations](NEPVILLE_ART.md) are specific to Nepville.

The [Highlands](../src/lounge/highlands.ts) extend Chautari beyond Board Garden. Two farm bridges connect the west lane and stadiums to the same trails. Collect potatoes, eggs, goat cheese and yak butter once each during a visit, then use Enjoy picnic at Pine lake. The basket resets after the picnic or when the lounge unmounts. The horse at the race start is free to ride and leaves the timer on any paid cycle rental unchanged. Riding does not add walking distance.

[Highland Gallop](../src/lounge/gallop.ts) is an original local arcade sprint, preset `highland-gallop-v1`. The player runs 98 metres at 7 m/s after a three-second countdown. Press Jump or Space before each of five rails. Each jump lasts one second and must clear 0.65 m when crossing the rail. A miss adds 0.85 seconds. Two computer riders finish in 14.70 and 15.55 seconds. The best time is saved on the device, separate from the wallet and catalog results.

Chautari’s [street challenges](../src/lounge/challenges.ts) use the Gamepal house preset `chautari-street-v2`. The following short targets and controls are local arcade design choices. They do not define traditional rules or affect the seventeen catalog games.

- Dandi Biyo gives one first-person toss and one strike. Flick up to launch, then flick up when the falling biyo crosses the center mark. A harder, off-center launch spins faster and raises the distance ceiling. Strike speed and timing determine distance. Catches and misses score zero. Beat 4.5 m solo or select two players and pass the device after the first result. The longest uncaught hit wins.
- Guchha gives one rightward flick from 4.75 m away from the circle center. Knock at least two other marbles outside the chalk circle to win. The shooter never scores itself.
- In Chungi the player character automatically juggles the tire-strip bundle. Swipe or drag across a translucent ring to score one kick. Each hit moves the target and gradually reduces its size and lifetime. A missed deadline ends the run. Beat ten kicks to win.

Matching the target ties. The record board stores the best result on this device, including both players’ distances, independently of the wallet and match statistics. The new preset has its own scores so previous records remain separate.

Chautari [cycle rentals](../src/lounge/rentals.ts) last six real hours, including time away. One vehicle can be active per wallet. The cycle button opens rentals anywhere and toggles riding during a rental. Use the movement stick or WASD and arrows, with the stick edge or Shift for top speed. Riding does not count toward walking distance. The local play-coin prices are 10 for city, 15 for mountain, 20 for full suspension, 25 for street motorbike and 40 for Royal Enfield Classic.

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
