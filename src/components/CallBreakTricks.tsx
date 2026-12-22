import { usePickupRefs } from './DeckStage';
import { CardBackArt } from './CardBackArt';
import { useCardSizes } from '@/src/components/TableScenery';
import { StyleSheet, Text, View } from 'react-native';
import { PlayingCard } from './PlayingCard';
import { useWidePlay } from './PlayColumns';
import type { CardAnchor } from './CardTransfer';
import type { PlayedCallBreakCard } from '@/src/games/callbreak/engine';
import { trickCardAnchor } from '@/src/games/callbreak/presentation';

export function TrickPile({ seat, count, anchor, receiving, compact, caption }: {
  seat: number;
  count: number;
  caption?: string;
  anchor: (node: CardAnchor | null) => void;
  receiving: boolean;
  compact?: boolean;
}) {
  // Reserve the next landing point before the four cards leave the felt.
  const { availableWidth } = useWidePlay();
  const pickup = usePickupRefs();
  const total = count + Number(receiving);
  const step = Math.min(8, 44 / Math.max(1, total - 1));
  const end = Math.max(0, total - 1) * step;
  return <View style={[styles.pile, compact && availableWidth >= 900 && styles.compactPile, receiving && styles.receiving]}>
    <View style={{ width: end + 17, height: total ? 22 : 0 }}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} ref={pickup?.({ seat, covers: caption ? 3 : 4 })} collapsable={false} style={[styles.back, { left: step * index }]}><CardBackArt /></View>
      ))}
      <View ref={anchor} collapsable={false} style={[styles.landing, { left: end }]} />
    </View>
    <Text style={styles.count}>{caption ?? (count === 1 ? '1 trick' : `${count} tricks`)}</Text>
  </View>;
}

export function TrickFelt({ viewer, incoming, trickNumber, cards, names, collecting, anchor, lastWinner, playArea, dropActive,
  heading = `Trick ${trickNumber}/13 · ♠ Trump`, testID = 'call-break-trick-felt' }: {
  viewer: number;
  incoming?: number;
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
  const { wide, availableHeight } = useWidePlay();
  const tight = wide && availableHeight < 430;
  const card = sizes.compact;
  const dx = card.width + (tight ? 6 : 18);
  const dy = card.height * .56;
  // Flight anchors are indexed by play order. Their positions follow the seats,
  // including the incoming card before it appears in the committed trick.
  const offsets = tight
    ? [[dx / 2, 9], [-1.5 * dx, 0], [-dx / 2, -9], [1.5 * dx, 0]]
    : [[0, dy], [-dx, 0], [0, -dy], [dx, 0]];
  return <View ref={playArea} collapsable={false} style={styles.felt} testID={testID}>
    {dropActive && <View pointerEvents="none" style={styles.dropOutline} testID="call-break-drop-highlight" />}
    <Text style={styles.heading}>{heading}{lastWinner ? `  ·  Last trick · ${lastWinner}` : ''}</Text>
    <View style={{ width: dx * 4, height: card.height + (tight ? 18 : 2 * dy) }}>
      {Array.from({ length: 4 }, (_, position) => {
        const entry = cards[position];
        const seat = entry?.playerId ?? (position === cards.length ? incoming : undefined);
        const side = ((seat ?? viewer) - viewer + 4) % 4;
        const [x, y] = offsets[side];
        return <View key={position} ref={anchor(trickCardAnchor(position))} collapsable={false}
          style={[styles.card, card, { marginLeft: x - card.width / 2, marginTop: y - card.height / 2 }]}>
          {entry && !collecting && <View accessible accessibilityLabel={`${names[entry.playerId]}, ${entry.card.rank} of ${entry.card.suit}`}
            style={{ transform: [{ rotate: ['4deg', '-9deg', '-4deg', '9deg'][side] }] }}>
            <PlayingCard pickupAngle={[4, -9, -4, 9][side]} card={entry.card} compact />
          </View>}
        </View>;
      })}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  felt: { width: '100%', alignItems: 'center', justifyContent: 'center', gap: 5 },
  dropOutline: { ...StyleSheet.absoluteFill, borderWidth: 2, borderRadius: 20, borderColor: '#FFD886' },
  heading: { color: '#FFF7E5', fontWeight: '800', fontSize: 13, paddingHorizontal: 9, paddingVertical: 2,
    backgroundColor: '#15142AD9', overflow: 'hidden', borderRadius: 9, textAlign: 'center' },
  card: { position: 'absolute', top: '50%', left: '50%', alignItems: 'center', justifyContent: 'center' },
  pile: { minHeight: 20, minWidth: 52, justifyContent: 'flex-end', alignItems: 'center', borderWidth: 1, borderColor: 'transparent', borderRadius: 8 },
  compactPile: { flexDirection: 'row', justifyContent: 'center', minHeight: 22, minWidth: 0, gap: 3 },
  receiving: { borderColor: '#F7D790', backgroundColor: '#78572D' },
  landing: { position: 'absolute', width: 17, height: 22 },
  back: { position: 'absolute', width: 17, height: 22, overflow: 'hidden', borderRadius: 3,
    borderWidth: 1, borderColor: '#F3CF85', backgroundColor: '#98372D' },
  count: { color: '#FFF0CE', fontSize: 13, fontWeight: '800', backgroundColor: '#15142AEF',
    paddingHorizontal: 4, borderRadius: 6, overflow: 'hidden' },
});
