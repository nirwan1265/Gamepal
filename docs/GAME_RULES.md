# Game rules research

This is the product team’s rules inventory, not a claim that every Nepali household plays identically. Rules were researched on 2026-11-26 and condensed into `src/data/games.ts` for the app.

## Source map

| Game | Working interpretation | Sources | Confidence / open question |
| --- | --- | --- | --- |
| Marriage | Nepali 21-card rummy with three decks, hidden tiplu/maal, pure combinations, optional dublee route, and maal settlement. | [Nepali Games](https://nepali.games/marriage/how-to-play), [Pagat overview](https://www.pagat.com/rummy/marriage.html), [Bhoos video](https://www.youtube.com/watch?v=MKRTnP4z6o4) | High on the core loop; low on a universal scoring table because house rules vary. |
| Fanash / Fanas | Interpreted as Flash/Faras, Nepal’s name for Teen Patti / three-card brag. | [Nepali Games name index](https://nepali.games/game-names), [Teen Patti rules](https://nepali.games/teen-patti/how-to-play), [Pagat](https://www.pagat.com/vying/teen_patti.html) | High, but the spelling should be confirmed with the product owner. |
| Kitti / Kity | Nine cards arranged as three ordered three-card hands; win two comparisons in succession. | [Nepali Games](https://nepali.games/kitti/how-to-play), [Pagat](https://www.pagat.com/partition/kitti.html) | Medium-high; sequence rankings and draw handling need a default. |
| Joker | Owner-confirmed Old Maid / Black Peter variant: deal all cards, discard pairs, draw from another player, and the final joker holder loses. | [Pagat: Old Maid](https://www.pagat.com/passing/oldmaid.html), product owner description on 2026-11-26 | High on the core loop; confirm whether local pairs are made strictly by rank and the preferred turn direction. |
| In Between | Two post cards and a wager/prediction on whether the third rank lies strictly between. | [Nepali Games](https://nepali.games/in-between/how-to-play), [Pagat](https://www.pagat.com/banking/ace_of_spades.html) | High on the loop; post-hit and ace rules vary. |
| Ludo | Standard cross-and-circle race game. | [Masters Traditional Games](https://www.mastersofgames.com/rules/ludo-rules-instructions-guide.htm) | High; common mobile house rules still need product choices. |
| Carrom | Pocket assigned pieces with a striker and cover the queen. | [International Carrom Federation laws](https://www.carrom.co.uk/official-carrom-rules/) | High at a summary level; a complete simulation must follow a selected formal ruleset. |
| Snakes & Ladders | Roll-and-move race with immediate snake and ladder transitions. | [Britannica](https://www.britannica.com/topic/snakes-and-ladders) | High; start and exact-finish rules vary. |

The first playable Marriage preset is defined in [`MARRIAGE_RULESET.md`](./MARRIAGE_RULESET.md). Bhoos/Pagat is the default; MaalTrack is reserved for a separate future preset and must not be mixed into the same engine configuration.

## Product rule

Every playable engine must have a versioned default ruleset. Options that change legal moves or scoring belong in typed configuration rather than scattered UI conditions. The rules screen must display the active configuration before a match begins.
