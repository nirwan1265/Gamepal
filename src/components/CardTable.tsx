import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { TableSeatAvatar } from './TableSeatAvatar';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useWidePlay } from './PlayColumns';

export type TableSeat = {
  id: number;
  name: string;
  status: string;
  cards: number;
  seenMaal?: boolean;
};

type Props = {
  seats: TableSeat[];
  viewer: number;
  current: number;
  renderSeatExtra?: (seat: TableSeat) => ReactNode;
  currentCardsRef?: (view: ComponentRef<typeof View> | null) => void;
  feltRef?: (view: ComponentRef<typeof View> | null) => void;
  fill?: boolean;
  children: ReactNode;
};

const RAIL_SEAT_WIDTH = 82;

export function CardTable({ seats, viewer, current, renderSeatExtra, currentCardsRef, feltRef, fill, children }: Props) {
  const { wide, short } = useWidePlay();
  const [width, setWidth] = useState(0);
  const rail = useRef<ComponentRef<typeof ScrollView>>(null);
  const ownIndex = seats.findIndex(seat => seat.id === viewer);
  const opponents = [...seats.slice(ownIndex + 1), ...seats.slice(0, ownIndex)];
  const flankTable = wide && opponents.length > 1;
  const across = flankTable ? opponents.slice(1, -1) : opponents;
  const activeIndex = across.findIndex(seat => seat.id === current);
  const overflow = across.length > 4;
  const narrow = width > 0 && width < 470;
  const sideWidth = narrow ? Math.min(67, Math.max(46, (width - 246) / 2)) : short ? 67 : 84;
  const railSeatWidth = wide ? 128 : RAIL_SEAT_WIDTH;

  useEffect(() => {
    if (overflow && activeIndex >= 0) {
      rail.current?.scrollTo({ x: Math.max(0, activeIndex - 1) * railSeatWidth, animated: false });
    }
  }, [activeIndex, overflow, railSeatWidth]);

  function renderSeat(seat: TableSeat, index: number, side = false) {
    const active = seat.id === current;
    const outside = opponents.length > 2 && (index === 0 || index === opponents.length - 1);
    return (
      <View key={seat.id} accessible accessibilityLabel={`${seat.name}, ${seat.status}${seat.seenMaal ? ', maal seen' : ''}${active ? ', current turn' : ''}`}
        style={[styles.seat, wide && !side && styles.wideSeat, side && [styles.sideSeat, { width: sideWidth }],
          overflow && !side && { width: railSeatWidth, maxWidth: railSeatWidth, flexGrow: 0, flexBasis: 'auto' },
          !wide && !overflow && outside && styles.outsideSeat]}>
        {wide && !side ? <View style={styles.seatIdentity}>
          <TableSeatAvatar seat={seat.id} active={active} seen={seat.seenMaal} compact />
          <View style={styles.seatCopy}>
            <Text numberOfLines={1} style={styles.name}>{seat.name}</Text>
            <Text numberOfLines={1} style={[styles.status, active && styles.activeStatus]}>{active ? 'Playing' : seat.status}</Text>
          </View>
        </View> : <>
          <TableSeatAvatar seat={seat.id} active={active} seen={seat.seenMaal} compact={side} />
          <Text numberOfLines={1} style={styles.name}>{seat.name}</Text>
          <Text numberOfLines={1} style={[styles.status, active && styles.activeStatus]}>{active ? 'Playing' : seat.status}</Text>
        </>}
        <View ref={active ? currentCardsRef : undefined} collapsable={false} style={[styles.backs, wide && styles.wideBacks]}>
          {Array.from({ length: Math.min(seat.cards, 3) }, (_, card) => (
            <View key={card} style={[styles.back, wide && styles.wideBack,
              { left: wide ? card * 4 : 4 + card * 8, transform: [{ rotate: `${(card - 1) * 9}deg` }] }]} />
          ))}
        </View>
        {renderSeatExtra?.(seat)}
      </View>
    );
  }

  const topSeats = across.map((seat, index) => renderSeat(seat, index));
  const center = <View style={[styles.center, short && styles.shortCenter, wide && fill && styles.fillCenter,
    flankTable && styles.flankedCenter]}>{children}</View>;

  return <View style={[styles.rim, wide && styles.wideRim, short && styles.shortRim, wide && fill && styles.fill]}
    onLayout={wide ? event => setWidth(event.nativeEvent.layout.width) : undefined} testID="card-table">
    <Image pointerEvents="none" source={require('../../assets/boards/polished-maple.jpg')} resizeMode="cover" style={styles.grain} />
    <View ref={feltRef} collapsable={feltRef ? false : undefined} style={[styles.table, wide && styles.wideFelt, short && styles.shortFelt,
      wide && narrow && styles.narrowFelt, wide && fill && styles.fill]}>
      <View pointerEvents="none" style={styles.feltLine} />
      {overflow ? (
        <ScrollView ref={rail} horizontal style={styles.rail} contentContainerStyle={styles.railContent}
          accessibilityLabel="Opponent seats" showsHorizontalScrollIndicator>
          {topSeats}
        </ScrollView>
      ) : across.length > 0 && <View style={styles.opponents}>{topSeats}</View>}
      {flankTable ? <View style={styles.seatedRow}>
        {renderSeat(opponents[0], 0, true)}
        {center}
        {renderSeat(opponents[opponents.length - 1], opponents.length - 1, true)}
      </View> : center}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  rim: { borderRadius: 47, overflow: 'hidden', borderWidth: 3, borderColor: '#543824', padding: 6, backgroundColor: '#805438' },
  wideRim: { borderRadius: 58, padding: 5, borderColor: '#64402A' },
  shortRim: { borderWidth: 2, padding: 3, borderRadius: 36 },
  grain: { position: 'absolute', width: '100%', height: '100%', opacity: 0.45 },
  table: { borderRadius: 36, borderWidth: 2, borderColor: '#99663C', backgroundColor: '#16513F', paddingHorizontal: 5, paddingVertical: 6, overflow: 'hidden' },
  wideFelt: { paddingHorizontal: 19, paddingVertical: 4, borderRadius: 49, backgroundColor: '#176448' },
  shortFelt: { paddingVertical: 2, borderRadius: 31, borderWidth: 1 },
  narrowFelt: { paddingHorizontal: 8 },
  feltLine: { ...StyleSheet.absoluteFill, margin: 4, borderWidth: 1, borderColor: '#53917B', borderRadius: 31 },
  opponents: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-start', gap: 3 },
  rail: { flexGrow: 0 },
  railContent: { paddingBottom: 6 },
  seat: { flex: 1, maxWidth: 100, minWidth: 0, alignItems: 'center', paddingHorizontal: 1, gap: 1 },
  wideSeat: { maxWidth: 205, flexDirection: 'row', justifyContent: 'center', gap: 4, minHeight: 34 },
  sideSeat: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', gap: 2, paddingHorizontal: 2 },
  seatIdentity: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, gap: 4, maxWidth: '100%' },
  seatCopy: { flexShrink: 1, minWidth: 0 },
  outsideSeat: { marginTop: 12 },
  name: { color: '#FFF8EA', fontSize: 12, fontWeight: '800', maxWidth: '100%' },
  status: { color: '#C1DBCE', fontSize: 10, fontWeight: '600', maxWidth: '100%' },
  activeStatus: { color: '#FFE4AA', fontWeight: '800' },
  backs: { width: 39, height: 18 },
  wideBacks: { width: 21, height: 17 },
  back: { position: 'absolute', width: 14, height: 18, borderRadius: 3, borderWidth: 1, borderColor: '#F2CE87', backgroundColor: '#9B392F' },
  wideBack: { width: 11, height: 16 },
  center: { marginTop: 5, alignItems: 'center' },
  seatedRow: { flexDirection: 'row', alignItems: 'center', flexGrow: 1, gap: 3 },
  flankedCenter: { flex: 1, minWidth: 0 },
  shortCenter: { marginTop: 0 },
  fill: { flexGrow: 1 },
  fillCenter: { flexGrow: 1, justifyContent: 'center' },
});
