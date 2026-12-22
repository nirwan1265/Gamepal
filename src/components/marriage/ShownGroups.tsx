import { usePickupRefs } from '../DeckStage';
import { CardBackArt } from '@/src/components/CardBackArt';
import { StyleSheet, Text, View } from 'react-native';
import { suitSymbols } from '@/src/components/PlayingCard';
import type { CardAnchor } from '@/src/components/CardTransfer';
import { usesFinalGroups, type Player } from '@/src/games/marriage/engine';
import { groupStackAnchor } from '@/src/games/marriage/presentation';
import { DUBLI_TO_SEE } from '@/src/games/marriage/rules';

function stacks(player: Player) {
  return player.dubli ? player.dublis ?? [] : [...player.openingGroups, ...player.finalGroups].map(group => group.cards);
}

export function ShownGroups({ player, pending, anchor, besideHand }: {
  player: Player;
  besideHand?: boolean;
  pending?: Player;
  anchor: (key: string) => (node: CardAnchor | null) => void;
}) {
  const pickup = usePickupRefs();
  const groups = stacks(player);
  const publicCount = player.dubli ? (groups.length >= DUBLI_TO_SEE ? groups.length : 0)
    : usesFinalGroups(player) ? player.openingGroups.length : 0;
  // Reserve each new destination before the transfer measures it. Only committed groups expose faces.
  const slots = Math.max(groups.length, pending ? stacks(pending).length : 0);
  if (!slots) return null;
  const description = groups.map((cards, i) => i < publicCount
    ? cards.map(card => `${card.rank} of ${card.suit}`).join(', ') : 'Face-down group');
  return <View pointerEvents="none" accessible accessibilityLabel={`${player.name}'s groups. ${description.join('. ')}`}
    testID="marriage-shown-groups" style={[styles.groups, besideHand && styles.besideHand]}>
    {Array.from({ length: slots }, (_, i) => {
      const id = groupStackAnchor(player.id, i);
      const cards = groups[i];
      return <View key={id} ref={anchor(id)} collapsable={false} testID={id} style={[styles.group, !cards && styles.empty]}>
        {i < publicCount ? cards.map(card => <View key={card.id} ref={pickup?.({ seat: player.id, card })} collapsable={false}><Text style={[styles.card,
          (card.suit === 'diamonds' || card.suit === 'hearts') && styles.red]}>
          {card.rank}{suitSymbols[card.suit]}
        </Text></View>) : cards?.map((card, j) => <View key={card.id} ref={pickup?.({ seat: player.id })} collapsable={false} style={[styles.back, j > 0 && styles.overlap]}><CardBackArt /></View>)}
      </View>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  groups: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignSelf: 'center', gap: 2 },
  besideHand: { maxWidth: 108, flexShrink: 0 },
  group: { flexDirection: 'row', gap: 1, padding: 1, borderRadius: 3, backgroundColor: '#103B30' },
  empty: { width: 24, height: 19, borderWidth: 1, borderColor: '#EBDDA280' },
  back: { overflow: 'hidden', width: 12, height: 17, borderRadius: 2, borderWidth: 1, borderColor: '#F2CE87', backgroundColor: '#A0362E' },
  overlap: { marginLeft: -8 },
  card: { minWidth: 12, paddingHorizontal: 1, paddingVertical: 1, backgroundColor: '#FFF8EA', color: '#152D25', borderRadius: 2, fontSize: 11, lineHeight: 13, fontWeight: '800', textAlign: 'center' },
  red: { color: '#9D2527' },
});
