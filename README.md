# Gamepal

A cross-platform mobile home for Nepali card and board games, built with Expo and React Native for iOS and Android.

The app includes playable local drafts of Marriage, Flash/Faras, Kitti, Call Break, Joker, In Between, Ludo, Carrom, Snakes & Ladders, Baghchal, Dhumbal, and Jutpatti. Marriage, Flash, Kitti, Call Break, In Between, Ludo, Carrom, Dhumbal, and Jutpatti support solo computer opponents at Easy, Medium, and Hard. Ludo offers classic 2–4 and six-arm 2–6 player boards. Joker supports solo against random computers. Snakes & Ladders offers random Easy, Medium, and Hard boards for solo or local play. Baghchal includes a beginner guide, highlighted legal moves, and solo play as Tigers or Goats against an Easy, Medium, or Hard computer; two-player local play is also available. There is no online multiplayer or account system yet.

## Run locally

```bash
npm install
npm start
```

From Expo, press `i` for the iOS simulator or `a` for an Android emulator. You can also scan the QR code with a compatible Expo Go app.

## Check the project

```bash
npm run typecheck
npm test
```

Project context and AI-agent handoffs live in [`AGENTS.md`](./AGENTS.md). Game-rule sources and unresolved variations live in [`docs/GAME_RULES.md`](./docs/GAME_RULES.md).
