export const BAGHCHAL_RULES = {
  id: 'nepali-baghchal-v1',
  goats: 20,
  captureTarget: 5,
  compulsoryCapture: false,
  chainCaptures: false,
  repetitionDraw: 3,
  turnLimit: 400,
} as const;

export const BAGHCHAL_HELP = [
  'One side controls four tigers (T), the other twenty goats (G). Play the computer or share the board with another player. Goats always start.',
  'First, place one goat on an empty intersection each goat turn. Tigers reply by moving one tiger. Placed goats stay still until all twenty have entered play.',
  'Move along the drawn lines to a neighbouring empty point. Some points have diagonals; others do not. Pieces belong on the intersections, not inside the squares.',
  'A tiger may jump over one neighbouring goat to an empty point directly beyond it, following a straight drawn line. The goat is captured. Only one jump per turn; capturing is optional.',
  'Once all twenty goats have been placed, move one goat along a line on each goat turn. Goats cannot jump, capture, or return after being captured.',
  'Tigers win at five captures. Goats win when no tiger can move on the tiger turn. If goats have no move on their turn, tigers win.',
  'This preset draws on the third occurrence of the same position and turn during movement, or after 400 turns total. A capture resets repetition counting.',
];
