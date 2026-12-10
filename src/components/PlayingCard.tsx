import { createContext, useContext, type ComponentRef, type Ref } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { MarriageCard } from '@/src/games/marriage/deck';

export const suitSymbols = { clubs: '♣', diamonds: '♦', hearts: '♥', spades: '♠' } as const;
export const DENSE_CARD = { width: 54, height: 72 };
export const SHORT_CARD = { width: 44, height: 56 };
export const MINI_CARD = { width: 40, height: 54 };
type Nudge = (direction: -1 | 1) => void;
export const CardFanContext = createContext<{ advance?: number; nudge?: Nudge } | undefined>(undefined);

type Props = {
  card?: MarriageCard;
  cardRef?: Ref<ComponentRef<typeof View>>;
  faceDown?: boolean;
  compact?: boolean;
  dense?: boolean;
  short?: boolean;
  mini?: boolean;
  showCopy?: boolean;
  selected?: boolean;
  highlighted?: boolean;
  dropTarget?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onReorder?: (direction: -1 | 1) => void;
};

export const cardReorderActions = [{ name: 'earlier', label: 'Move earlier' }, { name: 'later', label: 'Move later' }];

export function PlayingCard({ card, cardRef, faceDown, compact, dense, short, mini, showCopy = true, selected, highlighted, dropTarget, disabled, onPress, onReorder }: Props) {
  const fan = useContext(CardFanContext);
  const advance = fan?.advance;
  const nudge = onReorder ?? fan?.nudge;
  const muted = (advance !== undefined || short) && disabled;
  const isRed = card?.suit === 'diamonds' || card?.suit === 'hearts';
  const width = compact ? 50 : 68;
  const height = compact ? 70 : 96;
  const cornerWidth = Math.max(0, (advance ?? DENSE_CARD.width) - 3);
  const cornerRank = { fontSize: Math.max(9, Math.min(17, Math.floor(cornerWidth / (card?.rank === '10' ? 1.35 : 0.9)))) };
  const cornerSuit = { fontSize: Math.max(11, Math.min(23, Math.floor(cornerWidth * 1.3))) };
  const ink = muted ? isRed ? styles.mutedRed : styles.mutedInk : isRed && styles.red;

  return (
    <Pressable
      ref={cardRef}
      collapsable={cardRef ? false : undefined}
      accessibilityRole={onPress || nudge ? 'button' : undefined}
      accessibilityLabel={card ? `${card.rank} of ${card.suit}` : 'Face-down card'}
      accessibilityActions={nudge ? cardReorderActions : undefined}
      onAccessibilityAction={nudge ? event => {
        const action = event.nativeEvent.actionName;
        if (action === 'earlier' || action === 'later') nudge(action === 'earlier' ? -1 : 1);
      } : undefined}
      disabled={(!onPress || disabled) && !nudge}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.card,
        mini ? MINI_CARD : short ? SHORT_CARD : dense ? DENSE_CARD : { width, height },
        faceDown && styles.cardBack,
        dense && styles.dense,
        short && styles.short,
        mini && styles.mini,
        highlighted && styles.highlighted,
        selected && styles.selected,
        short && selected && styles.shortSelected,
        advance !== undefined && styles.fanCard,
        advance !== undefined && selected && styles.fanSelected,
        dropTarget && styles.dropTarget,
        disabled && (muted ? styles.fanDisabled : styles.disabled),
        pressed && styles.pressed,
      ]}
    >
      {faceDown || !card ? (
        <View style={styles.backInner}><Text style={[styles.backMark, mini && styles.miniBackMark]}>G</Text></View>
      ) : short ? (
        <>
          <View style={styles.shortMarks}>
            <Text style={[styles.rank, styles.shortRank, ink]}>{card.rank}</Text>
            <Text style={[styles.suit, styles.shortSuit, ink]}>{suitSymbols[card.suit]}</Text>
          </View>
          {showCopy && <Text style={[styles.copy, ink]}>{card.deck}</Text>}
        </>
      ) : (
        <>
          <Text style={[styles.rank, (compact || dense) && styles.compactRank, dense && styles.denseRank,
            mini && styles.miniRank, advance !== undefined && cornerRank, ink]}>{card.rank}</Text>
          <Text style={[styles.suit, (compact || dense) && styles.compactSuit, dense && styles.denseSuit,
            mini && styles.miniSuit, advance !== undefined && [styles.fanSuit, cornerSuit], ink]}>{suitSymbols[card.suit]}</Text>
          {showCopy && <Text style={[styles.copy, ink]}>{card.deck}</Text>}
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
  miniBackMark: { fontSize: 18 },
  rank: { color: '#17261F', fontSize: 19, fontWeight: '900', lineHeight: 20 },
  compactRank: { fontSize: 15, lineHeight: 16 },
  suit: { color: '#17261F', fontSize: 29, alignSelf: 'center' },
  compactSuit: { fontSize: 22 },
  dense: { padding: 4, borderRadius: 7 },
  short: { paddingHorizontal: 3, paddingVertical: 2 },
  mini: { padding: 3, borderRadius: 5 },
  miniRank: { fontSize: 15, lineHeight: 16 },
  miniSuit: { fontSize: 20, lineHeight: 22 },
  denseRank: { fontSize: 18, lineHeight: 20 },
  denseSuit: { fontSize: 25, lineHeight: 27 },
  shortMarks: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flex: 1 },
  shortRank: { fontSize: 18 },
  shortSuit: { fontSize: 18, lineHeight: 22 },
  shortSelected: { borderWidth: 2, transform: [{ translateY: 0 }] },
  fanCard: { paddingLeft: 1 },
  fanSelected: { paddingLeft: 0 },
  fanSuit: { alignSelf: 'flex-start' },
  fanDisabled: { backgroundColor: '#E5E0D6', borderColor: '#C6C0B4' },
  mutedInk: { color: '#625D54' },
  mutedRed: { color: '#865150' },
  copy: { color: '#786C5E', fontSize: 10, fontWeight: '700', alignSelf: 'flex-end' },
  red: { color: '#B4312D' },
  selected: { borderColor: '#D5A94E', borderWidth: 3, transform: [{ translateY: -8 }] },
  highlighted: { borderColor: '#2B7BBB', borderWidth: 3, shadowColor: '#2B7BBB', shadowOpacity: 0.55, shadowRadius: 8, elevation: 7 },
  dropTarget: { borderColor: '#276B54', borderWidth: 3 },
  disabled: { opacity: 0.42 },
  pressed: { opacity: 0.75 },
});
