# Marriage rulesets

## `bhoos-pagat-v1` — default

Gamepal’s first implementation follows the shared core documented by [Bhoos](https://bhoos.games/blog/learn-to-play-the-best-marriage-card-game/) and [Pagat](https://www.pagat.com/rummy/marriage.html).

Implemented:

- 2–5 players, three 52-card decks, and 21 cards per player.
- Draw one and discard one.
- Before seeing maal, an opening group is either a pure same-suit sequence of at least three cards or a tunnella of three cards with the same rank and suit.
- Ace may be low in A-2-3 or high in Q-K-A, but not in the middle as K-A-2.
- Three valid opening groups allow a player to see the shared maal card.
- The first qualified player selects the shared maal from the shuffled stock using native secure randomness.
- The maal card defines Tiplu, same-suit Jhiplu and Poplu, same-colour Alter, and other-suit ordinary jokers.
- After seeing maal, players commit clean or joker-assisted sequences and trials. Committed groups cannot be undone.
- A player wins by grouping every remaining card after a draw and legally discarding the final loose card.
- Local play-money settlement uses configurable dollars per point. The Pagat default awards maal (Tiplu 3; Jhiplu/Poplu 2; marriage 10, with duplicate bonuses) and charges each opponent the total-maal formula plus 3 points if they saw maal or 10 if they did not.

Not yet implemented:

- The seven-dublee opening and eighth-dublee finish route.
- Foul detection, initial tunnella bonus tracking, and full tunnella point variants.
- Printed Man Cards, Superman/Master cards, Murder/Kidnap, and other selectable house options.
- Persistent signed-in accounts or server-backed balances. Current wallets are local, hypothetical play money.

## MaalTrack variant — future optional preset

MaalTrack material supplied by the owner is not merged into `bhoos-pagat-v1`. In particular, its descriptions of drawing three Tiplu cards and “Unseen” play conflict with the Bhoos/Pagat flow. In Gamepal’s default Marriage preset, seen/unseen refers to whether a player qualified to see maal. Blind/seen play belongs to Flash/Faras. If the MaalTrack rules are implemented later, they must be a separately named preset with their own validation and scoring.
