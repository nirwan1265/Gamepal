# Gamepal account and Chess pilot

The regular build works offline. Tap the portrait beside Gamepal to edit a guest profile and see XP, achievements, play currency and skins. A guest ID is local to the installation and cannot restore lost data. No purchase, cloud billing, live sign-in or public multiplayer is enabled.

## Try two players on one computer

Install the project dependencies with `npm install`. Use Node 22 or 24 and a Java runtime for the Firestore emulator. The first run downloads the pinned Firebase CLI and emulator files. No live project or credentials are needed.

Run each command in its own terminal from the project root. Wait for both emulators to report ready before starting the referee.

1. `npm run accounts:emulate` starts demo-gamepal Authentication on port 9099 and Firestore on 8085.
2. `npm run accounts:server` starts the local referee on 8791.
3. `npm run accounts:web -- --localhost --port 8140` starts Expo. Open [the home screen](http://localhost:8140) in a normal window and a private window for separate device storage.

Use fictional details only. Emulator accounts and messages are readable locally. Closing a web tab ends that tab’s login session. Stopping the emulators clears their data. Keep all services on loopback. Only the explicitly enabled pilot initializes Firebase. Never use the demo server, tokens, or simulated inbox in a live build.

1. Choose the portrait, **Edit profile**, save a name, then open **Account**. Use **Create account** with a throwaway password and a fictional email such as `red@example.test`. Open the simulated email, then return to **Continue after verification**. Local links also appear in the emulator terminal. **Reset password** uses the same simulated inbox. Web provider buttons open test identities for Apple, Google and Facebook.
2. Create a second account in the other window. Under **Friends**, enter the other player's nine-digit ID and choose **Add friend**. Accept from the recipient's Friends tab. Choose **Invite to Chess**, then **Play Chess** on the receiving side and **Resume Chess** on the sending side. The inviter plays White. Keep Friends open to receive requests and invitations. There are no push notifications.
3. Leaving the board saves the shared position. Reopen it in Friends. Each pair has one match, replaced when both accept a rematch. Removing a friend also deletes the shared match. Friends see display names, IDs and Chess wins. No email address is shared through the lobby.
4. To check recovery, change the account name, wait for **Saved**, and sign in on a fresh browser with the same test credentials. Use **Account** to link another simulated provider, restore a save, sign out or delete. [The local deletion page](http://localhost:8140/delete-account) provides another way to delete after signing in. Sign in again if the last authentication was over five minutes ago. Deletion erases the server profile, ID, friendships, invitations, matches and Auth record, plus the active device's account cache. Other offline caches, independent guest data and emulator logs are outside this deletion.
5. With the emulators and referee running, use `npm run accounts:test` for a disposable two-account integration test. Normal checks are `npm run typecheck`, `npm test` and `npx expo export --platform web`.

## Data and rules

- A new account copies guest progress once. Returning accounts load their own save. Guest data stays on the device. Profile, completed-game stats, quests, play wallet, skins, seat portraits, table preferences and Ludo appearance use a per-account snapshot. Audio and haptics stay device preferences. Ordinary in-progress local games remain in memory.
- Each local completion earns 10 XP, plus 15 for a solo win. Each 100 XP advances a level. Local achievements derive from saved stats. The pilot counts online wins separately so reopening a result never grants extra local rewards.
- The public player ID supports finding friends. Only verified email or simulated social authentication opens an account. Cloud Firestore client access is denied. The loopback server uses the Admin SDK, checks friendship and invite direction, and validates moves with the [existing Chess engine](CHESS_RULESET.md). Match ID and ply protect against stale moves. The lobby polls every 3.5 seconds and the board every 1.5 seconds while focused.
- The client caches unsent saves by Auth UID. A stale revision cannot replace newer server data. Choose either **Restore server save** or **Keep this device’s save** after reviewing a conflict. This replaces an entire snapshot. The local wallet and quests are client supplied and have no monetary value.

## Before a public release

- Create a separate Firebase project and configure production iOS and Android provider credentials, redirect URLs and native testing. Review [Apple login services](https://developer.apple.com/app-store/review/guidelines/#login-services) and support private relay and token revocation for Sign in with Apple. Maintain guest access. Check [Google Play Games identity](https://developer.android.com/games/pgs/platform-authentication) separately from cross-platform Gamepal sign-in.
- Publish the privacy policy and a functional public deletion URL. Complete App Privacy and Data safety disclosures for all SDKs. Test reauthentication, recovery, deletion retries, data retention and linked-provider revocation following [Apple's guidance](https://developer.apple.com/support/offering-account-deletion-in-your-app/) and [Google Play's account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en). Review moderation, reporting, blocking and age protections before exposing player names or invitations publicly.
- Replace the local referee and simulated inbox with authenticated production infrastructure. Use secure session persistence, authorization, abuse controls, auditable server-side reward and wallet accounting, and deletion across devices. Test concurrency and interruptions on real devices. Replace full-lobby polling before scaling. Review [Firebase pricing](https://firebase.google.com/pricing), [Functions billing](https://firebase.google.com/docs/functions/get-started) and [Storage billing](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024) before enabling services.
