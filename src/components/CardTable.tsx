import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

export type TableSeat = {
  id: number;
  name: string;
  status: string;
  cards: number;
};

type Props = {
  seats: TableSeat[];
  viewer: number;
  current: number;
  currentCardsRef?: (view: ComponentRef<typeof View> | null) => void;
  children: ReactNode;
};

const RAIL_SEAT_WIDTH = 82;

export function CardTable({ seats, viewer, current, currentCardsRef, children }: Props) {
  const rail = useRef<ComponentRef<typeof ScrollView>>(null);
  const ownIndex = seats.findIndex(seat => seat.id === viewer);
  const opponents = [...seats.slice(ownIndex + 1), ...seats.slice(0, ownIndex)];
  const activeIndex = opponents.findIndex(seat => seat.id === current);
  const overflow = opponents.length > 4;

  useEffect(() => {
    if (overflow && activeIndex >= 0) {
      rail.current?.scrollTo({ x: Math.max(0, activeIndex - 1) * RAIL_SEAT_WIDTH, animated: false });
    }
  }, [activeIndex, overflow]);

  const seatsAroundTable = opponents.map((seat, index) => {
    const active = seat.id === current;
    const outside = opponents.length > 2 && (index === 0 || index === opponents.length - 1);
    return (
      <View key={seat.id} accessible accessibilityLabel={`${seat.name}, ${seat.status}${active ? ', current turn' : ''}`}
        style={[styles.seat, overflow && styles.railSeat, !overflow && outside && styles.outsideSeat]}>
        <View style={[styles.avatar, active && styles.activeAvatar]}>
          <Text style={[styles.initials, active && styles.activeInitials]}>
            {seat.name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase()}
          </Text>
        </View>
        <Text numberOfLines={1} style={styles.name}>{seat.name}</Text>
        <Text numberOfLines={1} style={[styles.status, active && styles.activeStatus]}>{active ? 'Playing' : seat.status}</Text>
        <View ref={active ? currentCardsRef : undefined} collapsable={false} style={styles.backs}>
          {Array.from({ length: Math.min(seat.cards, 3) }, (_, card) => (
            <View key={card} style={[styles.back, { left: 4 + card * 8, transform: [{ rotate: `${(card - 1) * 9}deg` }] }]} />
          ))}
        </View>
      </View>
    );
  });

  return <View style={styles.table}>
    <View pointerEvents="none" style={styles.feltLine} />
    {overflow ? (
      <ScrollView ref={rail} horizontal style={styles.rail} contentContainerStyle={styles.railContent}
        accessibilityLabel="Opponent seats" showsHorizontalScrollIndicator>
        {seatsAroundTable}
      </ScrollView>
    ) : <View style={styles.opponents}>{seatsAroundTable}</View>}
    <View style={styles.center}>{children}</View>
  </View>;
}

const styles = StyleSheet.create({
  table: { borderRadius: 28, borderWidth: 5, borderColor: '#8B6743', backgroundColor: '#123F35', paddingHorizontal: 7, paddingVertical: 8, overflow: 'hidden' },
  feltLine: { ...StyleSheet.absoluteFill, margin: 4, borderWidth: 1, borderColor: '#53917B', borderRadius: 21 },
  opponents: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-start' },
  rail: { flexGrow: 0 },
  railContent: { paddingBottom: 6 },
  seat: { flex: 1, maxWidth: 100, minWidth: 0, alignItems: 'center', paddingHorizontal: 1, gap: 1 },
  railSeat: { width: RAIL_SEAT_WIDTH, flex: 0 },
  outsideSeat: { marginTop: 12 },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#275D4D', borderColor: '#6EA18B', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  activeAvatar: { backgroundColor: '#F0CA80', borderColor: '#FFF4CD' },
  initials: { color: '#FFF5DF', fontSize: 12, fontWeight: '900' },
  activeInitials: { color: '#2F2C19' },
  name: { color: '#FFF8EA', fontSize: 12, fontWeight: '800', maxWidth: '100%' },
  status: { color: '#C1DBCE', fontSize: 10, fontWeight: '600', maxWidth: '100%' },
  activeStatus: { color: '#FFE4AA', fontWeight: '800' },
  backs: { width: 39, height: 18 },
  back: { position: 'absolute', width: 14, height: 18, borderRadius: 3, borderWidth: 1, borderColor: '#F2CE87', backgroundColor: '#9B392F' },
  center: { marginTop: 5, alignItems: 'center' },
});
