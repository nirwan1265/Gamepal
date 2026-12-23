import { useCardSizes } from '@/src/components/TableScenery';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { PlayingCard } from '@/src/components/PlayingCard';
import type { MarriageCard } from '@/src/games/marriage/deck';
import { clearStockArea, discardPosition, discardSpotAt, firstDiscardSpot, type DiscardLanding, type DiscardSpot } from '@/src/games/marriage/discardLayout';
import type { CardAnchor } from '../CardTransfer';
import { CardDragGesture, type CardDragPoint } from '../CardDragGesture';

export const handOverlap = (cardHeight: number) => cardHeight + 8;

export function DiscardFelt({ cards, positions, pending, lifted, hintDraw, drawEnabled, choosing, highlighting, onDraw, onDrag, onDrop, onPlace, cardRef, viewer, seats, wide }: {
  cards: MarriageCard[];
  positions: Record<string, DiscardLanding>;
  pending?: DiscardLanding;
  lifted?: boolean;
  hintDraw?: boolean;
  drawEnabled: boolean;
  choosing: boolean;
  highlighting: boolean;
  onDraw: () => void;
  onDrag: (card: MarriageCard, point: CardDragPoint) => void;
  onDrop: (point?: CardDragPoint) => void;
  onPlace: (spot?: DiscardSpot) => void;
  cardRef: (node: CardAnchor | null) => void;
  viewer: number;
  seats: number;
  wide: boolean;
}) {
  const sizes = useCardSizes();
  const cardSize = wide ? sizes.dense : sizes.compact;
  const slot = { ...cardSize, marginLeft: -cardSize.width / 2, marginTop: -cardSize.height / 2 };
  const [size, setSize] = useState({ width: 0, height: 0 });
  function place(landing: DiscardLanding) {
    const projected = discardPosition(landing, viewer, seats, wide);
    const point = !wide && landing.recipient !== undefined && size.width > 0 ? clearStockArea(projected, size.width, size.height) : projected;
    const openHeight = wide ? Math.max(1, size.height - handOverlap(cardSize.height)) : size.height;
    const spotInFelt = discardSpotAt({ x: 0, y: 0, width: size.width, height: openHeight }, {
      x: Math.max(0, Math.min(size.width, point.x * size.width)), y: Math.min(openHeight, point.y * size.height),
    });
    const spot = spotInFelt ? { x: spotInFelt.x, y: spotInFelt.y * openHeight / size.height } : point;
    const stockDistance = Math.abs(spot.y * size.height - openHeight / 2);
    const overlapsStock = wide && size.width > 0 && Math.abs(spot.x - 0.5) * size.width < sizes.dense.width + 5 && stockDistance < sizes.dense.height + 12;
    const x = overlapsStock ? 0.5 + (spot.x < 0.5 ? -1 : 1) * (sizes.dense.width + 7) / size.width : spot.x;
    return { left: `${x * 100}%` as const, top: `${spot.y * 100}%` as const };
  }

  return <View pointerEvents="box-none" style={StyleSheet.absoluteFill} testID="marriage-discard-felt"
    onLayout={({ nativeEvent: { layout: { width, height } } }) => setSize({ width, height })}>
    {highlighting && <View pointerEvents="none" style={styles.highlight} />}
    {cards.map((card, index) => {
      const top = index === cards.length - 1;
      const landing = positions[card.id] ?? { point: firstDiscardSpot };
      const style = [styles.slot, slot, place(landing),
        { transform: [{ rotate: `${landing.angle ?? 0}deg` }] }];
      return top ? <View key={card.id} ref={pending ? undefined : cardRef} collapsable={false}
        style={[...style, lifted && styles.hidden]}>
        <CardDragGesture enabled={drawEnabled && !choosing} onTap={onDraw} onDrag={point => onDrag(card, point)} onEnd={onDrop}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Draw from discard, ${cards.length} cards, ${card.rank} of ${card.suit} on top`}
            disabled={!drawEnabled || choosing} onPress={onDraw} style={cardSize}>
            <PlayingCard card={card} pickupAngle={landing.angle} compact dense={wide} drawHint={hintDraw} />
          </Pressable>
        </CardDragGesture>
      </View> : <View key={card.id} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={style}>
        <PlayingCard card={card} pickupAngle={landing.angle} compact dense={wide} />
      </View>;
    })}
    {pending && <View ref={cardRef} collapsable={false} pointerEvents="none"
      style={[styles.slot, slot, place(pending)]} />}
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
  slot: { position: 'absolute' },
  hidden: { opacity: 0 },
  highlight: { ...StyleSheet.absoluteFill, borderWidth: 2, borderRadius: 30, borderColor: '#F8DB93', backgroundColor: '#296C5429' },
});
