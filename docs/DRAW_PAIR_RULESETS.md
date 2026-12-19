# Dhumbal and Jutpatti

Reviewed 2026-11-28 against [Nepali Games Dhumbal](https://nepali.games/dhumbal/how-to-play) and [Jutpatti](https://nepali.games/jutpatti/how-to-play). These named presets follow those sources, not generic Yaniv or every game called Joot Paati.

- `nepali-dhumbal-v1`: five-card deal, 2–6 players, draw before throwing a single card or equal-rank group, A=1 and courts=10. Call before drawing at ≤5; equal/lower opponents catch the caller for 25 replacing their hand value. Lowest eligible opponent wins ties by dealer-left order. Winner collects others' charges. Three rotating deals; 200 throws triggers a lowest-hand settlement without call penalty. No sequence discards or jokers. Empty hands wait to call.
- `nepali-jutpatti-v1`: five cards, draw to six and declare three pairs or discard one. Same ranks pair. Indicator stays out; the preceding rank is wild, wrapping ace to king. Wilds can pair together. One win point per deal; repeat or leave between deals.

Both use 52 unique cards, automatic hand display on each turn, stock recycling preserving top discard, and engine validation. Multi-card Dhumbal discards put the last selected-in-hand-order card on top (explicit prototype ordering). Solo play supports 1–5 computer opponents or local pass-and-play. No stakes, persistent scores, or online play. Physical-phone playtesting remains outstanding.

Both games animate the face-down deal, stock and discard draws, and discards. Dhumbal’s valid call and 200-throw settlement reveal every hand and its point total. A valid Jut declaration flips the winning hand in three groups and labels any wild cards used. The score screen keeps the winning pairs together.

Owner clarification, 2026-11-28: Jutpatti uses one chosen **rank** as wild, so all cards of that rank can pair with anything. No printed Joker is added. The existing one-below-indicator selection convention remains the preset; this clarification confirms rank-based wilds rather than a single physical joker.

## Computer opponents

Easy chooses random draws/discards but recognizes legal declarations. Medium prefers lower Dhumbal totals or more Jutpatti pairs/wilds. Hard evaluates one-turn expectations over unknown cards and avoids risky Dhumbal calls against short opposing hands unless its total is at most two. These are bounded heuristics, not perfect play. All levels use the same rules.

The decision API receives only its own hand, the public discard pile/indicator, stock count and opponent hand sizes. It never receives other hands or stock order. Timed turns cancel on navigation blur, setup or exit confirmation; local multiplayer remains available. Both games commit accepted actions once after playback or on navigation blur. Computer stock draws travel face down.
