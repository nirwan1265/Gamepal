# Marriage rulesets

## `bhoos-pagat-v1` — default

Gamepal’s first implementation follows the shared core documented by [Bhoos](https://bhoos.games/blog/learn-to-play-the-best-marriage-card-game/) and [Pagat](https://www.pagat.com/rummy/marriage.html).

Implemented:

- 2–5 players, three 52-card decks, and 21 cards per player.
- Draw one and discard one.
- Before seeing maal, an opening group is either a pure same-suit sequence of at least three cards or a tunnella of three cards with the same rank and suit.
- Ace may be low in A-2-3 or high in Q-K-A, but not in the middle as K-A-2.
- Three valid opening groups allow a player to see the shared maal card.
- The maal card defines Tiplu, same-suit Jhiplu and Poplu, same-colour Alter, and other-suit ordinary jokers.

Not yet implemented:

- The seven-dublee opening and eighth-dublee finish route.
- Post-maal wild-card group validation, final declaration, foul detection, maal point totals, and settlement.
- Printed Man Cards, Superman/Master cards, Murder/Kidnap, and other selectable house options.

## MaalTrack variant — future optional preset

MaalTrack material supplied by the owner is not merged into `bhoos-pagat-v1`. In particular, its descriptions of drawing three Tiplu cards and “Unseen” play conflict with the Bhoos/Pagat flow. In Gamepal’s default Marriage preset, seen/unseen refers to whether a player qualified to see maal. Blind/seen play belongs to Flash/Faras. If the MaalTrack rules are implemented later, they must be a separately named preset with their own validation and scoring.
