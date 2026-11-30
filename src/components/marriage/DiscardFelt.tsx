import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DENSE_CARD, PlayingCard } from '@/src/components/PlayingCard';
import type { MarriageCard } from '@/src/games/marriage/deck';
import { discardSpots, middleDiscardSpot, type DiscardSpot } from '@/src/games/marriage/discardLayout';
import type { CardAnchor } from '../CardTransfer';
import { CardDragGesture, type CardDragPoint } from '../CardDragGesture';

export function DiscardFelt({ cards, positions, pending, lifted, drawEnabled, choosing, grouping, declaring, onDraw, onDrag, onDrop, onPlace, feltRef, cardRef, compact, dense, note }: {
  cards: MarriageCard[];
  positions: Record<string, DiscardSpot>;
  pending?: DiscardSpot;
  lifted?: boolean;
  drawEnabled: boolean;
  choosing: boolean;
  grouping: boolean;
  declaring?: boolean;
  onDraw: () => void;
  onDrag: (card: MarriageCard, point: CardDragPoint) => void;
  onDrop: (point?: CardDragPoint) => void;
  onPlace: (spot: DiscardSpot) => void;
  feltRef: (node: CardAnchor | null) => void;
  cardRef: (node: CardAnchor | null) => void;
  compact?: boolean;
  dense?: boolean;
  note?: string;
}) {
  const topIndex = cards.length - 1;

  return <View style={styles.area}>
    <View ref={feltRef} collapsable={false} style={[styles.felt, compact && styles.compact, dense && styles.dense, (choosing || grouping || declaring) && styles.choosing]}>
      {cards.map((card, index) => {
        const top = index === topIndex;
        const spot = positions[card.id] ?? middleDiscardSpot;
        const position = { left: `${spot.x * 100}%` as const, top: `${spot.y * 100}%` as const };
        if (top) return <View ref={pending ? undefined : cardRef} collapsable={false} key={card.id} style={[styles.slot, dense && styles.denseSlot, position, lifted && styles.hidden]}>
          <CardDragGesture enabled={drawEnabled && !choosing} onTap={onDraw} onDrag={point => onDrag(card, point)} onEnd={onDrop}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Draw from discard, ${cards.length} cards, ${card.rank} of ${card.suit} on top`}
              disabled={!drawEnabled || choosing} onPress={onDraw} style={dense ? DENSE_CARD : styles.top}>
              <PlayingCard card={card} compact dense={dense} highlighted />
            </Pressable>
          </CardDragGesture>
        </View>;

        return <View key={card.id} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={[styles.slot, dense && styles.denseSlot, position, { transform: [{ rotate: `${index % 2 === 0 ? -6 : 7}deg` }] }]}>
          <PlayingCard card={card} compact dense={dense} />
        </View>;
      })}
      {pending && <View ref={cardRef} collapsable={false} pointerEvents="none"
        style={[styles.slot, dense && styles.denseSlot, { left: `${pending.x * 100}%`, top: `${pending.y * 100}%` }]} />}
      {choosing && discardSpots.map(spot => (
        <Pressable key={spot.label} accessibilityRole="button" accessibilityLabel={`Throw ${spot.label.toLowerCase()}`}
          onPress={() => onPlace(spot)} style={[styles.target, { left: `${spot.x * 100}%`, top: `${spot.y * 100}%` }]}>
          <Text style={styles.targetText}>{spot.label}</Text>
        </Pressable>
      ))}
    </View>
    <Text numberOfLines={1} accessibilityLiveRegion={note ? 'polite' : undefined} style={styles.label}>
      {grouping ? 'Drop on felt to add group' : declaring ? 'Drop here to declare'
        : choosing ? 'Choose where to throw' : `Discard · ${cards.length}${note ? ` · ${note}` : ''}`}
    </Text>
  </View>;
}

const styles = StyleSheet.create({
  area: { flex: 1, minWidth: 0, alignItems: 'stretch' },
  felt: { height: 101, borderWidth: 1, borderColor: '#64977D', borderRadius: 24, backgroundColor: '#1F604C' },
  compact: { height: 80, backgroundColor: '#206C4E' },
  dense: { height: 66, borderRadius: 18 },
  choosing: { borderColor: '#F8DB93', backgroundColor: '#276B54' },
  slot: { position: 'absolute', width: 50, height: 70, marginLeft: -25, marginTop: -35 },
  denseSlot: { ...DENSE_CARD, marginLeft: -DENSE_CARD.width / 2, marginTop: -DENSE_CARD.height / 2 },
  top: { width: 50, height: 70 },
  hidden: { opacity: 0 },
  target: { position: 'absolute', zIndex: 2, elevation: 4, width: 51, height: 47, marginLeft: -25.5, marginTop: -23.5, borderRadius: 12, backgroundColor: '#FFE3A1', borderWidth: 2, borderColor: '#654826', alignItems: 'center', justifyContent: 'center' },
  targetText: { color: '#3F3223', fontSize: 11, fontWeight: '900' },
  label: { color: '#FFF8EA', textAlign: 'center', fontSize: 11, fontWeight: '800', marginTop: 3 },
});
