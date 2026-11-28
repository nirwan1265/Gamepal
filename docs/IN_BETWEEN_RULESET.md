# In Between — nepali-in-between-v1

Source checked 2026-11-27: [Nepali Games](https://nepali.games/in-between/how-to-play).

One 52-card deck, aces high, two posts dealt per player at the start of each round. Each player gets one turn, and the starting seat rotates each round. A fresh deck is shuffled each round. Five rounds end the table; players may also quit between rounds.

Everyone pays the configured boot initially and whenever the pot empties. Bet a whole number from boot through the pot or pass. Strictly between wins the wager; outside loses it. Hitting a post loses once by default, optionally twice. Equal or adjacent posts force a pass. Unused pot is shared equally at settlement.

Explicit Gamepal adaptations: support 2–17 players (source recommends 2–6; 17 needs at most 51 cards per round). Use a boot-only, zero-sum play-chip ledger with negative balances allowed, following the owner's Flash preference. No wallet cap, real money, accounts, or persistence. Fractional closing shares are retained numerically and displayed to two decimals.
