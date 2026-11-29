import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { TableSeatAvatar } from './TableSeatAvatar';

export function TableHand({ seat, name, active, children, empty, trailing, locked }: {
  seat: number;
  name: string;
  active?: boolean;
  children?: ReactNode;
  empty?: string;
  trailing?: ReactNode;
  locked?: boolean;
}) {
  return <View style={styles.hand} testID="table-hand">
    <View accessible accessibilityLabel={`Your seat, ${name}`} style={styles.avatar}>
      <TableSeatAvatar seat={seat} active={active} compact />
    </View>
    {children ? <ScrollView horizontal style={styles.rail} contentContainerStyle={styles.cards}
      showsHorizontalScrollIndicator scrollEnabled={!locked} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView> : <Text style={styles.empty}>{empty}</Text>}
    {trailing}
  </View>;
}

const styles = StyleSheet.create({
  hand: {
    flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4, paddingHorizontal: 5,
    backgroundColor: '#193C32', borderRadius: 12, borderWidth: 1, borderColor: '#A77842', minHeight: 50,
  },
  avatar: { width: 37, alignItems: 'center', flexShrink: 0 },
  rail: { flex: 1, minWidth: 0, minHeight: 0 },
  cards: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingTop: 8, paddingBottom: 4, paddingHorizontal: 2 },
  empty: { flex: 1, color: '#FFF8EA', fontSize: 12, fontWeight: '700' },
});
