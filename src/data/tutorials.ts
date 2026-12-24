// Each rehearsal has a visible control and an observable outcome.
type Lesson = [control: string, instruction: string, outcome: string];
export const tutorials: Record<string, Lesson[]> = {
  marriage: [
    ['Stock', 'Start your turn by drawing from the face-down stock.', 'One card joins your hand. You can now group or discard.'],
    ['Groups', 'Select cards that form a clean opening group and open Groups.', 'Your opening groups build toward qualifying to see maal.'],
    ['6♦', 'Double-tap a loose card in your real hand to discard. Try the discard here.', 'The 6♦ lands face up for the next player.'],
  ],
  'call-break': [
    ['3', 'You think you can win three tricks. Choose your call.', 'Your target for this deal is three tricks.'],
    ['K♥', 'A heart was led and the 9♥ is winning. Play your king of hearts.', 'You followed suit and took the lead in this trick.'],
  ],
  flash: [
    ['Peek', 'Tap a face-down card to look at it.', 'You are now playing seen. Check the new minimum wager.'],
    ['Call', 'Match the minimum stake to stay in.', 'Your chips enter the pot. Pack on a later turn if you want to leave the hand.'],
  ],
  kitti: [
    ['Group', 'Select three of your nine cards, then tap Group.', 'Those cards form one hand. Repeat for your other two groups.'],
    ['Group A', 'After committing your split, play your strongest group first.', 'Everyone shows A before moving to B. Win consecutive showings to take the pot.'],
  ],
  'twenty-nine': [
    ['Bid 17', 'Your partner sits opposite. Raise an opening bid of 16.', 'If you win the auction, you choose the hidden trump suit.'],
    ['J♣', 'Clubs were led and you hold their jack. Follow suit.', 'The jack is the highest club and is worth three points if your team takes the trick.'],
  ],
  joker: [
    ['Discard', 'Select two queens, then discard the pair.', 'Both queens leave your hand. Suits can differ.'],
    ['Face-down card', 'On your draw, pick from the next clockwise hand.', 'Look for another pair. The last player holding the joker loses.'],
  ],
  'in-between': [
    ['Bet', 'Your posts are 3 and queen. Bet that the next rank falls between them.', 'An 8 appears in this example. You win your stake from the pot.'],
    ['Pass', 'On a later turn the gap is narrow. Skip the wager.', 'The next player takes a turn.'],
  ],
  dhumbal: [
    ['Stock', 'Draw a card, then select a high card to shed.', 'Discarding the high card can bring your hand total down.'],
    ['Call', 'On your next turn your hand totals four. Call before drawing.', 'Hands are compared. You need a lower total than every opponent.'],
  ],
  jutpatti: [
    ['Stock', 'You have two pairs and an unpaired nine. Draw a sixth card.', 'In this example you draw another nine and complete the third pair.'],
    ['Declare Jut', 'Declare while all six cards are paired.', 'The three pairs are revealed and you win the round.'],
  ],
  ludo: [
    ['Roll', 'Roll the die to see which tokens can move.', 'In this example a six lets a token leave the yard.'],
    ['Yard token', 'Tap the legal token you want to move.', 'It moves onto its starting square. Bring all your tokens home to win.'],
  ],
  'snakes-and-ladders': [
    ['Roll', 'Roll to show your landing square.', 'The destination lights up on the board.'],
    ['Landing square', 'Drag your token to that square in manual mode.', 'If a ladder starts there you climb. A snake head sends you down.'],
  ],
  chess: [
    ['Pawn on e2', 'As White, select the pawn in front of your king.', 'The legal opening destinations are e3 and e4.'],
    ['e4', 'Choose e4 to advance two squares.', 'Black moves next. Protect your king and work toward checkmate.'],
  ],
  baghchal: [
    ['Empty intersection', 'As Goats, place a reserve goat on a vacant point.', 'The goat stays there during placement. Watch for a tiger with an empty landing point beyond it.'],
    ['Tiger', 'As Tigers, select a tiger beside a goat.', 'When the connected point beyond is empty, you can jump there to capture the goat.'],
  ],
  carrom: [
    ['Striker', 'Position the striker on your baseline.', 'The aim line helps you see the first piece in your path.'],
    ['Release', 'Pull back to aim toward a piece, then release.', 'The striker travels along the shot line. Adjust the next angle to send your colour toward a pocket.'],
  ],
  football: [
    ['Joystick', 'Move the stick a little to jog. Push it farther to sprint.', 'Sprinting pushes the ball farther ahead and gives a defender a chance to tackle.'],
    ['Pass · S', 'Aim toward a teammate and tap Pass.', 'A ground pass goes their way. Hold for a through ball or double-tap for a one-two.'],
    ['Lob · A', 'Use Lob to lift a pass over a defender.', 'The receiver can shoot first time while the cross is in the air.'],
    ['Shoot · D', 'Hold Shoot while moving, then release near red.', 'A stronger shot curls toward goal. A quick tap takes a quicker finish.'],
    ['Tackle · D', 'Out of possession, approach from the front or side.', 'Tackle attempts a short poke. Slide (A) reaches farther. Switch (S) changes defender.'],
    ['Switch · S', 'When their team has the ball, switch to a teammate who can challenge.', 'The selection moves to your next defender. You steer that player.'],
    ['Slide · A', 'Line up with an exposed ball and use Slide.', 'Your player slides feet first. Hitting the player first can give away a foul.'],
    ['Power · Q W E', 'Tap Power to choose your three powers.', 'Swipe left to defend, up to pass or right to shoot. Each direction has its own timer.'],
  ],
  volleyball: [
    ['Float · S', 'Aim the dots with the stick and serve.', 'The ball crosses toward the receiving team.'],
    ['Bump · S', 'Move to the yellow marker and bump as the ball reaches your forearms.', 'Your teammate gets a pass they can set. Dive (A) can save a low ball.'],
    ['Set · S', 'On a setup touch, hold Set and release.', 'A longer hold produces a higher arc and gives your hitter time to approach.'],
    ['Jump · W', 'Move into range as the set drops, then jump.', 'You rise beside the ball. You still choose when to swing.'],
    ['Spike · D', 'Strike while the ball is above your shoulder.', 'The spike drives across the net. On defence, time Block (W) against their hitter.'],
  ],
  'table-tennis': [
    ['Tap table', 'Tap the table to serve from the near end.', 'The serve bounces on your half and then on the far half.'],
    ['Drive · S', 'Watch the ring on your half. Tap around the bounce.', 'Your paddle tracks the incoming ball and drives it back. The stick takes over positioning.'],
    ['Left spin · A', 'Swipe left or tap Left to bend the ball.', 'The ball curves. Swipe right or tap Right (D) for the opposite spin.'],
    ['Smash · W', 'Swipe up or tap Smash when the return is in reach.', 'Your faster shot gives the opponent less time. First to five wins.'],
  ],
};
