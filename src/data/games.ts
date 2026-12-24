import { BAGHCHAL_HELP } from '../games/baghchal/rules';

export type Game = {
  slug: string;
  name: string;
  nepaliName: string;
  kind: 'Card' | 'Board' | 'Outdoor';
  players: string;
  duration: string;
  summary: string;
  equipment: string[];
  goal: string;
  rules: string[];
  houseRules: string[];
  needsValidation?: string;
};

export const games: Game[] = [
  {
    slug: 'marriage', name: 'Marriage', nepaliName: 'म्यारिज', kind: 'Card', players: '2–5', duration: '30–60 min',
    summary: 'Nepal’s 21-card rummy: reveal the hidden maal, build valid combinations, and finish your hand.',
    equipment: ['Three standard 52-card decks; printed jokers are optional and must be agreed before dealing.', 'A way to record points.'],
    goal: 'Win by declaring a complete hand or laying down eight Dubli pairs, then score maal points.',
    rules: [
      'Deal 21 cards to every player. Put the rest face down as the stock and begin a discard pile.',
      'On a turn, draw from the stock or take the permitted top discard, then discard one card unless you win by laying down eight Dubli pairs.',
      'Lay down three clean opening groups or seven Dubli pairs of the same rank and suit to qualify to see maal.',
      'After the first player qualifies, a hidden card is revealed as the tiplu/maal. Cards of the same rank and nearby cards of that suit become wild or score-bearing according to the chosen table rules.',
      'Complete the rest of the hand as legal sequences, sets, tunnellas, and allowed wild-card combinations.',
      'Declare a complete hand by discarding the remaining card. In Dubli, laying down the eighth pair on your turn wins immediately. Keep any loose cards for maal scoring.',
    ],
    houseRules: ['Whether printed jokers or a master card are included.', 'Exactly which combinations qualify a player to see maal.', 'Murder vs. kidnap rules, dublee handling, maal values, and winner/loser points.', 'Whether a discarded joker may be picked up and how a joker cut is handled.'],
    needsValidation: 'Marriage changes from family to family and region to region. The first playable version needs a named default ruleset plus configurable house rules.',
  },
  {
    slug: 'flash', name: 'Flash / Faras', nepaliName: 'फ्लास / फरास', kind: 'Card', players: '2–17', duration: '10–25 min',
    summary: 'The Nepali name for Teen Patti: three cards, rising stakes, and the courage to play blind.',
    equipment: ['One standard 52-card deck without jokers.', 'Tokens or a score counter; the first app version should use play tokens only.'],
    goal: 'Win the pot by holding the best three-card hand or by being the last player who has not folded.',
    rules: [
      'Everyone contributes the agreed starting stake. Deal three face-down cards to each player.',
      'Starting left of the dealer, stay blind, flip one card at a time, or pack. The first flip makes you seen.',
      'A blind player pays 1×–2× the current stake. A seen player pays 2×–4×, so looking doubles the minimum price.',
      'With three or more active players, you can pay the minimum seen wager to ask the previous seen bettor for a private side show. If accepted, the weaker hand packs.',
      'Play continues until all but one player folds, or the final players request a show under the agreed rule.',
      'At a show, compare hands from strongest to weakest: trail/set, pure sequence, sequence, colour/flush, pair, then high card.',
      'The winning player takes the pot. Rotate the dealer and begin another round.',
    ],
    houseRules: ['Whether A-2-3 or A-K-Q is the highest sequence.', 'Blind-turn limits, side-show rules, pot caps, and forced-show rules.'],
  },
  {
    slug: 'kitti', name: 'Kitti', nepaliName: 'किट्टी / नौ पत्ती', kind: 'Card', players: '2–5', duration: '10–20 min',
    summary: 'Nine cards become three ordered hands; win two showings in a row or carry the growing pot.',
    equipment: ['One standard 52-card deck without jokers.'],
    goal: 'Arrange nine cards into three hands and win two consecutive comparisons.',
    rules: [
      'Deal nine cards to each player. The starting seat moves one seat to the left each deal.',
      'Privately select three cards and tap Group. The groups stay in your hand and sort strongest to weakest as A, B, and C.',
      'Commit your split. Take turns playing Group A onto the felt, starting with the first active seat to the dealer’s left. Compare using the Flash ranking.',
      'Play Groups B and C in the same order. The game compares each group after everyone has played it.',
      'A player wins the pot by winning comparisons 1–2 or 2–3. Winning only 1 and 3 is not enough.',
      'If nobody wins two consecutively, the deal is a kitti: nobody wins and the pot carries over on top of the next deal’s fresh boots.',
    ],
    houseRules: ['Whether A-K-Q or A-2-3 is the best run.', 'Salami payment, four-of-a-kind auto-win, four-pair redeal, and the special 2-3-5 hand.'],
  },
  {
    slug: 'call-break', name: 'Call Break', nepaliName: 'कल ब्रेक', kind: 'Card', players: '4', duration: '35–60 min',
    summary: 'Call your tricks, obey the forced-play rules, and use permanent spade trumps across five deals.',
    equipment: ['One standard 52-card deck without jokers.', 'A score sheet; the app keeps this automatically.'],
    goal: 'Finish five deals with the highest total score by making your call and collecting overtricks.',
    rules: [
      'Seat exactly four players. Randomly choose the first dealer and deal 13 cards to each player.',
      'Starting clockwise from the dealer, each player privately calls from 1 to 8 tricks.',
      'The player left of the dealer leads. Follow the led suit and beat its current highest card when able.',
      'If unable to follow and no spade has been played, play a spade if able. If a spade is already in the trick, overtrump when able.',
      'If you cannot legally beat or overtrump, you may play any card. The highest spade wins, or the highest card of the led suit when no spade is played.',
      'Making the call scores the called number plus 0.1 for each overtrick; failing loses the called number. Rotate the dealer and play five deals.',
    ],
    houseRules: ['Some tables allow calls above 8 or use a different match length.', 'Some Call Bridge variants use counter-clockwise play; this preset follows the clockwise Nepali Games rules.'],
  },
  {
    slug: 'twenty-nine', name: '29', nepaliName: '२९', kind: 'Card', players: '4', duration: 'Varies',
    summary: 'Bid for the contract, choose a hidden trump, and capture valuable cards with your partner.',
    equipment: ['Four suits of 7, 8, 9, 10, J, Q, K, and A from a standard deck.'],
    goal: 'Win the match by bringing your team to +6, or by holding the opposing team to −6.',
    rules: [
      'Partners sit opposite. Deal four cards each to start the clockwise auction. Bid from 16 to 28 or pass.',
      'Three consecutive passes end the auction. If nobody bid, the dealer takes 16. The winning bidder chooses a private trump suit, then everyone receives four more cards.',
      'The player clockwise from the dealer leads. Follow suit when possible. Otherwise, you may play any card or ask for trump while it is hidden. If you ask, play a trump if you have one.',
      'The highest active trump wins, or the highest card in the led suit. High to low: J, 9, A, 10, K, Q, 8, 7. The winner leads next.',
      'Jacks score 3, nines 2, and aces and tens 1 each. Once your team wins a trick with trump active, showing the king and queen of trump from your hand on your turn adjusts the target by four.',
      'After eight tricks, the bidding team earns +1 for reaching its target or loses 1 for missing it. A deal with trump still hidden is void. Rotate the dealer and continue.',
    ],
    houseRules: ['The missed or made bid changes only the bidding team’s match score. No last-trick bonus. The trump-pair adjustment stays within 16–28.'],
  },
  {
    slug: 'joker', name: 'Joker', nepaliName: 'जोकर', kind: 'Card', players: '4', duration: '10–20 min',
    summary: 'Shed matching pairs, avoid the unmatched joker, and do not be the last player holding it.',
    equipment: ['One standard 52-card deck plus one joker.'],
    goal: 'Discard every matching pair and avoid being the final player holding the joker.',
    rules: ['Seat exactly four players. Shuffle one 52-card deck plus one joker and deal every card as evenly as possible.', 'Select two cards of equal rank and drag them together onto the table or tap Discard. Clear all opening pairs before drawing.', 'On a turn, choose one face-down card from the next clockwise player who still has cards, or use Random to shuffle that hand and draw automatically.', 'If your draw makes a pair, select and discard both cards to finish your turn.', 'Players with no cards are safe and are skipped.', 'Continue until only one player has cards. The final joker holder loses.'],
    houseRules: ['This owner-approved preset pairs by rank, draws clockwise, and starts with Player 1.', 'Players may shuffle their own hand or switch the positions of two cards; these controls never change card ownership.'],
  },
  {
    slug: 'in-between', name: 'In Between', nepaliName: 'इन बिट्विन', kind: 'Card', players: '2–17', duration: '10–20 min',
    summary: 'Predict whether the next card will fall strictly between two face-up posts.',
    equipment: ['One standard 52-card deck.', 'Play tokens or a score counter.'],
    goal: 'Grow your token total by correctly judging whether a third card falls between two post cards.',
    rules: ['Create a common pot and deal two face-up post cards to the active player.', 'If the posts match or are consecutive, apply the agreed automatic outcome or redeal rule.', 'Otherwise, the player chooses a stake up to the allowed limit.', 'Deal a third card. If its rank lies strictly between the posts, the player wins the stake from the pot.', 'If it lies outside, the stake goes into the pot. Matching a post usually loses—and some tables charge double.', 'Pass the turn and continue until the agreed end condition.'],
    houseRules: ['Playable preset: aces high, equal/consecutive posts pass, bets from boot to pot, empty pot refilled by all players.', 'Choose single or double loss on a post. Five rounds; quit between rounds to split the pot equally.', '2–6 recommended; 17 is an app extension. Boot-only play-chip ledger allows negative balances.'],
  },
  {slug:'dhumbal',name:'Dhumbal / Jhyap',nepaliName:'धुम्बल / झ्याप',kind:'Card',players:'2–6',duration:'3 rounds',summary:'Reduce your hand and call when your points are low.',equipment:['One 52-card deck.'],goal:'Earn the highest score across three rounds.',rules:['Deal five cards each. Draw one, then discard one card or a same-rank set.','Aces count 1; courts count 10. Call before drawing at 5 or less.','A tied or beaten caller pays 25 instead of their hand total. The lowest opponent wins; ties go clockwise from dealer’s left.','Winner collects the other hand totals as points. At 200 discards, lowest hand wins without a call penalty.'],houseRules:['nepali-dhumbal-v1: no printed jokers or sequence discards; empty hands must call on their next turn.']},
  {slug:'jutpatti',name:'Joot Paati / Jutpatti',nepaliName:'जुटपत्ती',kind:'Card',players:'2–6',duration:'Varies',summary:'Draw, discard, and match your hand into three pairs.',equipment:['One 52-card deck.'],goal:'Declare three pairs after drawing your sixth card.',rules:['Deal five cards. Draw one from stock or discard, then discard one.','Same ranks pair regardless of suit. The rank below the separate indicator is wild; an ace indicator makes kings wild.','Declare Jut with six fully paired cards instead of discarding. Wild cards can pair with anything, including each other.','Each round win scores one; play more rounds or finish between deals.'],houseRules:['nepali-jutpatti-v1: five-card deal and one-below wild rank. Seven-card and no-wild versions are separate variants.']},
  {
    slug: 'baghchal', name: 'Baghchal', nepaliName: 'बाघचाल', kind: 'Board', players: '2', duration: 'Varies',
    summary: 'Four tigers hunt twenty goats. Build a trap, protect the herd, or leap to victory.',
    equipment: ['A 25-point board with connecting lines, four tigers, and twenty goats.'],
    goal: 'Tigers capture five goats; goats trap all four tigers.',
    rules: BAGHCHAL_HELP,
    houseRules: ['Named default: nepali-baghchal-v1. Optional captures, one jump per turn. Play locally with a friend or choose Tigers/Goats against an Easy, Medium, or Hard computer.', 'Third repeated movement position or 400 total turns draws. Four-capture and no-repetition variants are not combined with this preset.'],
  },
  {
    slug: 'ludo', name: 'Ludo', nepaliName: 'लुडो', kind: 'Board', players: '2–6', duration: '20–45 min',
    summary: 'Race four tokens from your yard around the board and safely home.',
    equipment: ['A Ludo board, one die, and four tokens per player.'],
    goal: 'Be the first player to move all four tokens into the home column and final home space.',
    rules: ['Roll the die in turn. A six brings a token out of the yard onto its start square.', 'Move one available token clockwise by the rolled number.', 'Landing on an opponent outside a safe square sends that token back to its yard.', 'A six usually earns another roll; three consecutive sixes may cancel the turn.', 'After a full circuit, enter your colour’s home column. An exact roll is required to finish each token.', 'The first player to bring all four tokens home wins.'],
    houseRules: ['Classic: 2–4 players, 52-square ring and eight safe stars. Gamepal six-arm variant: 2–6, 78-square ring and twelve safe stars.', 'Solo has Easy/Medium/Hard computer opponents; local multiplayer is also available.', 'Six places a token on its start; no blockades.', 'Six, capture, or reaching home grants another roll. A third consecutive six forfeits only that roll; earlier moves stay.', 'Exact roll to finish; all four home wins. First player is random, and two-player seats use opposite corners.'],
  },
  {
    slug: 'carrom', name: 'Carrom', nepaliName: 'क्यारम बोर्ड', kind: 'Board', players: '2 or 4', duration: '20–45 min',
    summary: 'Flick the striker to pocket your colour’s pieces—and cover the queen.',
    equipment: ['Carrom board, striker, nine light pieces, nine dark pieces, and one red queen.'],
    goal: 'Pocket all of your assigned pieces and legally cover the queen before your opponent.',
    rules: ['Players sit opposite; partners sit across from one another. Arrange the pieces at the centre.', 'Place the striker on your baseline and flick it. Keep shooting while you legally pocket one of your pieces.', 'A foul—such as pocketing the striker—ends the turn and normally returns a piece as a penalty.', 'To claim the queen, pocket it and then pocket one of your own pieces on the same or next permitted shot. Otherwise return the queen to centre.', 'A board ends when a player or team pockets all assigned pieces after the queen has been covered.', 'Score the opponent’s remaining pieces, plus the agreed queen bonus, across the chosen number of boards.'],
    houseRules: ['Playable local preset: one board; two singles or four players with partners opposite. White breaks.', 'Queen needs an own piece from an earlier shot and same/next-shot cover. Striker foul returns current own pockets plus one due and ends the turn.', 'Simplified break handling: a miss passes with no retry. Tournament match scoring and detailed foul variants are future options.'],
  },
  {
    slug: 'snakes-and-ladders', name: 'Snakes & Ladders', nepaliName: 'साँप र सिँढी', kind: 'Board', players: '2–4', duration: '10–25 min',
    summary: 'Climb ladders, slide down snakes, and race to the final square.',
    equipment: ['Numbered Snakes & Ladders board, one die, and one token per player.'],
    goal: 'Be the first player to reach the final square.',
    rules: ['Place all tokens before square one or on square one, according to the selected rule.', 'Roll once per turn and move forward by that many spaces.', 'At the bottom of a ladder, climb immediately to its top.', 'At a snake’s head, slide immediately to its tail.', 'Reach the final square with an exact roll if the exact-finish option is enabled.', 'The first player on the final square wins.'],
    houseRules: ['Choose 100, 250, or 500 squares. Each length has three fixed layouts. Easy has more ladders, Medium is even, and Hard has more snakes.', 'Roll once per turn with no six needed to start. Choose an exact finish or reach-or-pass finish. Players may share squares.', 'On Hard, heads move one square before each roll. Tokens on a head or its next square get bitten and slide to the tail. The active player then rolls from wherever they are.'],
  },
  {
    slug: 'chess', name: 'Chess', nepaliName: 'चेस', kind: 'Board', players: '2', duration: 'Untimed',
    summary: 'Checkmate the opposing king in local play or practise against an offline computer opponent.',
    equipment: ['An 8×8 chessboard and 16 pieces per side.'],
    goal: 'Attack the opposing king so that it has no legal escape.',
    rules: [
      'White moves first. Alternate one move at a time. Tap a piece to see its legal squares or drag it to a destination.',
      'Rooks move along ranks or files, bishops along diagonals, and queens along either. Knights jump in an L shape. The king moves one square at a time.',
      'Pawns move forward, can advance two clear squares on their first move, and capture diagonally. An eligible en passant capture is available only immediately after an opposing pawn’s two-square advance.',
      'Castle by moving the king two squares toward an unmoved rook if the path is clear and the king does not cross or enter check. The king must also be unmoved and out of check before castling.',
      'A pawn reaching the far rank becomes your choice of queen, rook, bishop, or knight. A move may never leave your own king in check.',
      'Checkmate wins. Stalemate and insufficient material draw.',
    ],
    houseRules: ['Gamepal uses untimed play and automatically draws after three repetitions or 50 moves per side with no pawn move or capture.'],
  },
  {
    slug: 'football', name: 'Football', nepaliName: 'फुटबल', kind: 'Outdoor', players: '7v7', duration: '90 seconds',
    summary: 'Take your seven to the rooftop. Play off the walls, split the defence and beat the keeper.',
    equipment: [],
    goal: 'Your team wears yellow bibs. Attack the right goal. Lead at full time or score five first. A tie goes to golden goal.',
    rules: [
      'Drag a little to jog or push the stick to the edge to sprint. On a keyboard use arrows to jog and Shift with arrows to sprint. Ease off before turning.',
      'Tap Power to equip three powers. Swipe left (Q) to defend, up (W) to pass or right (E) to shoot. Swipe down to cancel.',
      'Defense and pass recharge in 25 seconds. Shot takes 30 seconds. Equip a boost in either attacking slot. Keepers and shielded players are safe from pranks.',
      'Follow shots in. Keepers can catch straight shots, but diving and wide saves rebound into play.',
      'Choose 2-2-2, 1-3-2, 3-2-1 or 1-2-3 in match Settings. The numbers count defenders, midfielders and attackers.',
      'Use the icons on the left edge. The shield defends with one forward ready for a counter, the sliders balance the team and the double arrows push everyone forward.',
      'Aim toward a teammate and tap to pass. Hold Pass or Lob to play a through ball.',
      'Double-tap Pass or Lob for a one-two. Hold the second press for a longer return run.',
      'Aim at a teammate and tap Pass (S) or Lob (A). Aim back toward your own goal to find the keeper. Run with the keeper, then pass or lob. The keeper sprints back when you release or lose the ball.',
      'Tap Shoot (D) for a quick finish. Hold and release near red for the fastest, most accurate curl. Keep running as you charge. The gear reaches 75% in 0.9 seconds, hits red in the last 0.1 seconds and resets. Watch for the nearest opponent closing down your shot.',
      'Face the goal, then steer left or right for curl. Add up to loft or down for a low shot. Drag from Shoot onto a power or press 1–8. Special shots share the 30-second shot timer.',
      'Switch (S), tap Tackle (D) for a short poke or Slide (A) feet first for more reach. Aim for the ball from the front or side.',
      'Tap Shoot (D) any time during a cross to hit it first time. Your player tries a header for a high ball, a volley for a lower one, a diving header for a ball ahead or a bicycle kick for one behind.',
      'A defender touching the ball last over their own end line gives away a corner. Aim up or down to pick a runner. Pass, tap Lob for height or hold Lob for a lower delivery.',
      'Player-first and rear tackles give away a penalty inside your box or a free kick elsewhere. Aim and shoot for a penalty.',
      'The offender runs to the dugout for 5 seconds of play. Repeat fouls by that player cost 10 seconds each.',
    ],
    houseRules: ['Gamepal street rules keep rebounds in play. There are six outfield players and an keeper who saves automatically per team. Earn 25 stars for a win or 10 for a loss.'],
  },
  {
    slug: 'volleyball', name: 'Volleyball', nepaliName: 'भलिबल', kind: 'Outdoor', players: '3v3 or 2v2', duration: 'Quick match',
    summary: 'Play a quick 3v3 or 2v2 match, practice a skill or enter a local knockout tournament.',
    equipment: [],
    goal: 'Land the ball on the red court. Race to 5, 10, 15 or 25 points.',
    rules: [
      'Drag the stick to aim the dots. Tap Float for a safe serve, or Jump and then Spike near the top of the toss.',
      'Move your blue ring to the yellow mark. Time Bump at your forearms. Tap Set for a quick arc or hold as the pass comes in. One second gives full height.',
      'Jump as the set drops. Tap Spike or hold to aim and release above shoulder height. A low hit goes into the net. Special spikes recharge in 20 seconds. Until then you spike normally.',
      'Hold Spike and drag to a power to make it your default. You can also choose in the Volleyball shop or press 1–9 or 0. Aim Thunder with the stick or arrows for 1.5 seconds after contact. Jump serves stay the same.',
      'Block at the top of your jump for a surprise angle. Other blocks go straight back. Dive for a low ball.',
      'Pick a joystick side for all sports in main Settings. On a keyboard use arrows to move or aim, W to jump or block, A to dive, S to bump, set or serve and D to spike.',
    ],
    houseRules: ['Both formats allow three team touches. In 3v3 your teammates cover incoming shots and set you up to attack. The rally winner serves. Ratings start at 50. Train in Skills using stars earned from completed outdoor matches.'],
  },
  {
    slug: 'table-tennis', name: 'Table Tennis', nepaliName: 'टेबल टेनिस', kind: 'Outdoor', players: '1 vs 1', duration: 'Quick match',
    summary: 'Play a quick singles match against a member of the Gamepal cast.',
    equipment: [], goal: 'Score five points before your opponent.',
    rules: [
      'Tap the table to serve. Watch the bounce ring on your half, then tap as the ball bounces for a steady Drive.',
      'Your paddle tracks the incoming ball. Steer sideways to take control. Push up for a shorter return or down for a deeper bounce.',
      'Swipe sideways for spin or up for a Smash. Try changing sides to catch your opponent moving the wrong way.',
      'Use arrows to move and aim, A and D to spin, W to smash and S to drive.',
    ],
    houseRules: ['Serve changes every two points. Finish a match for 10 stars or win for 25. Spend them in Football or Volleyball Skills.'],
  },
];
