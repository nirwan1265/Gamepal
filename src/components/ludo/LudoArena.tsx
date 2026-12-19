import { nameBadge, playerHighlight } from '@/src/components/playerHighlight';
import { DiceCup, type RollStyle } from '../dice/DiceTray';
import { StyleSheet, Text, View } from 'react-native';
import { TableSeatAvatar } from '../TableSeatAvatar';
import { LudoBoard } from '../LudoBoard';
import { useWidePlay } from '../PlayColumns';
import { boardRules, COLORS, type BoardSize, type Ludo } from '@/src/games/ludo/engine';
import type { LudoFrame } from './useLudoPlayback';

// Keep the classic seats aligned with their yards. Six-arm side seats sit at the outside edges.
const SEAT_ROWS: Record<BoardSize, [number[], number[]]> = {
  4: [[1, 2], [0, 3]],
  6: [[4, 5, 0], [3, 2, 1]],
};

type Props = {
  game: Ludo;
  frame: LudoFrame | null;
  lastFace?: number;
  canRoll: boolean;
  movableTokens: readonly number[];
  onRoll: (style: RollStyle) => void;
  onMove: (token: number) => void;
};

export function LudoArena({ game, frame, lastFace, canRoll, movableTokens, onRoll, onMove }: Props) {
  const { wide, boardSize } = useWidePlay();
  const { finish } = boardRules(game.boardSize);
  const current = game.players[game.current];
  const [top, bottom] = SEAT_ROWS[game.boardSize];

  function seatRow(row: number[]) {
    return <View style={s.seats}>{row.map(color => {
      const player = game.players.find(seat => seat.color === color);
      if (!player) return <View key={color} style={s.seatSlot} />;

      const active = game.winner === undefined && color === current.color;
      const home = player.tokens.filter(token => token === finish).length;
      return <View key={color} accessible
        accessibilityLabel={`${player.name}, ${COLORS[color]}, ${home} of 4 home${active ? ', current turn' : ''}`}
        style={[s.seatSlot, s.seat, game.boardSize === 6 && s.sixSeat, active && s.activeSeat]}>
        <TableSeatAvatar seat={game.players.indexOf(player)} compact active={active} />
        <View style={game.boardSize === 6 ? s.sixSeatText : s.seatText}>
          <Text numberOfLines={1} style={[s.name, nameBadge, playerHighlight[COLORS[color]]]}>{player.name}</Text>
          <Text numberOfLines={1} style={[s.progress, active && s.turnTag]}>
            {active ? `${home}/4 · Turn` : `${home}/4 home`}
          </Text>
        </View>
      </View>;
    })}</View>;
  }

  const board = <View style={[s.rim, wide && { flex: 1, maxWidth: boardSize - 4 }]}>
    <LudoBoard game={game} frame={frame} movableTokens={movableTokens} onMove={onMove} />
  </View>;
  const dock = game.winner === undefined && <DiceCup
    enabled={canRoll} onRoll={onRoll} rolling={!!frame?.rolling || !!frame?.toss}
    face={frame?.toss ? lastFace : frame?.face ?? lastFace} />;

  return <View style={[s.arena, wide ? s.wideArena : s.portraitArena]}>
    {wide ? <>
      {board}
      <View style={s.side}>
        {seatRow(top)}
        {seatRow(bottom)}
        {dock}
      </View>
    </> : <>
      {seatRow(top)}
      {board}
      {seatRow(bottom)}
      {dock}
    </>}
  </View>;
}

const s = StyleSheet.create({
  arena: {
    backgroundColor: '#19382F', borderColor: '#315147', borderWidth: 1,
    borderRadius: 22, padding: 8, gap: 8,
  },
  portraitArena: { padding: 4, gap: 5 },
  wideArena: { flexDirection: 'row', alignItems: 'center' },
  side: { flex: 1, minWidth: 0, gap: 6 },
  seats: { flexDirection: 'row', gap: 6 },
  seatSlot: { flex: 1, minWidth: 0 },
  seat: {
    flexDirection: 'row', alignItems: 'center', minHeight: 46, gap: 6, padding: 5,
    borderWidth: 1, borderColor: '#526B5D', borderRadius: 11, backgroundColor: '#234539',
  },
  sixSeat: { flexDirection: 'column', gap: 3 },
  activeSeat: { borderColor: '#ffcf59', borderWidth: 2, padding: 4, backgroundColor: '#4d3d76' },
  seatText: { flex: 1, minWidth: 0, alignItems: 'flex-start' },
  sixSeatText: { width: '100%', alignItems: 'center' },
  name: { fontSize: 14 },
  progress: { color: '#CEE0D3', fontSize: 13, fontWeight: '600' },
  turnTag: { color: '#FFE09C', fontWeight: '900' },
  rim: {
    alignSelf: 'center', width: '100%', maxWidth: 572, padding: 4,
    backgroundColor: '#C19158', borderColor: '#805837', borderWidth: 2, borderRadius: 8,
  },
});
