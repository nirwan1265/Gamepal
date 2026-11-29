import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { MarriageCard } from '@/src/games/marriage/deck';

const suitSymbols = { clubs: '♣', diamonds: '♦', hearts: '♥', spades: '♠' } as const;
export const DENSE_CARD = { width: 44, height: 58 };

type Props = {
  card?: MarriageCard;
  faceDown?: boolean;
  compact?: boolean;
  dense?: boolean;
  selected?: boolean;
  highlighted?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onReorder?: (direction: -1 | 1) => void;
};

const reorderActions = [{ name: 'earlier', label: 'Move earlier' }, { name: 'later', label: 'Move later' }];

export function PlayingCard({ card, faceDown, compact, dense, selected, highlighted, disabled, onPress, onReorder }: Props) {
  const isRed = card?.suit === 'diamonds' || card?.suit === 'hearts';
  const width = compact ? 50 : 68;
  const height = compact ? 70 : 96;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={card ? `${card.rank} of ${card.suit}` : 'Face-down card'}
      accessibilityActions={onReorder ? reorderActions : undefined}
      onAccessibilityAction={onReorder ? event => {
        const action = event.nativeEvent.actionName;
        if (action === 'earlier' || action === 'later') onReorder(action === 'earlier' ? -1 : 1);
      } : undefined}
      disabled={!onPress || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        dense ? DENSE_CARD : { width, height },
        faceDown && styles.cardBack,
        dense && styles.dense,
        highlighted && styles.highlighted,
        selected && styles.selected,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {faceDown || !card ? (
        <View style={styles.backInner}><Text style={styles.backMark}>G</Text></View>
      ) : (
        <>
          <Text style={[styles.rank, (compact || dense) && styles.compactRank, dense && styles.denseRank, isRed && styles.red]}>{card.rank}</Text>
          <Text style={[styles.suit, (compact || dense) && styles.compactSuit, dense && styles.denseSuit, isRed && styles.red]}>{suitSymbols[card.suit]}</Text>
          <Text style={[styles.copy, isRed && styles.red]}>{card.deck}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFDF8', borderRadius: 9, borderWidth: 1, borderColor: '#D7C9B2', padding: 7, justifyContent: 'space-between', shadowColor: '#101813', shadowOpacity: 0.16, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  cardBack: { backgroundColor: '#A93831', borderColor: '#7A211D', padding: 5 },
  backInner: { flex: 1, borderWidth: 2, borderColor: '#F1C76A', borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  backMark: { color: '#FFF8EA', fontSize: 22, fontWeight: '900' },
  rank: { color: '#17261F', fontSize: 19, fontWeight: '900', lineHeight: 20 },
  compactRank: { fontSize: 15, lineHeight: 16 },
  suit: { color: '#17261F', fontSize: 29, alignSelf: 'center' },
  compactSuit: { fontSize: 22 },
  dense: { padding: 4, borderRadius: 7 },
  denseRank: { fontSize: 13, lineHeight: 14 },
  denseSuit: { fontSize: 17 },
  copy: { color: '#786C5E', fontSize: 8, fontWeight: '700', alignSelf: 'flex-end' },
  red: { color: '#B4312D' },
  selected: { borderColor: '#D5A94E', borderWidth: 3, transform: [{ translateY: -8 }] },
  highlighted: { borderColor: '#2B7BBB', borderWidth: 3, shadowColor: '#2B7BBB', shadowOpacity: 0.55, shadowRadius: 8, elevation: 7 },
  disabled: { opacity: 0.42 },
  pressed: { opacity: 0.75 },
});
