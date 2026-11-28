import { Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { coordinates, EDGES, jumpMiddle, pointName } from '@/src/games/baghchal/board';
import { createBaghchal, legalMoves, play, trappedTigers, type Baghchal, type Side } from '@/src/games/baghchal/engine';
import { BAGHCHAL_HELP, BAGHCHAL_RULES } from '@/src/games/baghchal/rules';

export default function BaghchalScreen() {
  const [names, setNames] = useState({ goats: 'Player 1', tigers: 'Player 2' });
  const [game, setGame] = useState<Baghchal>();
  const [selected, setSelected] = useState<number>();
  const [help, setHelp] = useState(false);
  const [end, setEnd] = useState(false);
  const [error, setError] = useState('');
  const [size, setSize] = useState(320);
  const moves = game ? legalMoves(game) : [];
  const placing = game?.turn === 'goats' && game.placed < BAGHCHAL_RULES.goats;
  const destinations = moves.filter(m => placing ? m.from === null : m.from === selected);
  const name = (side: Side) => names[side].trim() || (side === 'goats' ? 'Player 1' : 'Player 2');
  function start(swap = false) {
    if (swap) setNames(n => ({ goats: n.tigers, tigers: n.goats }));
    setGame(createBaghchal()); setSelected(undefined); setEnd(false); setError('');
  }
  function tap(point: number) {
    if (!game || game.result) return;
    const move = destinations.find(m => m.to === point);
    if (move) {
      try { setGame(play(game, move)); setSelected(undefined); setError(''); }
      catch (e) { setError((e as Error).message); }
    } else if (!placing && game.board[point] === game.turn) {
      setSelected(point === selected ? undefined : point);
      setError(moves.some(m => m.from === point) ? '' : 'That piece is blocked. Choose another of your pieces.');
    } else {
      setError(placing ? 'Place your next goat on an empty point. Existing goats cannot move yet.' :
        selected === undefined ? 'Choose one of your own pieces first.' : 'Follow a drawn line to a highlighted empty point.');
    }
  }
  function button(label: string, action: () => void) {
    return <Pressable accessibilityRole="button" onPress={action} style={s.button}><Text style={s.buttonText}>{label}</Text></Pressable>;
  }
  return <SafeAreaView edges={['bottom']} style={s.page}><Stack.Screen options={{ title: 'Baghchal' }}/>
    <ScrollView contentContainerStyle={s.content}>
      <Text style={s.eyebrow}>बाघचाल · TIGERS & GOATS</Text>
      {!game ? <>
        <Text style={s.title}>Four hunters. One herd.</Text>
        <Text style={s.copy}>A strategy game for two people sharing this device. No dice, no hidden hands: every move is your choice.</Text>
        <View style={s.card}><Text style={s.section}>G · Goats build the trap</Text><Text style={s.copy}>Place twenty goats, one at a time. Then move them along the lines. Block every tiger’s steps and jumps to win.</Text>
          <TextInput accessibilityLabel="Goat player name" value={names.goats} onChangeText={goats => setNames(n => ({ ...n, goats }))} style={s.input}/>
        </View>
        <View style={s.card}><Text style={s.section}>T · Tigers hunt</Text><Text style={s.copy}>Move one of four tigers, or jump over one goat into the empty point beyond. Capture five goats to win.</Text>
          <TextInput accessibilityLabel="Tiger player name" value={names.tigers} onChangeText={tigers => setNames(n => ({ ...n, tigers }))} style={s.input}/>
        </View>
        <Text style={s.copy}>Goats start. Legal destinations light up when you select a piece. A third repeated movement position or 400 total turns ends in a draw.</Text>
        {button('Start game · goats first', () => start())}
      </> : <>
        <Text style={s.title}>{game.result ? game.result.winner === 'draw' ? 'Game drawn' : name(game.result.winner) + ' wins!' : name(game.turn) + (game.turn === 'goats' ? ' · Goats' : ' · Tigers')}</Text>
        <Text style={s.phase}>{game.placed < 20 ? 'PHASE 1 · PLACE THE HERD' : 'PHASE 2 · MOVE THE HERD'} · TURN {game.ply + (game.result ? 0 : 1)}</Text>
        <View style={s.stats}>
          <View style={s.stat}><Text style={s.number}>{20 - game.placed}</Text><Text style={s.statLabel}>Goats to place</Text></View>
          <View style={s.stat}><Text style={s.number}>{game.captured}/5</Text><Text style={s.statLabel}>Goats captured</Text></View>
          <View style={s.stat}><Text style={s.number}>{trappedTigers(game)}/4</Text><Text style={s.statLabel}>Tigers trapped</Text></View>
        </View>
        <Text accessibilityLiveRegion="polite" style={s.notice}>{game.result ? game.result.reason : placing ?
          'Tap an empty + point to place one goat.' : selected === undefined ?
          'Choose a ' + (game.turn === 'goats' ? 'goat' : 'tiger') + ', then tap a highlighted destination.' :
          pointName(selected) + ' selected. + is a step; × is a capture. Tap the piece again to cancel.'}</Text>
        <View style={s.board} onLayout={e => setSize(e.nativeEvent.layout.width)}>
          {EDGES.map(([a, b]) => {
            const p = coordinates(a), q = coordinates(b);
            const ax = .1 + p.col * .2, ay = .1 + p.row * .2, bx = .1 + q.col * .2, by = .1 + q.row * .2;
            const length = Math.hypot(bx - ax, by - ay) * size;
            return <View key={a + '-' + b} pointerEvents="none" style={{ position: 'absolute', left: (ax + bx) * size / 2 - length / 2, top: (ay + by) * size / 2 - 1, width: length, height: 2, backgroundColor: '#8D7048', transform: [{ rotate: Math.atan2(by - ay, bx - ax) + 'rad' }] }}/>;
          })}
          {game.board.map((piece, point) => {
            const { row, col } = coordinates(point);
            const destination = destinations.find(m => m.to === point);
            const capture = destination?.from != null && jumpMiddle(destination.from, point) !== undefined;
            const chosen = selected === point;
            const last = game.lastMove?.to === point;
            const label = pointName(point) + ', ' + (piece === 'tigers' ? 'Tiger' : piece === 'goats' ? 'Goat' : 'empty') + (chosen ? ', selected' : '') + (destination ? capture ? ', capture here' : placing ? ', place goat here' : ', move here' : '');
            return <Pressable key={point} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: chosen, disabled: !!game.result }} disabled={!!game.result} onPress={() => tap(point)} style={[s.point, { left: (.1 + col * .2) * size - 22, top: (.1 + row * .2) * size - 22 }, chosen && s.selected]}>
              <View style={[s.piece, piece === 'tigers' ? s.tiger : piece === 'goats' ? s.goat : destination ? s.destination : s.empty, last && s.last]}>
                <Text style={[s.symbol, (!piece && destination || piece === 'tigers') && s.light]}>{piece === 'tigers' ? 'T' : piece === 'goats' ? 'G' : destination ? capture ? '×' : '+' : '·'}</Text>
              </View>
              <Text style={s.coordinate}>{pointName(point)}</Text>
            </Pressable>;
          })}
        </View>
        <Text style={s.copy}>T Tigers · G Goats · + Legal step/place · × Capture{'\n'}Outlined point = last move. Pieces sit on the intersections.</Text>
        <Text accessibilityLiveRegion="polite" style={s.message}>{game.message}</Text>
        {!!error && <Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text>}
        {!game.result && <Text style={s.tip}>{game.turn === 'goats' ? 'Goat tip: a goat blocks a tiger only if the landing point behind it is blocked too. Watch for jumps!' : 'Tiger tip: captures are optional. Keep escape routes open, even if a goat looks tempting.'}</Text>}
        {game.result ? <>{button('Play again · swap sides', () => start(true))}{button('Back to setup', () => setGame(undefined))}</> :
          end ? <View style={s.card}><Text style={s.copy}>End this unfinished game? No winner will be recorded.</Text>{button('End game', () => { setGame(undefined); setEnd(false); })}{button('Keep playing', () => setEnd(false))}</View> : button('Leave game', () => setEnd(true))}
      </>}
      {button(help ? 'Hide how to play' : 'How to play · beginner guide', () => setHelp(h => !h))}
      {help && <View style={s.card}>{BAGHCHAL_HELP.map((text, i) => <Text key={text} style={s.copy}>{i + 1}. {text}</Text>)}</View>}
    </ScrollView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F4ECDD' }, content: { padding: 16, gap: 12, maxWidth: 680, width: '100%', alignSelf: 'center' },
  eyebrow: { color: '#8C3A2B', fontSize: 12, fontWeight: '800', letterSpacing: 1.3 }, title: { fontSize: 28, fontWeight: '900', color: '#17261F' },
  copy: { fontSize: 15, lineHeight: 22, color: '#33443A' }, section: { fontSize: 20, fontWeight: '800', color: '#17261F' },
  card: { padding: 16, gap: 12, borderRadius: 16, backgroundColor: '#FFFBF3' }, input: { minHeight: 48, padding: 12, borderWidth: 1, borderColor: '#88765C', borderRadius: 10, color: '#17261F' },
  button: { minHeight: 48, padding: 12, borderRadius: 12, backgroundColor: '#D5A94E', alignItems: 'center', justifyContent: 'center' }, buttonText: { color: '#17261F', fontWeight: '800', fontSize: 15 },
  phase: { color: '#566348', fontWeight: '800', fontSize: 11 }, stats: { flexDirection: 'row', gap: 6 }, stat: { flex: 1, padding: 10, backgroundColor: '#FFFBF3', borderRadius: 12, alignItems: 'center' }, number: { fontSize: 23, fontWeight: '900', color: '#17261F' }, statLabel: { fontSize: 11, color: '#425047', textAlign: 'center' },
  notice: { padding: 12, backgroundColor: '#DCEBDD', borderRadius: 12, fontSize: 15, lineHeight: 21, color: '#163E2A', fontWeight: '700' },
  board: { width: '100%', maxWidth: 520, aspectRatio: 1, alignSelf: 'center', backgroundColor: '#EBD1A4', borderRadius: 18 },
  point: { position: 'absolute', width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }, selected: { backgroundColor: '#196B52' },
  piece: { width: 31, height: 31, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1 }, tiger: { backgroundColor: '#8D3C19', borderColor: '#572713' }, goat: { backgroundColor: '#FFFDF4', borderColor: '#756340' }, empty: { backgroundColor: 'transparent', borderColor: 'transparent' }, destination: { backgroundColor: '#21634D', borderColor: '#164932' }, last: { borderWidth: 3, borderColor: '#244E94' },
  symbol: { fontSize: 20, fontWeight: '900', color: '#17261F' }, light: { color: '#FFFDF4' }, coordinate: { position: 'absolute', top: 38, fontSize: 9, color: '#17261F', backgroundColor: '#EBD1A4', paddingHorizontal: 2 },
  message: { fontSize: 14, lineHeight: 21, color: '#33443A' }, error: { color: '#9C2020', fontSize: 14 }, tip: { padding: 12, backgroundColor: '#FFF8EA', borderRadius: 12, color: '#68502A', fontSize: 14, lineHeight: 21 },
});
