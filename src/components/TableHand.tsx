import { Children, isValidElement, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { cardAdvance } from '@/src/games/handLayout';
import { CardFanAdvance, DENSE_CARD } from './PlayingCard';
import { TableSeatAvatar } from './TableSeatAvatar';

export function TableHand({ seat, name, active, children, empty, trailing }: {
  seat: number;
  name: string;
  active?: boolean;
  children?: ReactNode;
  empty?: string;
  trailing?: ReactNode;
}) {
  const [width, setWidth] = useState(0);
  const cards = Children.toArray(children);
  const gap = cards.length > 2 ? -4 : 5;
  const advance = cardAdvance(width, DENSE_CARD.width, cards.length, gap);

  return <View style={styles.hand} testID="table-hand">
    <View accessible accessibilityLabel={`Your seat, ${name}`} style={styles.avatar}>
      <TableSeatAvatar seat={seat} active={active} compact />
    </View>
    {cards.length > 0 ? <View style={styles.cards} testID="table-hand-fan"
      onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      <CardFanAdvance.Provider value={advance}>
        {cards.map((card, index) => (
          <View key={isValidElement(card) ? card.key : index}
            style={[styles.cardSlot, index > 0 && { marginLeft: advance - DENSE_CARD.width, zIndex: index }]}>
            {card}
          </View>
        ))}
      </CardFanAdvance.Provider>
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
  empty: { flex: 1, color: '#FFF8EA', fontSize: 12, fontWeight: '700' },
});
