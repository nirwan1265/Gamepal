# Joker ruleset

Ruleset ID: `owner-joker-v1`

“Joker” names several unrelated games. This preset records the product owner’s four-player Old Maid-style version.

## Setup and play

- Exactly four players use a standard 52-card deck plus one joker.
- Randomly shuffle and deal all 53 cards as evenly as possible. Player 1 begins unless already safe after initial pair removal; then the next nonempty seat begins.
- Each hand immediately discards every available pair of equal ranks. The joker never pairs.
- On a turn, draw one face-down card from the next clockwise player who still has cards.
- Any equal-rank pair created by the draw is discarded immediately.
- A player with no cards is safe and is skipped for all later draws.
- When only one player still holds cards, that player holds the joker and loses.

## Interface-only controls

- A player can choose any displayed face-down card.
- **Random shuffle & draw** first shuffles the target hand, then draws a random position.
- **Shuffle my hand** randomizes the order of the active player’s cards.
- Selecting two cards and choosing **Switch 2 cards** swaps only their visible positions.

None of these controls transfers cards except the required draw.

Source: the product owner’s descriptions on 2026-11-26 and 2026-11-27, with [Pagat’s Old Maid family overview](https://www.pagat.com/passing/oldmaid.html) for terminology and comparison.

## Solo computer opponents

Solo mode provides one human and three computers, retaining local four-player play and all shuffle/switch controls. Difficulty labels represent behavior styles rather than a promised increase in winning strength: after a fair hidden-hand shuffle, no position reveals the Joker. This explanation is shown in setup.

Easy chooses either edge of the shuffled target hand. Medium chooses a uniformly random position and shuffles its own remaining hand. Hard additionally reshuffles the target before the random draw, matching the human Random control. The target is shuffled at turn preparation for every level, as in the existing local UI; extra shuffling offers no mathematical advantage. Selection receives only target card count, never identities or ranks.

`src/games/joker/table.ts` owns pure setup, prepared turns and validated draws, automatic pair removal, safe-seat skipping and final loser detection. It also fixes the initially empty starting-seat case. `computer.ts` separates count-only selection from trusted shuffle/draw execution. `app/play/joker.tsx` automatically advances bots every 650 ms and cancels pending turns on navigation or exit. Hidden bot hands remain offscreen; public counts/pair totals are visible. After the human is safe, the remaining computers continue to the loser. Retry, exit, rematch and return-to-setup controls are available.

Tests cover 60 complete seeded games across levels, 53-card accounting including removed pairs, the sole final Joker, initial safe seats, invalid draws, deterministic count-only choices and human-safe spectating. Native-device playtesting remains outstanding. No new scoring, betting or traditional rules were added.
