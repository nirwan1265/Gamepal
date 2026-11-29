import { StyleSheet, Text, View } from 'react-native';
import { PlayingCard } from './PlayingCard';
import type { CardAnchor } from './CardTransfer';
import type { PlayedCallBreakCard } from '@/src/games/callbreak/engine';
import { trickCardAnchor } from '@/src/games/callbreak/presentation';

export function TrickPile({ count, anchor, receiving }: {
  count: number;
  anchor: (node: CardAnchor | null) => void;
  receiving: boolean;
}) {
  return <View style={[styles.pile, receiving && styles.receiving]}>
    <View ref={anchor} collapsable={false} style={styles.stack}>
      {Array.from({ length: Math.min(count > 0 ? count + 1 : 0, 4) }, (_, index) => (
        <View key={index} style={[styles.back, { left: 2 * index, top: 6 - 2 * index }]} />
      ))}
    </View>
    <Text style={styles.count}>{count} {count === 1 ? 'trick' : 'tricks'}</Text>
  </View>;
}

export function TrickFelt({ trickNumber, cards, names, collecting, anchor, lastWinner }: {
  trickNumber: number;
  cards: PlayedCallBreakCard[];
  names: string[];
  collecting: boolean;
  anchor: (name: string) => (node: CardAnchor | null) => void;
  lastWinner?: string;
}) {
  return <View style={styles.felt}>
    <Text style={styles.heading}>Trick {trickNumber}/13 · ♠ Trump</Text>
    <View style={styles.trick}>
      {Array.from({ length: 4 }, (_, position) => {
        const entry = cards[position];
        return <View key={position} style={styles.slot}>
          <Text numberOfLines={1} style={styles.playedBy}>{entry?.playerId !== undefined && !collecting ? names[entry.playerId] : ''}</Text>
          <View ref={anchor(trickCardAnchor(position))} collapsable={false} style={styles.card}>
            {entry && !collecting && <PlayingCard card={entry.card} compact />}
          </View>
        </View>;
      })}
    </View>
    <Text style={styles.status}>{lastWinner ? `Last trick · ${lastWinner}` : ' '}</Text>
  </View>;
}

const styles = StyleSheet.create({
  felt: { width: '100%', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 11, backgroundColor: '#205E4C', borderRadius: 20 },
  heading: { color: '#FFF7E5', fontWeight: '900', fontSize: 13 },
  trick: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 6 },
  slot: { width: 51, alignItems: 'center' },
  playedBy: { color: '#FFF8DF', minHeight: 15, fontWeight: '700', fontSize: 9, maxWidth: '100%' },
  card: { width: 50, height: 70, backgroundColor: '#17503F', borderColor: '#538E78', borderRadius: 8, borderWidth: 1 },
  status: { color: '#DCEDDE', fontSize: 10, fontWeight: '700', marginTop: 8, minHeight: 15 },
  pile: { minHeight: 39, minWidth: 52, justifyContent: 'flex-end', alignItems: 'center', borderWidth: 1, borderColor: 'transparent', borderRadius: 8 },
  receiving: { borderColor: '#F7D790', backgroundColor: '#78572D' },
  stack: { width: 29, height: 27 },
  back: { position: 'absolute', width: 21, height: 21, borderRadius: 3, borderWidth: 1, borderColor: '#F3CF85', backgroundColor: '#98372D' },
  count: { color: '#FFF0CE', fontSize: 10, fontWeight: '800' },
});
