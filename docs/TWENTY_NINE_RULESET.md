# 29 ruleset

Gamepal’s `nepali-twenty-nine-v1` preset follows the defaults in the [Nepali Games 29 guide](https://nepali.games/29/how-to-play). [Pagat’s 29 rules](https://www.pagat.com/jass/29.html) document variants such as a minimum bid of 15 and mandatory trump reveal. Those settings are outside this preset.

- Four players sit clockwise. Opposite seats share a team. The 32-card deck has eight cards per suit. Cards rank highest to lowest J, 9, A, 10, K, Q, 8, 7. The first four ranks score 3, 2, 1, and 1 card points respectively. The pack totals 28 points.
- Everyone receives four cards for the auction. Starting after the dealer, each player may pass or bid higher within 16–28. Three consecutive passes close the auction. If no one has bid, the dealer takes a contract of 16. The bidder privately chooses trump, then every player receives four more cards.
- The player clockwise from the dealer opens the first trick. Players must follow the suit led when possible. A player who cannot follow may play any card or ask to reveal the trump. If that player asks and has a trump, they must play one on that turn.
- Trump activates for the whole trick in which it is revealed, including cards already on the felt. Completed tricks keep their previous winners. The highest active trump wins, or the strongest card of the led suit if no active trump was played. The winner leads the next trick.
- A player holding both the king and queen of trump in their hand may show them during their turn once their team has won a trick with trump active. The first such declaration adjusts the bidding team’s target by four. The target goes down if the bidding team declares and up if the defenders declare, within 16–28.
- Score after eight tricks. The bidding team gains one match point if it reaches its target and loses one if it falls short. A deal without a public trump reveal is void. Rotate the dealer after each deal. A team reaching +6 wins the match, and a team reaching −6 loses it.

## Implementation

`src/games/twenty-nine/engine.ts` owns the auction, legal turns, trump visibility, and settlement. `computer.ts` receives the acting seat’s four or eight cards, legal options, and public trick history. Only the bidder sees an unrevealed trump. Easy has random play and looser bids, Medium tracks tactical value and partner position, and Hard also counts known cards for leads.

`app/play/twenty-nine.tsx` reuses the Call Break felt, trick collection, and hand layout. Local players explicitly reveal their hand after each handoff. Solo uses one computer partner and two computer opponents.
