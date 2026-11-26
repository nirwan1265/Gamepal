# Gamepal

A cross-platform mobile home for Nepali card and board games, built with Expo and React Native for iOS and Android.

The app includes a browsable catalog and a rules foundation for Marriage, Flash/Faras, Kitti, Joker, In Between, Ludo, Carrom, and Snakes & Ladders. Marriage now has a local 2–5 player prototype with a three-deck shuffle, private handoff, draw/discard turns, validated opening sequences and tunnellas, and Bhoos/Pagat maal reveal.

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
