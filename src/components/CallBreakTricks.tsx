import { useCardSizes } from '@/src/components/TableScenery';
import { StyleSheet, Text, View } from 'react-native';
import { PlayingCard } from './PlayingCard';
import { useWidePlay } from './PlayColumns';
import type { CardAnchor } from './CardTransfer';
import type { PlayedCallBreakCard } from '@/src/games/callbreak/engine';
import { trickCardAnchor } from '@/src/games/callbreak/presentation';

export function TrickPile({ count, anchor, receiving, compact }: {
  count: number;
  anchor: (node: CardAnchor | null) => void;
  receiving: boolean;
  compact?: boolean;
}) {
  return <View style={[styles.pile, compact && styles.compactPile, receiving && styles.receiving]}>
    <View ref={anchor} collapsable={false} style={[styles.stack, compact && styles.compactStack]}>
      {Array.from({ length: Math.min(count > 0 ? count + 1 : 0, 4) }, (_, index) => (
        <View key={index} style={[styles.back, compact && styles.compactBack, { left: 2 * index, top: 6 - 2 * index }]} />
      ))}
    </View>
    <Text style={styles.count}>{count} {count === 1 ? 'trick' : 'tricks'}</Text>
  </View>;
}

export function TrickFelt({ trickNumber, cards, names, collecting, anchor, lastWinner, playArea, dropActive,
  heading = `Trick ${trickNumber}/13 · ♠ Trump`, testID = 'call-break-trick-felt' }: {
  trickNumber: number;
  cards: PlayedCallBreakCard[];
  names: string[];
  collecting: boolean;
  anchor: (name: string) => (node: CardAnchor | null) => void;
  lastWinner?: string;
  playArea?: (node: CardAnchor | null) => void;
  dropActive?: boolean;
  heading?: string;
  testID?: string;
}) {
  const sizes = useCardSizes();
  const { short } = useWidePlay();
  const card = short ? sizes.dense : sizes.compact;
  return <View ref={playArea} collapsable={false} style={[styles.felt, short && styles.shortFelt]} testID={testID}>
    {dropActive && <View pointerEvents="none" style={styles.dropOutline} testID="call-break-drop-highlight" />}
    <Text style={styles.heading}>{heading}</Text>
    <View style={[styles.trick, short && styles.shortTrick]}>
      {Array.from({ length: 4 }, (_, position) => {
        const entry = cards[position];
        return <View key={position} style={[styles.slot, { width: card.width }]}>
          <Text numberOfLines={1} style={styles.playedBy}>{entry?.playerId !== undefined && !collecting ? names[entry.playerId] : ''}</Text>
          <View ref={anchor(trickCardAnchor(position))} collapsable={false} style={[styles.card, card]}>
            {entry && !collecting && <PlayingCard card={entry.card} compact dense={short} />}
          </View>
        </View>;
      })}
    </View>
    <Text style={[styles.status, short && styles.shortStatus]}>{lastWinner ? `Last trick · ${lastWinner}` : ' '}</Text>
  </View>;
}

const styles = StyleSheet.create({
  felt: { width: '100%', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 11, backgroundColor: '#205E4C', borderRadius: 20 },
  shortFelt: { paddingVertical: 4 },
  dropOutline: { ...StyleSheet.absoluteFill, borderWidth: 2, borderRadius: 20, borderColor: '#FFD886' },
  heading: { color: '#FFF7E5', fontWeight: '900', fontSize: 16 },
  trick: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 6 },
  shortTrick: { marginTop: 3 },
  slot: { alignItems: 'center' },
  playedBy: { color: '#FFF8DF', minHeight: 15, fontWeight: '700', fontSize: 12, maxWidth: '100%' },
  card: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#17503F', borderColor: '#538E78', borderRadius: 8, borderWidth: 1 },
  status: { color: '#DCEDDE', fontSize: 13, fontWeight: '700', marginTop: 8, minHeight: 15 },
  shortStatus: { marginTop: 3, minHeight: 12 },
  pile: { minHeight: 39, minWidth: 52, justifyContent: 'flex-end', alignItems: 'center', borderWidth: 1, borderColor: 'transparent', borderRadius: 8 },
  compactPile: { flexDirection: 'row', justifyContent: 'center', minHeight: 22, minWidth: 0, gap: 3 },
  receiving: { borderColor: '#F7D790', backgroundColor: '#78572D' },
  stack: { width: 29, height: 27 },
  compactStack: { width: 19, height: 19 },
  back: { position: 'absolute', width: 21, height: 21, borderRadius: 3, borderWidth: 1, borderColor: '#F3CF85', backgroundColor: '#98372D' },
  compactBack: { width: 13, height: 13 },
  count: { color: '#FFF0CE', fontSize: 13, fontWeight: '800', backgroundColor: '#15142AEF',
    paddingHorizontal: 4, borderRadius: 6, overflow: 'hidden' },
});
