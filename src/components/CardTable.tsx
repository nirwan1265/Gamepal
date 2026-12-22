import { DeckStage } from './DeckStage';
import { CardBackArt } from '@/src/components/CardBackArt';
import { CardDealMotion, type TableDeal } from './CardDealMotion';
import { dealers, tableDesigns, useCardSizes, useTableScenery } from './TableScenery';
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
  marriage?: boolean;
  deal?: TableDeal;
  dealContent?: ReactNode;
  dealingPosts?: boolean;
  dealerHandRef?: (view: ComponentRef<typeof View> | null) => void;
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

export function CardTable({ seats, viewer, current, renderSeatExtra, currentCardsRef, feltRef, feltOverlay, marriage, deal, dealContent, dealingPosts, dealerHandRef, fill, children }: Props) {
  const { wide: landscape, short, availableWidth, availableHeight } = useWidePlay();
  const prep = useContext(DeckStage);
  const cleared = !!prep && !prep.measuring;
  const wide = landscape || cleared;
  const cardHeight = useCardSizes().dense.height;
  const handRailHeight = useContext(CardHandRailHeight);
  const rail = useRef<ComponentRef<typeof ScrollView>>(null);
  const ownIndex = seats.findIndex(seat => seat.id === viewer);
  const opponents = ownIndex < 0 ? seats : [...seats.slice(ownIndex + 1), ...seats.slice(0, ownIndex)];
  const fullTable = wide && (marriage || (prep && !landscape));
  const { dealer, design } = useTableScenery();
  const surface = tableDesigns[design];
  const seatColor = { backgroundColor: surface.seat };
  const hand = useRef<ComponentRef<typeof View>>(null);
  const targets = useRef(new Map<number, ComponentRef<typeof View>>());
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

  // The hexagon narrows faster than the oval at the two pairs of corner seats.
  // Keep the badges on the rail, leaving the centre and the private hand clear.
  const cornerRatio = { hex: .155, oval: .09, classic: .07 }[surface.shape];
  const cornerInset = Math.max(4, Math.min(availableWidth * cornerRatio - 65, availableWidth * .26 - 155));
  const upperSpace = Math.max(6, availableHeight * (availableWidth < 700 ? .13 : .22) - 25);
  const lowerSpace = Math.max(availableHeight * .27 - 25,
    fullTable ? cardHeight + 94 : handRailHeight + 10);

  function renderSeat(seat: TableSeat, position?: PerimeterSeat) {
    const active = !prep && !deal && seat.id === current;
    const status = deal ? 'Dealing…' : seat.status;
    const extra = !cleared && !deal && renderSeatExtra?.(seat);
    const label = `${seat.name}, ${status}${seat.balance !== undefined ? `, ${seat.balance} play money` : ''}${seat.seenMaal ? ', maal seen' : ''}${active ? ', current turn' : ''}`;
    const limit = wide && !fullTable ? 1 : 3;
    const anchors = prep?.targets ?? targets.current;
    const backs = <View ref={deal || prep ? node => {
      if (node) anchors.set(seat.id, node);
      else anchors.delete(seat.id);
    } : active ? currentCardsRef : undefined} collapsable={false} style={[styles.backs, wide && styles.wideBacks, limit === 1 && styles.singleBack]}>
      {Array.from({ length: deal || cleared ? 0 : Math.min(seat.cards, limit) }, (_, card) => (
        <View key={card} style={[styles.back, wide && styles.wideBack,
          { left: wide ? card * 4 : 4 + card * 8, transform: [{ rotate: `${(card - 1) * 9}deg` }] }]}><CardBackArt /></View>
      ))}
    </View>;
    if (wide) {
      const onRight = position === 'right' || position === 'upperRight' || position === 'lowerRight';
      const lower = position === 'lowerLeft' || position === 'lowerRight';
      const side = position === 'left' || position === 'right';
      const inset = side ? Math.max(2, availableWidth * .06 - 50)
        : lower ? cornerInset : Math.max(53, cornerInset);
      const placement = position === 'across'
        ? { top: Math.max(6, availableHeight * .06 - 20), left: short ? '11%' as const : '20%' as const, maxWidth: '26%' as const }
        : {
          [onRight ? 'right' : 'left']: inset,
          ...(side ? { top: overflow ? '49%' as const : short && !fullTable ? '33%' as const : '42%' as const }
            : lower ? { bottom: lowerSpace }
            : { top: Math.max(6, Math.min(upperSpace, availableHeight - lowerSpace - 149)) }),
        };
      return <View key={seat.id} pointerEvents="none" testID={`card-table-seat-${seat.id}`}
        style={position ? [styles.perimeterSeat, placement, onRight && styles.rightCorner] : styles.railSeat}>
        <View accessible accessibilityLabel={label} style={[styles.cornerBadge, seatColor, (!fullTable || short) && styles.compactBadge, active && styles.activeCorner, onRight && styles.rightBadge]}>
          <TableSeatAvatar seat={seat.id} active={active} seen={seat.seenMaal} compact />
          <View style={styles.seatCopy}>
            <Text numberOfLines={1} style={[styles.name, onRight && styles.rightText]}>{seat.name}</Text>
            {seat.balance !== undefined && <Text numberOfLines={1} style={[styles.balance, onRight && styles.rightText]}>{seat.balance}</Text>}
            <Text numberOfLines={1} style={[styles.status, active && styles.activeStatus, onRight && styles.rightText]}>{status}</Text>
          </View>
          {backs}
        </View>
        {extra && position && <View style={[styles.cornerGroups, fullTable && lower && styles.belowSeat]}>{extra}</View>}
      </View>;
    }
    return (
      <View key={seat.id} accessible accessibilityLabel={label}
        style={[styles.seat, seatColor, overflow && styles.portraitRailSeat,
          !overflow && opponents.length > 2 && (seat === opponents[0] || seat === opponents.at(-1)) && styles.portraitOutsideSeat]}>
        <TableSeatAvatar seat={seat.id} active={active} seen={seat.seenMaal} />
        <Text numberOfLines={1} style={styles.name}>{seat.name}</Text>
        {seat.balance !== undefined && <Text numberOfLines={1} style={styles.balance}>{seat.balance}</Text>}
        <Text numberOfLines={1} style={[styles.status, active && styles.activeStatus]}>{active ? 'Playing' : status}</Text>
        {backs}
        {extra}
      </View>
    );
  }

  const artwork = <Image testID={`card-table-design-${design}`} source={surface.image} resizeMode="stretch" style={styles.railTexture} />;
  const host = dealers[dealer];
  const serving = !!prep || !!deal || dealingPosts;
  const station = <View pointerEvents="none" testID="card-table-dealer-recess"
    style={wide ? [styles.dealer, short && styles.shortDealer, overflow && styles.crowdedDealer] : styles.portraitDealer}>
    <View style={styles.portrait}>
      <Image source={serving ? host.deal : host.idle} resizeMode="contain" style={styles.railTexture}
        accessibilityLabel={`${host.label} dealer${serving ? ' handing out cards' : ''}`} />
      <View ref={node => { hand.current = node; dealerHandRef?.(node); }} collapsable={false} style={[styles.fingers, dealer === 'violet' && styles.violetFingers]} />
    </View>
  </View>;
  const distribution = (deal || (prep?.gathering && cleared)) && seats[ownIndex] && <>
    <View pointerEvents="none" style={styles.recipient}>
      <TableSeatAvatar seat={viewer} compact />
      <Text style={styles.name}>{seats[ownIndex].name}</Text>
      <View collapsable={false} style={styles.backs} ref={node => {
        const anchors = prep?.targets ?? targets.current;
        if (node) anchors.set(viewer, node);
        else anchors.delete(viewer);
      }} />
    </View>
    {deal && <CardDealMotion deal={deal} seats={seats.length} targets={targets.current} hand={hand} />}
  </>;

  if (wide) {
    return <View style={[styles.landscape, fullTable && styles.fullLandscape, fill && styles.fill, railTable && styles.railLandscape, cleared && styles.preparing]} testID="card-table">
      <View pointerEvents="none" style={[styles.railArt, (fullTable || railTable) && styles.fullRailArt, overflow && styles.crowdedArt]} testID="card-table-rail">
        {artwork}
      </View>
      {!cleared && <View ref={feltRef} collapsable={false} testID="card-table-felt"
        style={[styles.playArea, short && styles.shortPlayArea, fullTable && styles.fullPlayArea, overflow && styles.crowdedPlayArea,
          fill && styles.fill, railTable && [styles.fullRailPlayArea, { marginTop: overflow ? 102 : 52, marginBottom: handRailHeight + 12 }]]}>
        <View style={[styles.center, short && styles.shortCenter, fill && styles.fillCenter]}>{deal ? dealContent : children}</View>
        {!deal && feltOverlay}
      </View>}
      {station}
      {(!prep || prep.gathering) && (overflow ? <>
        <ScrollView ref={rail} horizontal style={styles.landscapeRail} contentContainerStyle={styles.railContent}
          accessibilityLabel="Opponent seats" showsHorizontalScrollIndicator>
          {across.map(seat => renderSeat(seat))}
        </ScrollView>
        {renderSeat(opponents[0], 'left')}
        {renderSeat(opponents[opponents.length - 1], 'right')}
      </> : opponents.map((seat, index) => renderSeat(seat, seat.corner ?? perimeter[opponents.length]?.[index])))}
      {distribution}
    </View>;
  }

  const topSeats = across.map(seat => renderSeat(seat));
  return <View style={styles.rim} testID="card-table">
    <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="card-table-rail">{artwork}</View>
    <View ref={feltRef} collapsable={false} style={styles.table} testID="card-table-felt">
      {station}
      {overflow ? (
        <ScrollView ref={rail} horizontal style={styles.rail} contentContainerStyle={styles.railContent}
          accessibilityLabel="Opponent seats" showsHorizontalScrollIndicator>
          {topSeats}
        </ScrollView>
      ) : across.length > 0 && <View style={styles.opponents}>{topSeats}</View>}
      <View style={[styles.center, !!deal && styles.dealSpace]}>{deal ? dealContent : children}</View>
      {distribution}
      {!deal && feltOverlay}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  rim: { paddingHorizontal: 9, paddingBottom: 24 },
  table: { paddingHorizontal: 7, paddingBottom: 20 },
  opponents: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-start', gap: 3 },
  rail: { flexGrow: 0 },
  railContent: { paddingBottom: 2 },
  seat: { flex: 1, maxWidth: 100, minWidth: 0, alignItems: 'center', paddingHorizontal: 1, paddingVertical: 4, borderRadius: 12, gap: 1 },
  portraitRailSeat: { width: PORTRAIT_SEAT_WIDTH, maxWidth: PORTRAIT_SEAT_WIDTH, flexGrow: 0, flexBasis: 'auto' },
  portraitOutsideSeat: { marginTop: 12 },
  seatCopy: { flexShrink: 1, minWidth: 0 },
  name: { color: '#FFF8EA', fontSize: 14, fontWeight: '800', maxWidth: '100%' },
  status: { color: '#D9E9DF', fontSize: 13, fontWeight: '600', maxWidth: '100%' },
  activeStatus: { color: '#FFE4AA', fontWeight: '800' },
  balance: { color: '#F7D99A', fontWeight: '800', fontSize: 13, fontVariant: ['tabular-nums'] },
  preparing: { flex: 1, minHeight: 0 },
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
  dealer: { position: 'absolute', top: 0, height: '22%', left: '39%', right: '39%', alignItems: 'center' },
  shortDealer: { height: '19%' },
  crowdedDealer: { top: 47, height: '18%' },
  dealSpace: { height: 160, paddingTop: 12 },
  portraitDealer: { height: 72, alignItems: 'center' },
  portrait: { height: '100%', aspectRatio: 1 },
  violetFingers: { left: '35%' },
  fingers: { position: 'absolute', left: '42%', top: '90%', width: 2, height: 2 },
  recipient: { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', alignItems: 'center',
    padding: 4, gap: 5, borderRadius: 10, backgroundColor: '#272056' },
  perimeterSeat: { position: 'absolute', maxWidth: '29%', alignItems: 'flex-start', gap: 2 },
  belowSeat: { position: 'absolute', top: '100%', marginTop: 2 },
  rightCorner: { alignItems: 'flex-end' },
  cornerBadge: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 5, padding: 3, borderWidth: 1, borderColor: '#ffffff70', borderRadius: 10 },
  compactBadge: { padding: 2, gap: 2 },
  activeCorner: { borderColor: '#F3CB7B' },
  rightBadge: { flexDirection: 'row-reverse' },
  rightText: { textAlign: 'right' },
  cornerGroups: { maxWidth: '100%' },
  backs: { width: 39, height: 18 },
  wideBacks: { width: 21, height: 17 },
  singleBack: { width: 12 },
  back: { overflow: 'hidden', position: 'absolute', width: 14, height: 18, borderRadius: 3, borderWidth: 1, borderColor: '#F2CE87', backgroundColor: '#9B392F' },
  wideBack: { width: 11, height: 16 },
  center: { marginTop: 5, alignItems: 'center' },
  shortCenter: { marginTop: 0 },
  fill: { flexGrow: 1 },
  fillCenter: { flexGrow: 1, justifyContent: 'center' },
});
