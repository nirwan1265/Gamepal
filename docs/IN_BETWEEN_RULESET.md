# In Between — nepali-in-between-v1

Source checked 2026-11-27: [Nepali Games](https://nepali.games/in-between/how-to-play).

One 52-card deck, aces high, two posts dealt per player at the start of each round. Each player gets one turn, and the starting seat rotates each round. A fresh deck is shuffled each round. Five rounds end the table; players may also quit between rounds.

Everyone pays the configured boot initially and whenever the pot empties. Bet a whole number from boot through the pot or pass. Strictly between wins the wager; outside loses it. Hitting a post loses once by default, optionally twice. Equal or adjacent posts force a pass. Unused pot is shared equally at settlement.

Explicit Gamepal adaptations: support 2–17 players (source recommends 2–6; 17 needs at most 51 cards per round). Use a boot-only, zero-sum play-chip ledger with negative balances allowed, following the owner's Flash preference. No wallet cap, real money, accounts, or persistence. Fractional closing shares are retained numerically and displayed to two decimals.

## Solo computers

Solo mode supports one human and 1–16 computers at Easy/Medium/Hard; local play remains available. All use the same five-round, boot-only engine, post penalties, pot refill and equal closing settlement.

`src/games/inbetween/computer.ts` observes only the acting posts, boot, pot and post-penalty choice. Easy passes half the time and otherwise bets the boot. Medium favors wide gaps and modest pot fractions. Hard estimates inside/post probabilities from the 50 cards other than its own two posts, subtracts the extra double-post loss, passes at nonpositive expected value and sizes conservatively. It does not count previously exposed cards, infer other dealt posts or access the actual stock; these are practice strategies and cannot guarantee a win.

`app/play/in-between.tsx` deals the active player's two posts on reveal or at the start of a bot turn. Bots choose a wager 700 ms after their posts land, then advance 1.4 seconds after the result. A bet flips the third card and moves chips before committing the ledger. A pass leaves the stock in place. Leaving the screen cancels the bot timer and commits any accepted wager once. Human turns retain manual reveal, bet, pass, and continue. The owner can end practice between bot wagers and split the current pot. Physical-phone testing remains outstanding.
