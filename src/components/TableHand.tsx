import { Children, isValidElement, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { cardAdvance, fanDropIndex, placeInHand } from '@/src/games/handLayout';
import { CardDragGesture, type CardDragPoint } from './CardDragGesture';
import { measureAnchor } from './CardTransfer';
import { CardFanContext, DENSE_CARD } from './PlayingCard';
import { TableSeatAvatar } from './TableSeatAvatar';

type Reorder = {
  ids: readonly string[];
  onOrder: (ids: string[]) => void;
  onTap?: (id: string) => void;
};

type Drag = {
  source: number;
  startX: number;
  bounds: ReturnType<typeof measureAnchor>;
};

function placeCard(order: Reorder, from: number, to: number) {
  if (from === to || !order.ids[to]) return;
  order.onOrder(placeInHand([...order.ids], order.ids[from], { target: order.ids[to], after: to > from }));
}

export function TableHand({ seat, name, active, children, empty, trailing, reorder }: {
  seat: number;
  name: string;
  active?: boolean;
  children?: ReactNode;
  empty?: string;
  trailing?: ReactNode;
  reorder?: Reorder;
}) {
  const [width, setWidth] = useState(0);
  const [preview, setPreview] = useState<{ source: number; offset: number; target: number }>();
  const rail = useRef<ComponentRef<typeof View>>(null);
  const drag = useRef<Drag | undefined>(undefined);
  const version = useRef(0);
  const cards = Children.toArray(children);
  const gap = cards.length > 2 ? -4 : 5;
  const advance = cardAdvance(width, DENSE_CARD.width, cards.length, gap);
  const order = reorder && reorder.ids.length === cards.length && cards.length > 1 ? reorder : undefined;
  const key = order ? JSON.stringify([seat, advance, order.ids]) : '';
  const live = useRef({ order, key });
  live.current = { order, key };

  useEffect(() => {
    setPreview(undefined);
    return () => {
      version.current++;
      drag.current = undefined;
    };
  }, [key]);

  function move(source: number, point: CardDragPoint, start: CardDragPoint) {
    if (!order) return;
    if (!drag.current) {
      version.current++;
      drag.current = { source, startX: start.x, bounds: measureAnchor(rail.current ?? undefined) };
    }
    if (drag.current.source !== source) return;
    const distance = point.x - drag.current.startX;
    const offset = Math.max(-source * advance, Math.min((cards.length - source - 1) * advance, distance));
    setPreview({ source, offset, target: fanDropIndex(source, distance, advance, cards.length) });
  }

  async function drop(source: number, point?: CardDragPoint) {
    const accepted = drag.current;
    if (accepted?.source !== source) return;
    drag.current = undefined;
    setPreview(undefined);
    if (!point || !order) return;
    const ticket = version.current;
    const bounds = await accepted.bounds;
    if (!bounds || ticket !== version.current || live.current.key !== key || !live.current.order) return;
    if (point.x < bounds.x - 12 || point.x > bounds.x + bounds.w + 12 ||
        point.y < bounds.y - 24 || point.y > bounds.y + bounds.h + 12) return;
    placeCard(live.current.order, source, fanDropIndex(source, point.x - accepted.startX, advance, cards.length));
  }

  return <View style={styles.hand} testID="table-hand">
    <View accessible accessibilityLabel={`Your seat, ${name}`} style={styles.avatar}>
      <TableSeatAvatar seat={seat} active={active} compact />
    </View>
    {cards.length > 0 ? <View ref={rail} collapsable={false} style={styles.cards} testID="table-hand-fan"
      onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {cards.map((card, index) => {
        const moving = order && preview?.source === index ? preview : undefined;
        const nudge = order ? (direction: -1 | 1) => {
          if (!drag.current) placeCard(order, index, index + direction);
        } : undefined;
        return <View key={isValidElement(card) ? card.key : index}
          style={[styles.cardSlot, index > 0 && { marginLeft: advance - DENSE_CARD.width, zIndex: index },
            moving && { zIndex: cards.length, transform: [{ translateX: moving.offset }, { translateY: -16 }] }]}>
          <CardFanContext.Provider value={{ advance, nudge }}>
            {order ? <CardDragGesture enabled onTap={() => order.onTap?.(order.ids[index])}
              onDrag={(point, start) => move(index, point, start)} onEnd={point => void drop(index, point)} onNudge={nudge}>
              {card}
            </CardDragGesture> : card}
          </CardFanContext.Provider>
        </View>;
      })}
      {preview && order && <View pointerEvents="none"
        style={[styles.dropMark, { left: preview.target * advance, zIndex: cards.length + 1 }]} />}
    </View> : <Text style={styles.empty}>{empty}</Text>}
    {trailing}
  </View>;
}

const styles = StyleSheet.create({
  hand: {
    flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4, paddingHorizontal: 5,
    backgroundColor: '#193C32', borderRadius: 12, borderWidth: 1, borderColor: '#A77842', minHeight: 50,
  },
  avatar: { width: 37, alignItems: 'center', flexShrink: 0 },
  cards: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', paddingTop: 8, paddingBottom: 4 },
  cardSlot: { width: DENSE_CARD.width, flexShrink: 0 },
  dropMark: { position: 'absolute', top: 6, bottom: 3, width: 2, borderRadius: 1, backgroundColor: '#FFD886' },
  empty: { flex: 1, color: '#FFF8EA', fontSize: 12, fontWeight: '700' },
});
