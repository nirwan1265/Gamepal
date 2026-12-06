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
  balance?: string;
  corner?: 'upperLeft' | 'upperRight' | 'lowerLeft' | 'lowerRight';
};

type Props = {
  seats: TableSeat[];
  viewer: number;
  current: number;
  renderSeatExtra?: (seat: TableSeat) => ReactNode;
  currentCardsRef?: (view: ComponentRef<typeof View> | null) => void;
  feltRef?: (view: ComponentRef<typeof View> | null) => void;
  feltOverlay?: ReactNode;
  dealer?: ReactNode;
  fill?: boolean;
  children: ReactNode;
};

const RAIL_SEAT_WIDTH = 82;

export function CardTable({ seats, viewer, current, renderSeatExtra, currentCardsRef, feltRef, feltOverlay, dealer, fill, children }: Props) {
  const { wide, short } = useWidePlay();
  const [width, setWidth] = useState(0);
  const rail = useRef<ComponentRef<typeof ScrollView>>(null);
  const ownIndex = seats.findIndex(seat => seat.id === viewer);
  const opponents = [...seats.slice(ownIndex + 1), ...seats.slice(0, ownIndex)];
  const corners = wide && !!dealer;
  const flankTable = wide && !corners && opponents.length > 1;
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
    const extra = renderSeatExtra?.(seat);
    const label = `${seat.name}, ${seat.status}${seat.balance !== undefined ? `, ${seat.balance} play money` : ''}${seat.seenMaal ? ', maal seen' : ''}${active ? ', current turn' : ''}`;
    const backs = <View ref={active ? currentCardsRef : undefined} collapsable={false} style={[styles.backs, wide && styles.wideBacks]}>
      {Array.from({ length: Math.min(seat.cards, 3) }, (_, card) => (
        <View key={card} style={[styles.back, wide && styles.wideBack,
          { left: wide ? card * 4 : 4 + card * 8, transform: [{ rotate: `${(card - 1) * 9}deg` }] }]} />
      ))}
    </View>;
    if (corners && seat.corner) {
      const onRight = seat.corner === 'upperRight' || seat.corner === 'lowerRight';
      return <View key={seat.id} pointerEvents="none" testID={`card-table-seat-${seat.id}`} style={[styles.corner, styles[seat.corner], onRight && styles.rightCorner]}>
        <View accessible accessibilityLabel={label} style={[styles.cornerBadge, active && styles.activeCorner, onRight && styles.rightBadge]}>
          <TableSeatAvatar seat={seat.id} active={active} seen={seat.seenMaal} large compact={short} />
          <View style={styles.seatCopy}>
            <Text numberOfLines={1} style={[styles.name, onRight && styles.rightText]}>{seat.name}</Text>
            {seat.balance !== undefined && <Text numberOfLines={1} style={[styles.balance, onRight && styles.rightText]}>{seat.balance}</Text>}
            <Text numberOfLines={1} style={[styles.status, active && styles.activeStatus, onRight && styles.rightText]}>{active ? `Playing · ${seat.status}` : seat.status}</Text>
          </View>
          {backs}
        </View>
        {extra && <View style={styles.cornerGroups}>{extra}</View>}
      </View>;
    }
    return (
      <View key={seat.id} accessible accessibilityLabel={label}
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
          {seat.balance !== undefined && <Text numberOfLines={1} style={styles.balance}>{seat.balance}</Text>}
          <Text numberOfLines={1} style={[styles.status, active && styles.activeStatus]}>{active ? 'Playing' : seat.status}</Text>
        </>}
        {backs}
        {extra}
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
      wide && narrow && styles.narrowFelt, wide && fill && styles.fill, corners && styles.cornerFelt]}>
      <View pointerEvents="none" style={styles.feltLine} />
      {!corners && (overflow ? (
        <ScrollView ref={rail} horizontal style={styles.rail} contentContainerStyle={styles.railContent}
          accessibilityLabel="Opponent seats" showsHorizontalScrollIndicator>
          {topSeats}
        </ScrollView>
      ) : across.length > 0 && <View style={styles.opponents}>{topSeats}</View>)}
      {flankTable ? <View style={styles.seatedRow}>
        {renderSeat(opponents[0], 0, true)}
        {center}
        {renderSeat(opponents[opponents.length - 1], opponents.length - 1, true)}
      </View> : center}
      {feltOverlay}
      {dealer && <View pointerEvents="none" style={styles.dealer}>{dealer}</View>}
      {corners && topSeats}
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
  balance: { color: '#F7D99A', fontWeight: '800', fontSize: 11, fontVariant: ['tabular-nums'] },
  dealer: { position: 'absolute', top: 7, left: '34%', right: '34%', alignItems: 'center' },
  cornerFelt: { minHeight: 142 },
  corner: { position: 'absolute', maxWidth: '37%', alignItems: 'flex-start', gap: 2 },
  upperLeft: { top: 8, left: 16 },
  upperRight: { top: 8, right: 16 },
  lowerLeft: { bottom: 8, left: 16 },
  lowerRight: { bottom: 8, right: 16 },
  rightCorner: { alignItems: 'flex-end' },
  cornerBadge: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 5, padding: 4, borderWidth: 1, borderColor: '#79A896', borderRadius: 12, backgroundColor: '#123F34' },
  activeCorner: { borderColor: '#F3CB7B' },
  rightBadge: { flexDirection: 'row-reverse' },
  rightText: { textAlign: 'right' },
  cornerGroups: { maxWidth: '100%' },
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
