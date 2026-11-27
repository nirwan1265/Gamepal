# Kitti / Nau Patti ruleset

The first playable preset follows the core Nepali rules documented by [Nepali Games](https://nepali.games/kitti/how-to-play): two to five players, nine cards each, three ordered hands, and two consecutive showing wins. Five is the maximum because five hands use 45 of a 52-card deck.

Implemented:

- Configurable boot and a running zero-sum play-chip ledger.
- Private pass-and-play arrangement of nine cards into three groups of three.
- Groups must be committed strongest first, then middle, then weakest.
- Players may pack before arranging and forfeit that deal’s boot.
- Flash hand order: Trial, Pure Sequence, Sequence, Colour, Pair, High Card.
- Configurable A-K-Q or A-2-3 as the highest run. Suits never break ties.
- Each group is compared across all active players. A tied best hand means nobody wins that showing.
- Winning showings 1–2 or 2–3 wins the pot. Winning only showings 1 and 3 does not.
- When nobody wins two consecutively, the deal is a Kitti and the whole pot carries into the next deal on top of fresh boots.
- Results reveal every split, each showing winner, pot outcome, and running ledger.
- Players can quit between deals. Any carried Kitti pot is divided equally, and the final ledger is shown.

Not yet implemented:

- The extra-stake Salami payment for winning all three showings.
- Four-of-a-kind automatic win.
- Optional four-pair void deal and special off-suit 2-3-5 hand.
- Bots, online multiplayer, or persistent accounts.
