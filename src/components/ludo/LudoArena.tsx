import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { AnimatedDie } from '../AnimatedDie';
import { LudoBoard, LUDO_COLORS } from '../LudoBoard';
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
  onRoll: () => void;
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
        <View style={[s.avatar, { backgroundColor: LUDO_COLORS[color] }]}>
          <Image source={require('../../../assets/icons/player.png')} style={s.person} />
        </View>
        <View style={game.boardSize === 6 ? s.sixSeatText : s.seatText}>
          <Text numberOfLines={1} style={s.name}>{player.name}</Text>
          <Text numberOfLines={1} style={[s.progress, active && s.turnTag]}>
            {active ? `${home}/4 · Turn` : `${home}/4 home`}
          </Text>
        </View>
      </View>;
    })}</View>;
  }

  const die = <AnimatedDie face={frame?.face ?? lastFace} rolling={frame?.rolling ?? false} />;
  const board = <View style={[s.rim, wide && { flex: 1, maxWidth: boardSize - 4 }]}>
    <LudoBoard game={game} frame={frame} movableTokens={movableTokens} onMove={onMove} />
  </View>;
  const dock = game.winner === undefined && <View style={s.dock}>
      <View style={s.turnText}>
        <Text accessibilityRole="header" style={s.dockTitle}>{current.name} · {COLORS[current.color]}</Text>
        <Text accessibilityLiveRegion="polite" style={s.instruction}>
          {movableTokens.length ? `Rolled ${game.die}. Tap a piece or drag it to its highlighted square.` : frame?.note ?? game.message}
        </Text>
      </View>
      {canRoll ? <Pressable accessibilityRole="button" accessibilityLabel="Roll dice" onPress={onRoll}
        style={({ pressed }) => [s.roll, pressed && s.pressed]}>
        {die}
        <Text style={s.rollLabel}>Roll dice</Text>
      </Pressable> : <View style={s.dieRest}>{die}</View>}
  </View>;

  return <View style={[s.arena, wide && s.wideArena]}>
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
  wideArena: { flexDirection: 'row', alignItems: 'center' },
  side: { flex: 1, minWidth: 0, gap: 6 },
  seats: { flexDirection: 'row', gap: 6 },
  seatSlot: { flex: 1, minWidth: 0 },
  seat: {
    flexDirection: 'row', alignItems: 'center', minHeight: 46, gap: 6, padding: 5,
    borderWidth: 1, borderColor: '#526B5D', borderRadius: 11, backgroundColor: '#234539',
  },
  sixSeat: { flexDirection: 'column', gap: 3 },
  activeSeat: { borderColor: '#F2C974', backgroundColor: '#345346' },
  avatar: {
    width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#E3EADC',
  },
  person: { width: 19, height: 19 },
  seatText: { flex: 1, minWidth: 0 },
  sixSeatText: { width: '100%', alignItems: 'center' },
  name: { color: '#FFF8EA', fontSize: 12, fontWeight: '800' },
  progress: { color: '#CEE0D3', fontSize: 11, fontWeight: '600' },
  turnTag: { color: '#FFE09C', fontWeight: '900' },
  rim: {
    alignSelf: 'center', width: '100%', maxWidth: 572, padding: 4,
    backgroundColor: '#C19158', borderColor: '#805837', borderWidth: 2, borderRadius: 8,
  },
  dock: {
    flexDirection: 'row', alignItems: 'center', minHeight: 88, gap: 8, padding: 6,
    backgroundColor: '#FFF8EA', borderRadius: 12,
  },
  turnText: { flex: 1, minWidth: 0, paddingLeft: 4, gap: 3 },
  dockTitle: { color: '#17261F', fontSize: 15, fontWeight: '900' },
  instruction: { color: '#33443A', fontSize: 13, lineHeight: 18, fontWeight: '600' },
  roll: {
    alignItems: 'center', justifyContent: 'center', minWidth: 78, minHeight: 76,
    gap: 2, padding: 4, backgroundColor: '#E9BE67', borderRadius: 10,
  },
  pressed: { opacity: 0.76 },
  rollLabel: { color: '#17261F', fontSize: 11, fontWeight: '900', textAlign: 'center' },
  dieRest: { alignItems: 'center', minWidth: 78 },
});
