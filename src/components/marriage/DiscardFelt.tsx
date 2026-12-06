import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { DENSE_CARD, PlayingCard } from '@/src/components/PlayingCard';
import type { MarriageCard } from '@/src/games/marriage/deck';
import { clearStockArea, discardPosition, discardSpotAt, firstDiscardSpot, type DiscardLanding, type DiscardSpot } from '@/src/games/marriage/discardLayout';
import type { CardAnchor } from '../CardTransfer';
import { CardDragGesture, type CardDragPoint } from '../CardDragGesture';

export function DiscardFelt({ cards, positions, pending, lifted, drawEnabled, choosing, highlighting, onDraw, onDrag, onDrop, onPlace, cardRef, dense, viewer, seats, wide }: {
  cards: MarriageCard[];
  positions: Record<string, DiscardLanding>;
  pending?: DiscardLanding;
  lifted?: boolean;
  drawEnabled: boolean;
  choosing: boolean;
  highlighting: boolean;
  onDraw: () => void;
  onDrag: (card: MarriageCard, point: CardDragPoint) => void;
  onDrop: (point?: CardDragPoint) => void;
  onPlace: (spot?: DiscardSpot) => void;
  cardRef: (node: CardAnchor | null) => void;
  dense?: boolean;
  viewer: number;
  seats: number;
  wide: boolean;
}) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  function place(landing: DiscardLanding) {
    const projected = discardPosition(landing, viewer, seats, wide);
    const point = landing.recipient === undefined || size.width <= 0 ? projected : clearStockArea(projected, size.width, size.height);
    const spot = discardSpotAt({ x: 0, y: 0, ...size }, { x: point.x * size.width, y: point.y * size.height }) ?? point;
    return { left: `${spot.x * 100}%` as const, top: `${spot.y * 100}%` as const };
  }

  return <View pointerEvents="box-none" style={StyleSheet.absoluteFill} testID="marriage-discard-felt"
    onLayout={({ nativeEvent: { layout: { width, height } } }) => setSize({ width, height })}>
    {highlighting && <View pointerEvents="none" style={styles.highlight} />}
    {cards.map((card, index) => {
      const top = index === cards.length - 1;
      const landing = positions[card.id] ?? { point: firstDiscardSpot };
      const style = [styles.slot, dense && styles.denseSlot, place(landing),
        { transform: [{ rotate: `${landing.angle ?? 0}deg` }] }];
      return top ? <View key={card.id} ref={pending ? undefined : cardRef} collapsable={false}
        style={[...style, lifted && styles.hidden]}>
        <CardDragGesture enabled={drawEnabled && !choosing} onTap={onDraw} onDrag={point => onDrag(card, point)} onEnd={onDrop}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Draw from discard, ${cards.length} cards, ${card.rank} of ${card.suit} on top`}
            disabled={!drawEnabled || choosing} onPress={onDraw} style={dense ? DENSE_CARD : styles.card}>
            <PlayingCard card={card} compact dense={dense} highlighted />
          </Pressable>
        </CardDragGesture>
      </View> : <View key={card.id} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={style}>
        <PlayingCard card={card} compact dense={dense} />
      </View>;
    })}
    {pending && <View ref={cardRef} collapsable={false} pointerEvents="none"
      style={[styles.slot, dense && styles.denseSlot, place(pending)]} />}
    {choosing && <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Throw onto the table"
      onPress={event => {
        if (Platform.OS === 'web') {
          const { clientX, clientY, detail } = event.nativeEvent as unknown as MouseEvent;
          const bounds = (event.currentTarget as unknown as HTMLElement).getBoundingClientRect();
          onPlace(detail === 0 ? undefined : discardSpotAt(bounds, { x: clientX, y: clientY }));
          return;
        }
        const { locationX, locationY } = event.nativeEvent;
        onPlace(discardSpotAt({ x: 0, y: 0, ...size }, { x: locationX, y: locationY }));
      }} />}
  </View>;
}

const styles = StyleSheet.create({
  card: { width: 50, height: 70 },
  slot: { position: 'absolute', width: 50, height: 70, marginLeft: -25, marginTop: -35 },
  denseSlot: { ...DENSE_CARD, marginLeft: -DENSE_CARD.width / 2, marginTop: -DENSE_CARD.height / 2 },
  hidden: { opacity: 0 },
  highlight: { ...StyleSheet.absoluteFill, borderWidth: 2, borderRadius: 30, borderColor: '#F8DB93', backgroundColor: '#296C5429' },
});
