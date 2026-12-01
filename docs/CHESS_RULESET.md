# Chess ruleset

**Preset `gamepal-chess-v1`**

Gamepal plays untimed chess with White moving first. Share a board with a second local player or play White or Black against the computer. Each turn uses the same legal move validator. The board marks the legal destinations when you tap or hold a piece. Tap a marked square, drag the piece there, or choose the move in the side panel's legal move list. You can flip the board.

The move rules follow [FIDE Laws of Chess, articles 3 and 5](https://handbook.fide.com/chapter/e012023). The game validates castling, en passant, and king safety. The player chooses queen, rook, bishop, or knight when promoting a pawn. Checkmate wins, and stalemate and insufficient material draw.

The casual preset automatically ends on the third occurrence of a position or 50 moves per side with no capture or pawn move. FIDE tournament play defines claims at those thresholds and automatic draws at five repetitions or 75 moves per side. Checkmate is evaluated before the draw rules. The app uses the material cases detected by the rules library. See [FIDE Laws of Chess, article 9](https://handbook.fide.com/chapter/e012023).

## Computer opponents

- **Easy** chooses randomly from the legal moves.
- **Medium** searches up to two half-moves and evaluates material and piece placement.
- **Hard** searches up to four half-moves and gives more weight to development, pawn advancement, and king placement.

The two search levels use alpha-beta pruning, yield between chunks of work, and keep their best completed search depth when a budget expires. They run offline and have no rating calibration.

## Implementation

`src/games/chess/engine.ts` wraps [chess.js](https://github.com/jhlywa/chess.js), which provides the legal move generator. Game state contains the current FEN, repetition counts, last move, and result. `computer.ts` searches copies from the public position. `src/components/chess/ChessBoard.tsx` renders the board and uses the shared drag gesture. `app/play/chess.tsx` handles setup, promotion, computer turns, and the result.
