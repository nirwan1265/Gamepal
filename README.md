# Gamepal

**[Play Gamepal in your browser](https://nirwan1265.github.io/Gamepal/)**

Play solo or choose a supported game to play with friends on the same device. Guest progress stays in this browser. The account and multiplayer Chess pilot runs locally for development.

A cross-platform mobile home for Nepali games, tabletop classics and outdoor sports, built with Expo and React Native for iOS and Android.

**Outdoor → Football** starts a [7v7 street match](docs/FOOTBALL_RULESET.md) against the computer. Attack the right goal. Choose a formation in match Settings. Push the stick to the rim to sprint. Tap Skills for a stepover or swipe for a body feint, nutmeg pass or ball roll. Tap Pass or Lob to find a teammate, hold to lead a runner, or double-tap for a one-two. Hold Shoot and drag to pick a power, or use keys 1–8. The short game runs to five goals or 90 seconds. Choose 3, 5 or 7 minutes in match Settings for a full-length game. Ties go to golden goal.

**Outdoor → Volleyball** offers [Quick Match, Training and local knockout tournaments](docs/VOLLEYBALL_RULESET.md) in 3v3 or 2v2. Choose among seven courts and three opponent levels. Drag the stick to aim and tap Float to serve. Time Bump and Set on the way down. Jump first, then tap Spike or hold to aim and release above shoulder height. Special spikes recharge after 20 seconds of active play. A successful special spends the charge. Start with the default character or choose a look in the profile studio.

**Outdoor → Table Tennis** opens a [singles match](docs/TABLE_TENNIS_RULESET.md). Move the blue paddle, angle a spin shot or time a smash. All three sports support touch controls, arrow keys for movement and aiming, and WASD for actions. Choose the joystick side once for all three in **Settings → Joystick position**. Use landscape for the widest view.

Finish any outdoor match for 25 stars per win or 10 per loss. Spend stars in **Volleyball → Skills** to train one of six abilities. The first upgrade in each costs 100 stars. The shop exchanges play coins or play cash for stars. Dollar prices are previews.

The app includes playable local drafts of Marriage, Flash/Faras, Kitti, Call Break, 29, Joker, In Between, Ludo, Carrom, Snakes & Ladders, Baghchal, Dhumbal, Jutpatti, and Chess. Marriage, Flash, Kitti, Call Break, In Between, Ludo, Carrom, Dhumbal, and Jutpatti support solo computer opponents at Easy, Medium, and Hard. 29 supports local four-player matches and solo play with a computer partner. Ludo offers classic 2–4 and six-arm 2–6 player boards. Joker supports solo against random computers. Snakes & Ladders offers nine fixed boards across Easy, Medium, and Hard for solo or local play. Baghchal includes a beginner guide, highlighted legal moves, and solo play as Tigers or Goats against an Easy, Medium, or Hard computer; two-player local play is also available. Chess offers untimed local play and Easy, Medium, and Hard offline opponents, with a choice of White or Black. Guest profiles work offline. The optional [local account and Chess pilot](docs/ACCOUNT_PILOT.md) supports test accounts, recovery, friends and multiplayer Chess on one development computer.

## Set up Gamepal locally

Install Node.js 22.13 or newer from the Node 22 LTS series, or use a newer Node version supported by Expo SDK 58. Run these commands on your computer.

```bash
git clone https://github.com/nirwan1265/Gamepal.git
cd Gamepal
npm install
```

If you already cloned Gamepal, run `npm install` from the project folder.

## Play on an iPhone

1. Install or update Expo Go to a version that supports Expo SDK 58. [Expo Go on the App Store](https://apps.apple.com/app/expo-go/id982107779)
2. Put the iPhone and the computer running Gamepal on the same Wi-Fi network. Run `npx expo login` in Terminal and sign in to the same Expo account in Expo Go on the iPhone. [Expo sign-in guide](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/)
3. From the Gamepal folder, run `npm start`. Leave Terminal open while you play.
4. Use the iPhone Camera to scan the QR code shown in Terminal, then tap **Open in Expo Go**. Hold the phone sideways to play. [Expo device setup](https://docs.expo.dev/get-started/start-developing/)

If the phone cannot reach the server over Wi-Fi, stop it with Ctrl+C, run `npm start -- --tunnel`, and scan the new QR code. [Expo connection troubleshooting](https://docs.expo.dev/get-started/start-developing/#having-problems)

## Other ways to open Gamepal

- **Android phone**. Install Expo Go with SDK 58 support, join the same Wi-Fi as your computer, and scan the Terminal QR code from Expo Go. [Expo Go downloads](https://expo.dev/go)
- **Simulator or emulator**. With the Expo server running, press `i` for an iOS Simulator on a Mac or `a` for an Android emulator. Set up the simulator or emulator first. [Expo environment setup](https://docs.expo.dev/get-started/set-up-your-environment/)
- **Browser**. Press `w` in the running Expo terminal or start the project with `npm run web`. For a quick touch and layout check in iPhone Safari on the same Wi-Fi, use your computer's local IP in the browser address instead of `localhost`. For example, if Expo shows `exp://192.168.1.10:8081`, enter `http://192.168.1.10:8081` in Safari.

## Start playing

Choose a game from the home screen. Select **Solo** to play against the computer or **Local** to share the device with friends. Local card turns start immediately. The next hand may be visible before you pass the phone. Flash keeps unpeeked cards face down.

- **Marriage**. Tap **Spread**, drag a card between rows, and tap **Fold** to return to the table. Tap **Groups** to open the group tray.
- **Call Break**. All 13 cards fit on the landscape screen. Try tapping near the edge of a legal card to play it, then drag a legal card onto the felt on a later turn.

## Around the card table

All nine card games use the same dealer selection. Open a card game’s **Settings → Card dealer** to choose Violet, Navy or Burgundy. Each is an original animated studio-built 3D host with a signature uniform. The character you made in the studio appears in your player seat.

During play, **Tip 10 🪙** spends ten play coins. Violet winks and says thank you, Navy offers a drink, and Burgundy reveals a lucky diamond card. The gifts are visual gestures. Reduce Motion keeps the reaction pose and speech bubble available.

The table can collect the previous hand, turn the deck face down, and play four to seven shuffles and cuts before dealing. Choose the moves or use Auto. The switches above the deck save your preferences. Tap the deck during its countdown to choose moves for this hand. At round end, **Scores** opens the breakdown and **Pick up cards** starts collection. Optional turn hints guide draws and discards in Marriage and legal plays in Call Break. [Deck preparation](docs/DECK_PREPARATION.md)

## Continue development in a new chat

Open the repository in the new workspace and read the newest handoff entry, then the rules document for the game you’re changing. Run `git status --short` first. A fresh clone contains pushed work only. Bring over any pending local edits you need before switching computers. [Current handoff](AGENTS.md) · [Earlier sessions](docs/AGENT_HISTORY.md) · [Rules index and open decisions](docs/GAME_RULES.md)

| Working on | Start here | Reuse |
| --- | --- | --- |
| A game rule or computer decision | [Game engines](src/games) | Keep rule changes in the game’s engine or versioned preset. Exercise them with deterministic tests. Give the computer only information its seat may see. |
| Shuffle, cut and deal | [Deck preparation functions](src/games/deckPrep.ts) | `collect` builds seat packets, `stack` reconstructs the deck, and `prepareDeck` applies the selected moves. The shared table handles playback. |
| Table layout, hand controls and results | [CardTable](src/components/CardTable.tsx), [TableHand](src/components/TableHand.tsx), [TableResult](src/components/TableResult.tsx) | Anchor cards to measured seats. Use the shared card sizes and drag gestures so taps, drags and keyboard controls stay consistent. |
| Dealer art and tipping | [DealerCharacter](src/components/DealerCharacter.tsx), [TableScenery](src/components/TableScenery.tsx), [WalletProvider](src/arcade/WalletProvider.tsx) | The host uses the saved dealer choice. Call `useWallet().tip()` to persist a debit and any bonus together before showing thanks. |
| Player appearance | [Character studio model](src/character/model.ts), [character assets and rendering](src/character), [seat portraits](src/components/TableSeatAvatar.tsx) | The studio owns face, hair, makeup, wardrobe and accessories. Use the saved player for the profile seat. The 16 Nepali characters in [tableCast.ts](src/character/tableCast.ts) supply portraits and costumed athletes. Solo games shuffle the cast when opened and keep opponents stable for rematches. Local routes use saved seat choices. |
| Sports movement | [Stick input](src/games/stick.ts), [player contact](src/games/playerContact.ts) | `stickPosition` measures analog input, `twoSpeedStick` handles jogging and sprinting, and `blockPaths` resolves contact between runners. |
| Progress, training and shops | [Arcade modules](src/arcade) | Use ProgressProvider for results and quests, WalletProvider for balances and inventory, and the shared shop UI for catalog and game purchases. |
| Routes and navigation | [Expo routes](app), [shared components](src/components) | Routes connect input, playback and engine state. Use the existing Home confirmation and per-game settings. |

### Open work

- **Shared tip pool.** The offline prototype chooses a threshold between 10,000 and 100,000 tipped coins in increments of ten. Tips to all three dealers count toward one saved threshold for this profile. The tip that reaches it earns 1,000 play coins and starts a fresh threshold. For future multiplayer, the intended pool spans players and tables. A server would need to record each tip once and credit the triggering player once, including during simultaneous tips or retries. The final thresholds and payout frequency are open for tuning.
- **Device playtesting.** Check the dealer’s hand against each deal animation, speech bubbles on crowded tables, and tap targets on small phones. Sports controls and board-game physics also need hands-on tuning.
- **Game variants and multiplayer.** The rules index tracks regional choices, particularly Marriage settlement and foul rules. Public multiplayer and real-money purchases require a separate owner decision. The existing development pilot covers local accounts, friends and Chess. [Pilot scope](docs/ACCOUNT_PILOT.md)

## Check the project

```bash
npm run typecheck
npm test
npx expo export --platform web
```

Project context and AI-agent handoffs live in [`AGENTS.md`](./AGENTS.md). Game-rule sources and unresolved variations live in [`docs/GAME_RULES.md`](./docs/GAME_RULES.md).
