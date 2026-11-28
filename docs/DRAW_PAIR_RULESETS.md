# Dhumbal and Jutpatti

Reviewed 2026-11-28 against [Nepali Games Dhumbal](https://nepali.games/dhumbal/how-to-play) and [Jutpatti](https://nepali.games/jutpatti/how-to-play). These named presets follow those sources, not generic Yaniv or every game called Joot Paati.

- `nepali-dhumbal-v1`: five-card deal, 2–6 players, draw before throwing a single card or equal-rank group, A=1 and courts=10. Call before drawing at ≤5; equal/lower opponents catch the caller for 25 replacing their hand value. Lowest eligible opponent wins ties by dealer-left order. Winner collects others' charges. Three rotating deals; 200 throws triggers a lowest-hand settlement without call penalty. No sequence discards or jokers. Empty hands wait to call.
- `nepali-jutpatti-v1`: five cards, draw to six and declare three pairs or discard one. Same ranks pair. Indicator stays out; the preceding rank is wild, wrapping ace to king. Wilds can pair together. One win point per deal; repeat or leave between deals.

Both use 52 unique cards, private pass-and-play handoffs, stock recycling preserving top discard, and engine validation. Multi-card Dhumbal discards put the last selected-in-hand-order card on top (explicit prototype ordering). No bots, stakes, persistent scores, or online play. Native-device and full UI playtesting remain outstanding.

Owner clarification, 2026-11-28: Jutpatti uses one chosen **rank** as wild, so all cards of that rank can pair with anything. No printed Joker is added. The existing one-below-indicator selection convention remains the preset; this clarification confirms rank-based wilds rather than a single physical joker.
