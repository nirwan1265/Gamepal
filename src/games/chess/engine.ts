import { Chess, DEFAULT_POSITION, SQUARES, type Color, type Move, type Square } from 'chess.js';

export const CHESS_RULES = { id: 'gamepal-chess-v1', repetitions: 3, drawHalfMoves: 100 } as const;
export const PROMOTIONS = ['q', 'r', 'b', 'n'] as const;
export const PIECE_NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' } as const;
export const COLOR_NAMES = { w: 'White', b: 'Black' } as const;

export type Promotion = typeof PROMOTIONS[number];
export type ChessMove = { from: Square; to: Square; promotion?: Promotion };
type DrawReason = 'Stalemate' | 'Insufficient material' | 'Threefold repetition' | 'Fifty-move rule';
type ChessResult = { winner: Color; reason: 'Checkmate' } | { winner: 'draw'; reason: DrawReason };
export type ChessGame = {
  fen: string;
  positions: Readonly<Record<string, number>>;
  lastMove?: { from: Square; to: Square; san: string };
  result?: ChessResult;
};

export function opposite(color: Color): Color {
  return color === 'w' ? 'b' : 'w';
}

export function positionKey(fen: string) {
  return fen.split(' ', 4).join(' ');
}

export function drawReason(board: Chess, repetitions: number, halfMoves: number): DrawReason | undefined {
  if (board.isInsufficientMaterial()) return 'Insufficient material';
  if (repetitions >= CHESS_RULES.repetitions) return 'Threefold repetition';
  if (halfMoves >= CHESS_RULES.drawHalfMoves) return 'Fifty-move rule';
}

function resultFor(board: Chess, fen: string, repetitions: number): ChessResult | undefined {
  if (board.isCheckmate()) return { winner: opposite(board.turn()), reason: 'Checkmate' };
  const reason = board.isStalemate() ? 'Stalemate' : drawReason(board, repetitions, Number(fen.split(' ')[4]));
  if (reason) return { winner: 'draw', reason };
}

export function createChessGame(setup = DEFAULT_POSITION): ChessGame {
  const board = new Chess(setup);
  const fen = board.fen();
  return { fen, positions: { [positionKey(fen)]: 1 }, result: resultFor(board, fen, 1) };
}

export function legalChessMove(move: Move): ChessMove {
  return { from: move.from, to: move.to, promotion: move.promotion as Promotion | undefined };
}

export function playChess(game: ChessGame, move: ChessMove): ChessGame {
  if (game.result) throw new Error('This game is complete.');
  const board = new Chess(game.fen);
  const accepted = board.move(move);
  const fen = board.fen();
  const key = positionKey(fen);
  const count = (game.positions[key] ?? 0) + 1;
  return {
    fen,
    positions: { ...game.positions, [key]: count },
    lastMove: { from: accepted.from, to: accepted.to, san: accepted.san },
    result: resultFor(board, fen, count),
  };
}

export function chessView(game: ChessGame) {
  const board = new Chess(game.fen);
  const turn = board.turn();
  const checkedKing = board.isCheck() ? board.findPiece({ type: 'k', color: turn })[0] : undefined;
  return {
    turn,
    checkedKing,
    squares: board.board().flat().map((piece, index) => ({ square: SQUARES[index], piece })),
    moves: game.result ? [] : board.moves({ verbose: true }).map(legalChessMove),
  };
}
