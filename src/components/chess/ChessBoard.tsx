import { useWallet } from '@/src/arcade/WalletProvider';
import { boards } from '@/src/arcade/shop';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Color, Piece, Square } from 'chess.js';
import { CardDragGesture, type CardDragPoint } from '@/src/components/CardDragGesture';
import type { CardAnchor } from '@/src/components/CardTransfer';
import { useTableDrag } from '@/src/components/useTableDrag';
import { chessSquareAt } from '@/src/games/chess/board';
import { COLOR_NAMES, PIECE_NAMES, type ChessGame, type chessView } from '@/src/games/chess/engine';

const glyphs = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟︎' };

export function ChessPiece({ piece, size }: { piece: Piece; size: number }) {
  return <Text style={[styles.piece, piece.color === 'w' ? styles.ivory : styles.walnut,
    { fontSize: size, lineHeight: size * 1.14 }]}>{glyphs[piece.type]}</Text>;
}

export function ChessBoard({ game, view, size, bottom, selected, enabled, onSquare, onMove }: {
  game: ChessGame;
  view: ReturnType<typeof chessView>;
  size: number;
  bottom: Color;
  selected?: Square;
  enabled: boolean;
  onSquare: (square: Square) => void;
  onMove: (from: Square, to: Square) => void;
}) {
  const skin = boards[useWallet().wallet.board];
  const board = useRef<CardAnchor>(null);
  const [pressed, setPressed] = useState<Square>();
  const cell = size / 8;
  const { source, position, move, drop, cancel } = useTableDrag<Square>(
    enabled ? game : undefined, () => board.current ?? undefined, board, { width: cell, height: cell },
  );
  useFocusEffect(useCallback(() => () => {
    cancel();
    setPressed(undefined);
  }, [cancel]));

  async function release(from: Square, point?: CardDragPoint) {
    const landing = await drop(from, point);
    if (!landing) return;
    const to = chessSquareAt(landing.point, landing.bounds, bottom);
    if (to && view.moves.some(candidate => candidate.from === from && candidate.to === to)) onMove(from, to);
  }

  const active = enabled ? source ?? pressed ?? selected : undefined;
  const legal = new Set(view.moves.filter(candidate => candidate.from === active).map(candidate => candidate.to));
  const squares = bottom === 'w' ? view.squares : [...view.squares].reverse();
  const lifted = source && squares.find(item => item.square === source)?.piece;

  return <View style={[styles.frame, { backgroundColor: skin.frame }]}>
    <View ref={board} collapsable={false} testID="chess-board" style={[styles.board, { width: size, height: size }]}>
      {squares.map(({ square, piece }, index) => {
        const row = Math.floor(index / 8), col = index % 8;
        const dark = (row + col) % 2 !== 0;
        const target = legal.has(square);
        const own = enabled && piece?.color === view.turn;
        const draggable = own && view.moves.some(candidate => candidate.from === square);
        const checked = view.checkedKing === square;
        const last = game.lastMove?.from === square || game.lastMove?.to === square;
        const label = [square, piece ? `${COLOR_NAMES[piece.color]} ${PIECE_NAMES[piece.type]}` : 'empty',
          checked && 'in check', target && (piece ? 'legal capture' : 'legal destination')].filter(Boolean).join(', ');
        const squareView: ReactNode = <Pressable accessibilityRole="button" accessibilityLabel={label}
          accessibilityState={{ selected: active === square }} disabled={!enabled} onPress={() => onSquare(square)}
          testID={`chess-square-${square}`}
          style={[styles.square, { width: cell, height: cell, backgroundColor: dark ? skin.dark : skin.light },
            last && (dark ? styles.darkLast : styles.lightLast), checked && styles.checked]}>
          {col === 0 && <Text accessible={false}
            style={[styles.coordinate, styles.rank, dark && styles.coordinateOnDark]}>{square[1]}</Text>}
          {row === 7 && <Text accessible={false}
            style={[styles.coordinate, styles.file, dark && styles.coordinateOnDark]}>{square[0]}</Text>}
          {piece && source !== square && <ChessPiece piece={piece} size={cell * .86} />}
          {target && <View pointerEvents="none" testID={`chess-legal-${square}`}
            style={piece ? styles.captureRing : [styles.target, { width: cell * .29, height: cell * .29 }]} />}
          {active === square && <View pointerEvents="none" style={styles.selected} />}
        </Pressable>;

        return draggable ? <CardDragGesture key={square} enabled style={{ width: cell, height: cell }}
          onTap={() => onSquare(square)}
          onContact={down => setPressed(previous => down ? square : previous === square ? undefined : previous)}
          onDrag={point => move(square, point)} onEnd={point => void release(square, point)}>
          {squareView}
        </CardDragGesture> : <View key={square}>{squareView}</View>;
      })}
      {!!lifted && <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        testID="chess-drag-preview"
        style={[styles.ghost, { width: cell, height: cell, transform: position.getTranslateTransform() }]}>
        <ChessPiece piece={lifted} size={cell * .94} />
      </Animated.View>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  frame: { alignSelf: 'center', padding: 5, borderRadius: 6, borderWidth: 1, borderColor: '#CC9860' },
  board: { flexDirection: 'row', flexWrap: 'wrap', position: 'relative' },
  square: { justifyContent: 'center', alignItems: 'center' },
  lightLast: { backgroundColor: '#E7C867' },
  darkLast: { backgroundColor: '#C89244' },
  checked: { backgroundColor: '#AE4A41' },
  coordinate: { position: 'absolute', color: '#583D2B', fontSize: 11, fontWeight: '900', lineHeight: 13 },
  coordinateOnDark: { color: '#FFF4D8' },
  rank: { left: 2, top: 0 },
  file: { right: 2, bottom: 0 },
  piece: { textAlign: 'center', includeFontPadding: false },
  ivory: { color: '#FFF8E5', textShadowColor: '#473023', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  walnut: { color: '#231A19', textShadowColor: '#F3D6A6', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 1 },
  target: { position: 'absolute', borderRadius: 20, borderWidth: 1, borderColor: '#C5EDDB', backgroundColor: '#215E49' },
  captureRing: { ...StyleSheet.absoluteFill, borderWidth: 3, borderRadius: 5, borderColor: '#164F3D' },
  selected: { ...StyleSheet.absoluteFill, borderWidth: 3, borderRadius: 4, borderColor: '#FCE28A' },
  ghost: { position: 'absolute', top: -4, left: 0, zIndex: 15, alignItems: 'center', justifyContent: 'center' },
});
