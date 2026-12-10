import { StyleSheet, Text, View } from 'react-native';
import { suitSymbols } from '@/src/components/PlayingCard';
import type { MarriageCard } from '@/src/games/marriage/deck';

export function ShownGroups({ name, groups }: { name: string; groups: readonly (readonly MarriageCard[])[] }) {
  return <View pointerEvents="none" accessible
    accessibilityLabel={`${name}'s shown groups. ${groups.map(cards => cards.map(card => `${card.rank} of ${card.suit}`).join(', ')).join('. ')}`}
    testID="marriage-shown-groups" style={styles.groups}>
    {groups.map(cards => <View key={cards[0].id} style={styles.group}>
      {cards.map(card => <Text key={card.id} style={[styles.card, (card.suit === 'diamonds' || card.suit === 'hearts') && styles.red]}>
        {card.rank}{suitSymbols[card.suit]}
      </Text>)}
    </View>)}
  </View>;
}

const styles = StyleSheet.create({
  groups: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignSelf: 'center', gap: 2 },
  group: { flexDirection: 'row', gap: 1, padding: 1, borderRadius: 3, backgroundColor: '#103B30' },
  card: { minWidth: 12, paddingHorizontal: 2, paddingVertical: 1, backgroundColor: '#FFF8EA', color: '#152D25', borderRadius: 2, fontSize: 12, fontWeight: '800', textAlign: 'center' },
  red: { color: '#9D2527' },
});
