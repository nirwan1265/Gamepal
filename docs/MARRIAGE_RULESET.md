# Marriage rulesets

## `bhoos-pagat-v1` — default

Gamepal’s first implementation follows the shared core documented by [Bhoos](https://bhoos.games/blog/learn-to-play-the-best-marriage-card-game/) and [Pagat](https://www.pagat.com/rummy/marriage.html).

Implemented:

- 2–5 players, three 52-card decks, and 21 cards per player.
- Draw one and discard one.
- Build opening groups and reveal maal before or after drawing. A card drawn from either pile can complete an opening group on that turn. Keep one card loose to discard and finish the turn. The drawn card itself may also be discarded from either source.
- Before seeing maal, an opening group is either a pure same-suit sequence of at least three cards or a tunnella of three cards with the same rank and suit.
- Ace may be low in A-2-3 or high in Q-K-A, but not in the middle as K-A-2.
- Three valid opening groups allow a player to see the shared maal card.
- The first qualified player selects the shared maal from the shuffled stock using native secure randomness.
- When the drawable stock runs out, the older discards are shuffled back into stock. The latest discard stays face-up, and the Tiplu stays at the bottom of the stock. [Pagat’s stock rule](https://www.pagat.com/rummy/marriage.html#end)
- The maal card defines Tiplu, same-suit Jhiplu and Poplu, same-colour Alter, and other-suit ordinary jokers.
- Once you see maal, the hand shows the Tiplu rank and suit beside your live maal total, including when the Groups tray is closed.
- Gamepal's extended-group house rule allows a final same-rank group of three or four distinct suits. Maal jokers can fill missing suits. Same-suit sequences can already run to four or more cards. For 21 grouped cards, a 4+4+3 opening leaves 10 cards to group, and a 4+3+3 opening leaves 11. Bhoos documents three-card trials and longer pure sequences, while Pagat documents three-card combinations. [Bhoos](https://bhoos.games/blog/learn-to-play-the-best-marriage-card-game/) [Pagat](https://www.pagat.com/rummy/marriage.html)
- After seeing maal, players can build and edit private final groups before or after drawing. Until declaration, tap a card to return it to the loose hand or use **Return group**. If the remaining cards fail validation, the whole group returns.
- In solo play, reorder your hand and use Spread or Groups during computer turns. After seeing maal, you can also build, return, swap, undo, or redo private final groups. The draft stays with your hand when your turn returns. Draw, discard, opening groups, maal reveal, and declaration are turn actions. Local pass-and-play keeps the next player's hand behind the reveal screen.
- Drag the **Return group** control onto the highlighted hand to move an entire final group. The cards stay together at the drop position. Tap the control to return the group without dragging.
- Drag cards to reorder the loose hand or move individual cards between the hand and final groups. A card can join an existing final group if the expanded group validates.
- In landscape, tap **Spread** to see and arrange the loose hand across rows. **Fold** brings the felt back with the same hand order and selection. **Groups** and **Declare** bring the felt back when opening the group tray or choosing a landing spot.
- Drag a loose card onto a final-group card, or drag a final-group card onto a loose card, to exchange their positions. The swap requires a valid resulting group and can use the last loose card after drawing. Drop a final-group card on open hand space to return it without swapping.
- Drag a card onto another card in a different final group to swap them. Drop on open group space to move just the dragged card. Both groups must be valid afterward.
- **Undo** and **Redo** step back and forward through your latest final-group edit, including its hand order. A card drawn since that edit stays in your hand. A new edit replaces the redo step. Discarding or declaring clears the history.
- Select cards and drag any one of them onto the felt to add the selection to the private Groups pile. Opening groups can use the card you just drew. Once you see maal, use the same gesture for final groups.
- The Groups button opens the private tray with the Tiplu, editable final groups, and read-only opening groups. The tray and Groups button also accept valid group drops.
- After drawing, leave at least one card loose to discard. Once exactly one remains and the hand is complete, drag the card onto the highlighted discard felt, double-tap it for a center throw, or use **Declare** and choose a landing spot. A completing draw can be grouped and used to declare on the same turn.
- Local play-money settlement uses configurable dollars per point. The default awards Tiplu 3 (pair 7), Jhiplu/Poplu 2 (pair 5, triple 10), Alter 5 (pair 15, triple 25), Marriage 10 (double 30), and opening-tunnella bonuses of 5 (two 15, three 25). Unseen maal is murdered and scores zero. Each opponent then settles the total-maal formula plus 3 points if they saw maal or 10 if they did not.

Not yet implemented:

- The seven-dublee opening and eighth-dublee finish route.
- Foul detection and additional tunnella point variants. Initial tunnella bonus tracking is implemented.
- Printed Man Cards, Superman/Master cards, Murder/Kidnap, and other selectable house options.
- Persistent signed-in accounts or server-backed balances. Current wallets are local, hypothetical play money.

## MaalTrack variant — future optional preset

MaalTrack material supplied by the owner is not merged into `bhoos-pagat-v1`. In particular, its descriptions of drawing three Tiplu cards and “Unseen” play conflict with the Bhoos/Pagat flow. In Gamepal’s default Marriage preset, seen/unseen refers to whether a player qualified to see maal. Blind/seen play belongs to Flash/Faras. If the MaalTrack rules are implemented later, they must be a separately named preset with their own validation and scoring.

## Solo computer opponents

Solo setup supports one human and 1–4 computers at a shared Easy, Medium, or Hard level. Local pass-and-play remains available. The existing Bhoos/Pagat preset, play-money wallets and scoring are unchanged.

All actors use `src/games/marriage/engine.ts` for validated groups, draw/discard timing, maal reveal, initial tunnella tracking and winning settlement. `computer.ts` receives only its own loose hand, opening count, draw phase, visible top discard, stock count, reveal availability and maal after qualification. It never receives opposing hands or stock order. Production maal selection still uses Expo Crypto; deterministic index injection supports engine tests.

Bots search three-card groups (pure sequences/tunnellas before maal, all legal final triple types after maal). Easy uses greedy groups and some random draws/discards. Medium protects greedy groups and connected cards. Hard searches disjoint combinations up to 3,000 nodes and values useful partial combinations when drawing. These are practice heuristics, not expert or perfect players; they do not use longer melds, opponent modelling or dublees. The human may still use longer legal sequences.

Automatic turns are delayed 550 ms per action and cancelled on navigation blur or leaving the round. Hidden cards stay off the computer-turn screen; errors offer retry or return to setup. Stock recycling applies to human and computer turns. A practice round can always be ended without settlement.
