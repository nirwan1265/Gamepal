# Flash / Teen Patti ruleset

The first playable Flash preset follows the ordinary Nepali Flash / Teen Patti rules described by [Nepali Games](https://nepali.games/teen-patti/how-to-play) and [Pagat](https://www.pagat.com/vying/teen_patti.html), with the owner-requested theoretical table range of 2–17 players. Three to six remains the recommended practical range.

Implemented:

- One 52-card deck without jokers; three cards per participating player.
- Configurable boot/ante and a running zero-sum win/loss ledger. There is no starting wallet or elimination for insufficient chips, and chips have no real-world value.
- Everyone begins blind. Looking at the hand permanently changes that player to seen for the deal.
- A blind turn may wager 1×–2× the current stake. A seen turn may wager 2×–4×.
- The player always sees their running ledger, total deal contribution, pot, current stake, and exact legal wager range.
- Pack/fold at any turn. The last player remaining wins without exposing cards.
- With two players left, a blind player may pay the current stake for a show. A seen player may show another seen player for twice the stake, but cannot demand a show from a blind player.
- Hand order: Trial, Pure Sequence, Sequence, Colour, Pair, High Card.
- Colour and High Card compare the highest card, then the second, then the third. Pair compares the pair and then the odd card. Suits never break a tie.
- The player who pays for a show loses an exact tie.
- The table can choose A-2-3 or A-K-Q as the highest sequence.
- Dealer rotation, a carried ledger, and results with revealed hands, wagers, net changes, and running totals.

Not yet implemented:

- Seen-player side shows with the previous bettor.
- Blind-turn limit, maximum single bet, pot cap, and forced multi-player showdown.
- Muflis/lowball and joker variants.
- Bots, persistent accounts, or online multiplayer.
