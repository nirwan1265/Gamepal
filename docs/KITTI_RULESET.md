# Kitti / Nau Patti ruleset

The first playable preset follows the core Nepali rules documented by [Nepali Games](https://nepali.games/kitti/how-to-play): two to five players, nine cards each, three ordered hands, and two consecutive showing wins. Five is the maximum because five hands use 45 of a 52-card deck.

Implemented:

- Configurable boot and a running zero-sum play-chip ledger.
- Select three cards and tap **Group** to bundle them in your private hand. Group A is strongest, B is next, and C is weakest. The labels update after each edit. Tied groups keep their relative draft order.
- Tap a group or drag it back to the loose hand to ungroup it. **Undo** and **Redo** restore the latest group addition or return, including the hand order. A new edit replaces redo. Committing or packing clears the history.
- After committing, drag the highlighted group onto the felt or tap it to play. Each showing starts with the first active seat to the dealer’s left, then continues around the table, skipping packed players. Groups appear automatically on the active local turn. Played cards gather beside the winning seat after each showing. Tied showings clear without awarding a stack. Solo players wait for the computer seats to play in order.
- The first card and first private arrangement move one seat to the left on the next deal.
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
- Online multiplayer or persistent accounts.

## Solo computer opponents

Solo setup offers one human and 1–4 computers, sharing an Easy/Medium/Hard difficulty. Local pass-and-play, boot, both top-run choices, carry pots, dealer rotation and equal pot division on quitting remain unchanged.

`src/games/kitti/computer.ts` accepts only the bot’s nine cards, difficulty, sequence rule and public active-opponent count. Easy shuffles into three groups and sorts them strongest first. Medium greedily chooses the strongest available triple, then repeats. Hard enumerates all 280 unique partitions and scores consecutive showing wins against 48 simulated deals of unknown cards, with opponents arranged using Medium’s greedy strategy. Ties do not count as wins. Tied search scores favor a stronger middle group. Simulations sample without replacement within each deal and exclude the bot’s own cards.

Hard is a bounded practice strategy, not a guaranteed optimal player: its opponent model and sample count are approximate. Bots always arrange rather than pack; no additional stake is charged for arranging. Human packing remains available. All splits pass the existing ordering validator and use the existing comparison/settlement flow.

`app/play/kitti.tsx` schedules computer arrangements and plays 650 ms apart, cancels pending work on blur/navigation, and offers retry on errors. Bot groups stay hidden until their showing. Rematches preserve mode/difficulty. Tests in `computer.test.ts` cover unique partitions, both run presets, card conservation, reproducibility, hidden-hand independence and repeated table settlements. Physical-phone performance and difficulty calibration remain for owner playtesting.
