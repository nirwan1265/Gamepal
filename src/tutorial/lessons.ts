// Every tutorial, as a list of steps. The guide says something, a ring shows where to press,
// and the step is over when the player has really done it.
// To add a step: write it here, and have the screen call `did('…')` when it happens.

export type Hand = 'tap' | 'push' | 'push far' | 'slide';
export type Step = {
  id: string;
  /** The screen this step belongs to: Chautari, or the route of a game. */
  on: string;
  say: string;
  /** What to say instead to someone with a keyboard and mouse. */
  keys?: string;
  /** What finishes the step: something a screen reports with `did`, or arriving at 'at:…'. */
  need: string;
  /** How much of it, for things that add up, such as metres walked. */
  amount?: number;
  /** The button for steps that are only talk. These show the guide in a big card. */
  next?: string;
  /** What the ring goes round (see targets.ts), and what the hand does there. */
  at?: string;
  hand?: Hand;
  /** Where the arrow on the ground leads. */
  go?: 'Chiya Pasal' | 'flash';
  /** Only these moves work during the step, so nobody gets lost in a practice hand. */
  only?: string[];
  /** Where the words go, so that they do not cover the thing they are about. */
  spot?: 'left' | 'top' | 'bottom' | 'side';
};

export const chautari = 'chautari';
const page = '/game/flash',
  table = '/play/flash';
export const giftCoins = 500;

export const lessons = {
  welcome: [
    { id: 'hello', on: chautari, say: 'Namaste! I’m Dolma, I run the tea shop here in Chautari. Come, I’ll show you around. It only takes two minutes.', need: 'next', next: 'Let’s go' },
    { id: 'walk', on: chautari, say: 'Push the stick to walk.', keys: 'Hold W or the up arrow to walk. The stick works too.', need: 'walked', amount: 4, at: 'stick', hand: 'push' },
    { id: 'run', on: chautari, say: 'Now push it all the way to the edge to run.', keys: 'Now hold Shift and walk to run.', need: 'ran', amount: 8, at: 'stick', hand: 'push far' },
    { id: 'look', on: chautari, say: 'Slide your finger across the view to look around.', keys: 'Drag the view with the mouse to look around.', need: 'looked', amount: 0.7, at: 'view', hand: 'slide' },
    { id: 'zoom', on: chautari, say: 'Tap + or − to come closer or go back.', need: 'zoomed', at: 'zoom', hand: 'tap' },
    { id: 'visit', on: chautari, say: 'Follow the arrow to my tea shop, then tap its green VISIT sign or the yellow button.', need: 'visit Chiya Pasal', at: 'here Chiya Pasal|sign Chiya Pasal', hand: 'tap', go: 'Chiya Pasal' },
    { id: 'tea', on: chautari, say: 'Welcome to my shop! Sit down and have some chiya.', need: 'tea', at: 'sit together', hand: 'tap', spot: 'bottom' },
    { id: 'play', on: chautari, say: 'Now a game! Follow the arrow to Flash, then tap PLAY.', need: 'at:' + page, at: 'here flash|sign flash', hand: 'tap', go: 'flash' },
    { id: 'press-play', on: page, say: 'This is the page of a game. Press PLAY.', need: 'at:' + table, at: 'game play', hand: 'tap', spot: 'bottom' },
    { id: 'peek', on: table, say: 'In Flash everyone gets three cards, and the best hand wins the pot. Tap your cards to look at them.', need: 'peeked', amount: 3, at: 'flash card', hand: 'tap', only: ['see'], spot: 'top' },
    { id: 'call', on: table, say: 'Three aces! That is the best hand there is. Tap Call to put chips in and stay in the game.', need: 'bet', at: 'flash call', hand: 'tap', only: ['bet'], spot: 'top' },
    { id: 'watch', on: table, say: 'Now the others take their turns. Watch!', need: 'my turn', only: [], spot: 'top' },
    { id: 'show', on: table, say: 'Only one player is left. Tap Show, and you both turn over your cards.', need: 'won', at: 'flash show', hand: 'tap', only: ['show'], spot: 'top' },
    { id: 'leave', on: table, say: 'You won the pot! Now tap Back to Chautari. In any game, the little house in the corner takes you out too.', need: 'at:' + chautari, at: 'result back', hand: 'tap', spot: 'bottom' },
    { id: 'phone', on: chautari, say: 'This is your phone. Tap it!', need: 'phone opened', at: 'phone', hand: 'tap' },
    { id: 'phone-away', on: chautari, say: 'Your friends call you here, and you can book a taxi or look at your photos. Tap ✕ to put it away.', need: 'phone closed', at: 'phone close', hand: 'tap', spot: 'side' },
    { id: 'places', on: chautari, say: 'The map takes you anywhere in Chautari at once. Tap it.', need: 'places opened', at: 'places', hand: 'tap' },
    { id: 'places-away', on: chautari, say: 'Tap a name to go there. The bus station takes you to Kathmandu and to your farm in Nepville. Close it for now.', need: 'places closed', at: 'places close', hand: 'tap', spot: 'side' },
    { id: 'gift', on: chautari, say: 'That’s everything! Here is a little something to start you off. Have fun, and come by for tea.', need: 'next', next: 'Take ' + giftCoins + ' coins' },
  ],
} as const satisfies Record<string, readonly Step[]>;
export type LessonId = keyof typeof lessons;
export const stepsOf = (lesson: LessonId): readonly Step[] => lessons[lesson];
