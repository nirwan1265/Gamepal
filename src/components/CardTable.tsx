import { useContext, useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { TableSeatAvatar } from './TableSeatAvatar';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CardHandRailHeight, useWidePlay } from './PlayColumns';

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

type Corner = NonNullable<TableSeat['corner']>;
type PerimeterSeat = Corner | 'left' | 'right' | 'across';
const perimeter: Readonly<Record<number, readonly PerimeterSeat[]>> = {
  1: ['upperLeft'],
  2: ['left', 'right'],
  3: ['left', 'across', 'right'],
  4: ['lowerLeft', 'upperLeft', 'upperRight', 'lowerRight'],
};
const RAIL_SEAT_WIDTH = 150;
const PORTRAIT_SEAT_WIDTH = 101;

export function CardTable({ seats, viewer, current, renderSeatExtra, currentCardsRef, feltRef, feltOverlay, dealer, fill, children }: Props) {
  const { wide, short } = useWidePlay();
  const handRailHeight = useContext(CardHandRailHeight);
  const rail = useRef<ComponentRef<typeof ScrollView>>(null);
  const ownIndex = seats.findIndex(seat => seat.id === viewer);
  const opponents = [...seats.slice(ownIndex + 1), ...seats.slice(0, ownIndex)];
  const fullTable = wide && !!dealer;
  const railTable = wide && handRailHeight > 0;
  const overflow = opponents.length > 4;
  const across = wide && overflow ? opponents.slice(1, -1) : opponents;
  const activeIndex = across.findIndex(seat => seat.id === current);
  const railSeatWidth = wide ? RAIL_SEAT_WIDTH : PORTRAIT_SEAT_WIDTH;

  useEffect(() => {
    if (overflow && activeIndex >= 0) {
      rail.current?.scrollTo({ x: Math.max(0, activeIndex - 1) * railSeatWidth, animated: false });
    }
  }, [activeIndex, overflow, railSeatWidth]);

  function renderSeat(seat: TableSeat, position?: PerimeterSeat) {
    const active = seat.id === current;
    const extra = renderSeatExtra?.(seat);
    const label = `${seat.name}, ${seat.status}${seat.balance !== undefined ? `, ${seat.balance} play money` : ''}${seat.seenMaal ? ', maal seen' : ''}${active ? ', current turn' : ''}`;
    const limit = wide && !fullTable ? 1 : 3;
    const backs = <View ref={active ? currentCardsRef : undefined} collapsable={false} style={[styles.backs, wide && styles.wideBacks, limit === 1 && styles.singleBack]}>
      {Array.from({ length: Math.min(seat.cards, limit) }, (_, card) => (
        <View key={card} style={[styles.back, wide && styles.wideBack,
          { left: wide ? card * 4 : 4 + card * 8, transform: [{ rotate: `${(card - 1) * 9}deg` }] }]} />
      ))}
    </View>;
    if (wide) {
      const onRight = position === 'right' || position === 'upperRight' || position === 'lowerRight';
      const lower = position === 'lowerLeft' || position === 'lowerRight';
      return <View key={seat.id} pointerEvents="none" testID={`card-table-seat-${seat.id}`}
        style={position ? [styles.perimeterSeat, styles[position], fullTable && (lower ? styles.fullLower : styles.fullUpper),
          !fullTable && overflow && styles.crowdedSide, onRight && styles.rightCorner] : styles.railSeat}>
        <View accessible accessibilityLabel={label} style={[styles.cornerBadge, !fullTable && styles.compactBadge, active && styles.activeCorner, onRight && styles.rightBadge]}>
          <TableSeatAvatar seat={seat.id} active={active} seen={seat.seenMaal} compact />
          <View style={styles.seatCopy}>
            <Text numberOfLines={1} style={[styles.name, onRight && styles.rightText]}>{seat.name}</Text>
            {seat.balance !== undefined && <Text numberOfLines={1} style={[styles.balance, onRight && styles.rightText]}>{seat.balance}</Text>}
            <Text numberOfLines={1} style={[styles.status, active && styles.activeStatus, onRight && styles.rightText]}>{seat.status}</Text>
          </View>
          {backs}
        </View>
        {extra && position && <View style={styles.cornerGroups}>{extra}</View>}
      </View>;
    }
    return (
      <View key={seat.id} accessible accessibilityLabel={label}
        style={[styles.seat, overflow && styles.portraitRailSeat,
          !overflow && opponents.length > 2 && (seat === opponents[0] || seat === opponents.at(-1)) && styles.portraitOutsideSeat]}>
        <TableSeatAvatar seat={seat.id} active={active} seen={seat.seenMaal} />
        <Text numberOfLines={1} style={styles.name}>{seat.name}</Text>
        {seat.balance !== undefined && <Text numberOfLines={1} style={styles.balance}>{seat.balance}</Text>}
        <Text numberOfLines={1} style={[styles.status, active && styles.activeStatus]}>{active ? 'Playing' : seat.status}</Text>
        {backs}
        {extra}
      </View>
    );
  }

  if (wide) {
    return <View style={[styles.landscape, fullTable && styles.fullLandscape, fill && styles.fill, railTable && styles.railLandscape]} testID="card-table">
      <View pointerEvents="none" style={[styles.railArt, (fullTable || railTable) && styles.fullRailArt, overflow && styles.crowdedArt]} testID="card-table-rail">
        <Image source={require('../../assets/boards/card-table-rail.png')} resizeMode="stretch" style={styles.railTexture} />
      </View>
      <View ref={feltRef} collapsable={false} testID="card-table-felt"
        style={[styles.playArea, short && styles.shortPlayArea, fullTable && styles.fullPlayArea, overflow && styles.crowdedPlayArea,
          fill && styles.fill, railTable && [styles.fullRailPlayArea, { marginTop: overflow ? 102 : 52, marginBottom: handRailHeight + 12 }]]}>
        <View style={[styles.center, short && styles.shortCenter, fill && styles.fillCenter]}>{children}</View>
        {feltOverlay}
      </View>
      <View pointerEvents={fullTable ? 'box-none' : 'none'} style={[styles.dealer, (fullTable || railTable) && styles.fullDealer, overflow && styles.crowdedDealer]} testID="card-table-dealer-recess">
        {dealer ?? <View accessible accessibilityLabel="Dealer seat" style={styles.dealerSeat}>
          <TableSeatAvatar seat={0} compact />
        </View>}
      </View>
      {overflow ? <>
        <ScrollView ref={rail} horizontal style={styles.landscapeRail} contentContainerStyle={styles.railContent}
          accessibilityLabel="Opponent seats" showsHorizontalScrollIndicator>
          {across.map(seat => renderSeat(seat))}
        </ScrollView>
        {renderSeat(opponents[0], 'left')}
        {renderSeat(opponents[opponents.length - 1], 'right')}
      </> : opponents.map((seat, index) => renderSeat(seat, seat.corner ?? perimeter[opponents.length]?.[index]))}
    </View>;
  }

  const topSeats = across.map(seat => renderSeat(seat));
  return <View style={styles.rim} testID="card-table">
    <Image pointerEvents="none" source={require('../../assets/boards/polished-maple.jpg')} resizeMode="cover" style={styles.grain} />
    <View ref={feltRef} collapsable={false} style={styles.table} testID="card-table-felt">
      <View pointerEvents="none" style={styles.feltLine} />
      {overflow ? (
        <ScrollView ref={rail} horizontal style={styles.rail} contentContainerStyle={styles.railContent}
          accessibilityLabel="Opponent seats" showsHorizontalScrollIndicator>
          {topSeats}
        </ScrollView>
      ) : across.length > 0 && <View style={styles.opponents}>{topSeats}</View>}
      <View style={styles.center}>{children}</View>
      {feltOverlay}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  rim: { borderRadius: 47, overflow: 'hidden', borderWidth: 3, borderColor: '#543824', padding: 6, backgroundColor: '#805438' },
  grain: { position: 'absolute', width: '100%', height: '100%', opacity: 0.45 },
  table: { borderRadius: 36, borderWidth: 2, borderColor: '#99663C', backgroundColor: '#16513F', paddingHorizontal: 5, paddingVertical: 6, overflow: 'hidden' },
  feltLine: { ...StyleSheet.absoluteFill, margin: 4, borderWidth: 1, borderColor: '#53917B', borderRadius: 31 },
  opponents: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-start', gap: 3 },
  rail: { flexGrow: 0 },
  railContent: { paddingBottom: 2 },
  seat: { flex: 1, maxWidth: 100, minWidth: 0, alignItems: 'center', paddingHorizontal: 1, gap: 1 },
  portraitRailSeat: { width: PORTRAIT_SEAT_WIDTH, maxWidth: PORTRAIT_SEAT_WIDTH, flexGrow: 0, flexBasis: 'auto' },
  portraitOutsideSeat: { marginTop: 12 },
  seatCopy: { flexShrink: 1, minWidth: 0 },
  name: { color: '#FFF8EA', fontSize: 14, fontWeight: '800', maxWidth: '100%' },
  status: { color: '#D9E9DF', fontSize: 13, fontWeight: '600', maxWidth: '100%' },
  activeStatus: { color: '#FFE4AA', fontWeight: '800' },
  balance: { color: '#F7D99A', fontWeight: '800', fontSize: 13, fontVariant: ['tabular-nums'] },
  landscape: { minHeight: 139, width: '100%' },
  fullLandscape: { minHeight: 206 },
  railLandscape: { flex: 1, minHeight: 0 },
  railArt: { position: 'absolute', top: 5, left: 9, right: 9, bottom: 2 },
  fullRailArt: { top: 16, left: '4%', right: '4%', bottom: 23 },
  crowdedArt: { top: 51 },
  railTexture: { width: '100%', height: '100%' },
  playArea: { marginTop: 52, marginBottom: 22, marginHorizontal: '16%', minWidth: 0 },
  shortPlayArea: { marginTop: 32, marginBottom: 12 },
  fullPlayArea: { marginTop: 83, marginBottom: 51, marginHorizontal: '10%' },
  fullRailPlayArea: { marginHorizontal: '16%', minHeight: 0, flexShrink: 1 },
  crowdedPlayArea: { marginTop: 68 },
  landscapeRail: { position: 'absolute', top: 0, left: 47, right: 47, height: 51 },
  railSeat: { width: RAIL_SEAT_WIDTH, paddingHorizontal: 2 },
  dealer: { position: 'absolute', top: 2, left: '39%', right: '39%', alignItems: 'center' },
  fullDealer: { top: 8 },
  crowdedDealer: { top: 47 },
  dealerSeat: { padding: 1, borderWidth: 1, borderColor: '#C69E6D', borderRadius: 14, backgroundColor: '#33291F' },
  perimeterSeat: { position: 'absolute', maxWidth: '29%', alignItems: 'flex-start', gap: 2 },
  upperLeft: { top: '19%', left: 3 },
  upperRight: { top: '19%', right: 3 },
  lowerLeft: { bottom: '14%', left: 3, flexDirection: 'column-reverse' },
  lowerRight: { bottom: '14%', right: 3, flexDirection: 'column-reverse' },
  left: { top: '42%', left: 1 },
  right: { top: '42%', right: 1 },
  across: { top: 6, left: '14%', maxWidth: '26%' },
  fullUpper: { top: 52, maxWidth: '30%' },
  fullLower: { bottom: 138, maxWidth: '30%' },
  crowdedSide: { top: '56%' },
  rightCorner: { alignItems: 'flex-end' },
  cornerBadge: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 5, padding: 3, borderWidth: 1, borderColor: '#6C9887', borderRadius: 10, backgroundColor: '#123F34' },
  compactBadge: { padding: 2, gap: 2, borderColor: '#967A56', backgroundColor: '#25372E' },
  activeCorner: { borderColor: '#F3CB7B' },
  rightBadge: { flexDirection: 'row-reverse' },
  rightText: { textAlign: 'right' },
  cornerGroups: { maxWidth: '100%' },
  backs: { width: 39, height: 18 },
  wideBacks: { width: 21, height: 17 },
  singleBack: { width: 12 },
  back: { position: 'absolute', width: 14, height: 18, borderRadius: 3, borderWidth: 1, borderColor: '#F2CE87', backgroundColor: '#9B392F' },
  wideBack: { width: 11, height: 16 },
  center: { marginTop: 5, alignItems: 'center' },
  shortCenter: { marginTop: 0 },
  fill: { flexGrow: 1 },
  fillCenter: { flexGrow: 1, justifyContent: 'center' },
});
