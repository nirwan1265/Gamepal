import { Children, isValidElement, useEffect, useRef, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { cardAdvance, cardGridDropIndex, cardGridLayout, contains, fanDropIndex, placeInHand } from '@/src/games/handLayout';
import { CardDragGesture, type CardDragPoint } from './CardDragGesture';
import { measureAnchor } from './CardTransfer';
import { CardFanContext, DENSE_CARD, SHORT_CARD } from './PlayingCard';
import { TableSeatAvatar } from './TableSeatAvatar';

type Reorder = {
  ids: readonly string[];
  onOrder: (ids: string[]) => void;
  onTap?: (id: string) => void;
  onPointerTap?: (id: string) => void;
  dropTarget?: {
    accepts: (id: string) => boolean;
    dragTogether?: readonly string[];
    contains: (point: CardDragPoint) => Promise<boolean>;
    onDrop: (id: string, point: CardDragPoint) => void;
    onDragActive: (active: boolean) => void;
  };
};

type Drag = {
  source: number;
  start: CardDragPoint;
  bounds: ReturnType<typeof measureAnchor>;
  target?: Reorder['dropTarget'];
  companions?: readonly string[];
};

type Preview = { source: number; x: number; y: number; insertion?: number; companions?: readonly string[] };

function placeCard(order: Reorder, from: number, to: number) {
  if (from === to || !order.ids[to]) return;
  order.onOrder(placeInHand([...order.ids], order.ids[from], { target: order.ids[to], after: to > from }));
}

export function TableHand({ seat, name, active, children, empty, trailing, reorder, handRef, dropActive, fullTargets }: {
  seat: number;
  name: string;
  active?: boolean;
  children?: ReactNode;
  empty?: string;
  trailing?: ReactNode;
  reorder?: Reorder;
  handRef?: Ref<ComponentRef<typeof View>>;
  dropActive?: boolean;
  fullTargets?: boolean;
}) {
  const [width, setWidth] = useState(0);
  const [preview, setPreview] = useState<Preview>();
  const [held, setHeld] = useState<number>();
  const rail = useRef<ComponentRef<typeof View>>(null);
  const drag = useRef<Drag | undefined>(undefined);
  const version = useRef(0);
  const cards = Children.toArray(children);
  const gap = cards.length > 2 ? -4 : 5;
  const advance = cardAdvance(width, DENSE_CARD.width, cards.length, gap);
  const grid = fullTargets ? cardGridLayout(width, cards.length, SHORT_CARD, 4) : undefined;
  const order = reorder && reorder.ids.length === cards.length && (cards.length > 1 || reorder.dropTarget)
    ? reorder : undefined;
  const key = order ? JSON.stringify([seat, grid ? width : advance, order.ids, Boolean(order.dropTarget), order.dropTarget?.dragTogether]) : '';
  const live = useRef({ order, key });
  live.current = { order, key };

  useEffect(() => {
    setPreview(undefined);
    setHeld(undefined);
    return () => {
      version.current++;
      drag.current?.target?.onDragActive(false);
      drag.current = undefined;
    };
  }, [key]);

  function dropIndex(source: number, dx: number, dy: number) {
    return grid ? cardGridDropIndex(grid.slots, source, dx, dy) : fanDropIndex(source, dx, advance, cards.length);
  }

  function move(source: number, point: CardDragPoint, start: CardDragPoint) {
    if (!order) return;
    if (!drag.current) {
      version.current++;
      const id = order.ids[source];
      const target = order.dropTarget?.accepts(id) ? order.dropTarget : undefined;
      const companions = target?.dragTogether?.filter(other => other !== id);
      drag.current = { source, start, bounds: measureAnchor(rail.current ?? undefined), target, companions };
      target?.onDragActive(true);
    }
    if (drag.current.source !== source) return;
    const distance = point.x - drag.current.start.x;
    const lift = point.y - drag.current.start.y;
    if (drag.current.target && lift < -16 && !grid) {
      setPreview({ source, x: distance, y: lift - 8, companions: drag.current.companions });
      return;
    }
    if (grid) {
      setPreview({ source, x: distance, y: lift - 8, insertion: dropIndex(source, distance, lift) });
      return;
    }
    const offset = Math.max(-source * advance, Math.min((cards.length - source - 1) * advance, distance));
    setPreview({ source, x: offset, y: -16, insertion: fanDropIndex(source, distance, advance, cards.length) });
  }

  async function drop(source: number, point?: CardDragPoint) {
    const accepted = drag.current;
    if (accepted?.source !== source) return;
    drag.current = undefined;
    accepted.target?.onDragActive(false);
    setPreview(undefined);
    if (!point || !order) return;
    const ticket = version.current;
    const [bounds, onTarget] = await Promise.all([accepted.bounds, accepted.target?.contains(point)]);
    if (!bounds || ticket !== version.current || live.current.key !== key || !live.current.order) return;
    const currentOrder = live.current.order;
    const id = currentOrder.ids[source];
    if (!contains(bounds, point) && onTarget && currentOrder.dropTarget?.accepts(id)) {
      currentOrder.dropTarget.onDrop(id, point);
      return;
    }
    if (point.x < bounds.x - 12 || point.x > bounds.x + bounds.w + 12 ||
        point.y < bounds.y - 24 || point.y > bounds.y + bounds.h + 12) return;
    placeCard(currentOrder, source, dropIndex(source, point.x - accepted.start.x, point.y - accepted.start.y));
  }

  const companions = preview?.companions ?? [];
  return <View ref={handRef} collapsable={false} style={[styles.hand, dropActive && styles.dropActive]} testID="table-hand">
    <View accessible accessibilityLabel={`Your seat, ${name}`} style={styles.avatar}>
      <TableSeatAvatar seat={seat} active={active} compact />
    </View>
    {cards.length > 0 ? <View ref={rail} collapsable={false} style={[styles.cards, grid && { height: grid.height + 12 }]} testID="table-hand-fan"
      onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {cards.map((card, index) => {
        const companionIndex = order ? companions.indexOf(order.ids[index]) : -1;
        const offset = companionIndex < 0 ? 0 : companions.length - companionIndex;
        const moving = order && preview && (preview.source === index || offset > 0) ? preview : undefined;
        const nudge = order && cards.length > 1 ? (direction: -1 | 1) => {
          if (!drag.current) placeCard(order, index, index + direction);
        } : undefined;
        const slot = grid?.slots[index];
        return <View key={isValidElement(card) ? card.key : index}
          style={[styles.cardSlot, slot
            ? { position: 'absolute', left: slot.x, top: slot.y + 8 }
            : index > 0 && { marginLeft: advance - DENSE_CARD.width, zIndex: index },
            moving && { zIndex: cards.length + companions.length - offset, transform: [
              { translateX: moving.x + (moving.source - index) * advance - offset * 12 },
              { translateY: moving.y - offset * 4 },
            ] }]}>
          <CardFanContext.Provider value={slot ? { nudge } : { advance, nudge }}>
            {order ? <CardDragGesture enabled onTap={() => order.onTap?.(order.ids[index])}
              onPointerTap={slot || order.onPointerTap ? () => (order.onPointerTap ?? order.onTap)?.(order.ids[index]) : undefined}
              onContact={slot ? down => setHeld(down ? index : undefined) : undefined}
              onDrag={(point, start) => move(index, point, start)} onEnd={point => void drop(index, point)} onNudge={nudge}>
              {card}
            </CardDragGesture> : card}
            {slot && (held === index || moving || preview?.insertion === index) &&
              <View pointerEvents="none" style={styles.targetOutline} />}
          </CardFanContext.Provider>
        </View>;
      })}
      {!grid && preview?.insertion !== undefined && order && <View pointerEvents="none"
        style={[styles.dropMark, { left: preview.insertion * advance, zIndex: cards.length + 1 }]} />}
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
  dropActive: { borderColor: '#FFD886', backgroundColor: '#295849' },
  cards: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', paddingTop: 8, paddingBottom: 4 },
  cardSlot: { width: DENSE_CARD.width, flexShrink: 0 },
  targetOutline: { ...StyleSheet.absoluteFill, borderRadius: 7, borderWidth: 2, borderColor: '#FFD886' },
  dropMark: { position: 'absolute', top: 6, bottom: 3, width: 2, borderRadius: 1, backgroundColor: '#FFD886' },
  empty: { flex: 1, color: '#FFF8EA', fontSize: 12, fontWeight: '700' },
});
