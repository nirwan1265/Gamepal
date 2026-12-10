import { useContext, useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import { useGameFeedback } from './GameFeedback';
import { CardFanContext, cardReorderActions, DENSE_CARD, MINI_CARD, PlayingCard } from './PlayingCard';
import type { CardAnchor } from './CardTransfer';

export function JokerFace({ large = false, mini = false, selected, onPress }: { large?: boolean; mini?: boolean; selected?: boolean; onPress?: () => void }) {
  const fan = useContext(CardFanContext);
  const advance = fan?.advance;
  return <Pressable accessibilityLabel={onPress || fan?.nudge ? 'Joker' : 'Joker face'}
    accessibilityRole={onPress || fan?.nudge ? 'button' : undefined} disabled={!onPress && !fan?.nudge} onPress={onPress}
    accessibilityActions={fan?.nudge ? cardReorderActions : undefined}
    onAccessibilityAction={event => {
      const action = event.nativeEvent.actionName;
      if (action === 'earlier' || action === 'later') fan?.nudge?.(action === 'earlier' ? -1 : 1);
    }}
    style={[styles.face, large && styles.large, mini && MINI_CARD, advance !== undefined && styles.fanFace, selected && styles.selected]}>
    <Text style={[styles.symbol, large && styles.largeSymbol, mini && styles.miniSymbol,
      advance !== undefined && { fontSize: Math.max(9, Math.min(15, advance - 4)) }]}>🃏</Text>
    <Text style={[styles.rank, advance !== undefined && styles.fanRank]}>JOKER</Text>
  </Pressable>;
}

export function JokerDiscardPile({ pairs, anchor, mini }: {
  pairs: number;
  anchor: (node: CardAnchor | null) => void;
  mini?: boolean;
}) {
  return <View style={[styles.pile, mini && styles.miniPile]}>
    <View ref={anchor} collapsable={false} style={[styles.pileSlot, mini && styles.miniPileSlot]}>
      {pairs > 0 && <>
        <View style={[styles.pileBottom, mini && MINI_CARD]} />
        <View style={styles.pileTop}><PlayingCard compact mini={mini} faceDown /></View>
      </>}
    </View>
    <Text style={styles.pileLabel}>Discard pile</Text>
    <Text style={styles.pairCount}>{pairs} {pairs === 1 ? 'pair' : 'pairs'}</Text>
  </View>;
}

export function FinalJokerReveal({ holder, onComplete }: { holder: string; onComplete: () => void }) {
  const [progress] = useState(() => new Animated.Value(0));
  const [faceUp, setFaceUp] = useState(false);
  const { cue } = useGameFeedback();

  useEffect(() => {
    let turned = false;
    let done: ReturnType<typeof setTimeout> | undefined;
    const listener = progress.addListener(({ value }) => {
      if (value >= 0.5 && !turned) {
        turned = true;
        setFaceUp(true);
        cue('card');
      }
    });
    const flip = Animated.sequence([
      Animated.delay(300),
      Animated.timing(progress, { toValue: 1, duration: 620, easing: Easing.linear, useNativeDriver: false }),
    ]);
    flip.start(({ finished }) => {
      if (finished) {
        setFaceUp(true);
        done = setTimeout(onComplete, 950);
      }
    });
    return () => {
      progress.removeListener(listener);
      flip.stop();
      if (done !== undefined) clearTimeout(done);
    };
  }, [cue, onComplete, progress]);

  return <View style={styles.reveal}>
    <Text accessibilityRole="header" style={styles.title}>The last card</Text>
    <Animated.View style={{ transform: [
      { perspective: 600 },
      { rotateY: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '90deg', '0deg'] }) },
    ] }}>
      {faceUp ? <JokerFace large /> : <PlayingCard faceDown />}
    </Animated.View>
    <Text accessibilityLiveRegion="polite" style={styles.holder}>{faceUp ? holder : 'Revealing the final card…'}</Text>
  </View>;
}

const styles = StyleSheet.create({
  face: { width: 50, height: 70, backgroundColor: '#FFFDF8', borderWidth: 1, borderColor: '#D7C9B2', borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  large: { width: 68, height: 96 },
  symbol: { fontSize: 25 },
  largeSymbol: { fontSize: 36 },
  miniSymbol: { fontSize: 17 },
  rank: { color: '#A93831', fontSize: 11, fontWeight: '900' },
  fanFace: { ...DENSE_CARD, alignItems: 'flex-start', paddingLeft: 3 },
  fanRank: { fontSize: 7 },
  selected: { borderColor: '#D5A94E', borderWidth: 3, transform: [{ translateY: -8 }] },
  pile: { alignItems: 'center', minWidth: 76 },
  miniPile: { minWidth: 52 },
  pileSlot: { width: 54, height: 72, borderRadius: 9, borderWidth: 1, borderColor: '#78A999', borderStyle: 'dashed' },
  miniPileSlot: { width: 39, height: 49 },
  pileTop: { position: 'absolute', top: 0, left: 1 },
  pileBottom: { position: 'absolute', top: 2, left: 5, width: 47, height: 67, borderRadius: 9, backgroundColor: '#7A211D', transform: [{ rotate: '7deg' }] },
  pileLabel: { color: '#FFF7E5', fontWeight: '800', fontSize: 14, marginTop: 4 },
  pairCount: { color: '#D9E9DF', fontSize: 13 },
  reveal: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 20, padding: 24 },
  title: { color: '#FFF8EA', fontSize: 28, fontWeight: '900', textAlign: 'center' },
  holder: { color: '#FFDB8C', fontSize: 17, fontWeight: '800', textAlign: 'center' },
});
