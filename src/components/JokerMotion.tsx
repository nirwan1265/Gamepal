import { useCardSizes } from '@/src/components/TableScenery';
import { useContext, useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import { useGameFeedback } from './GameFeedback';
import { CardFanContext, cardReorderActions, PlayingCard } from './PlayingCard';
import type { CardAnchor } from './CardTransfer';
import type { JokerPair } from '@/src/games/joker/engine';

export function JokerFace({ large = false, mini = false, selected, onPress }: { large?: boolean; mini?: boolean; selected?: boolean; onPress?: () => void }) {
  const sizes = useCardSizes();
  const fan = useContext(CardFanContext);
  const advance = fan?.advance;
  return <Pressable accessibilityLabel={onPress || fan?.nudge ? 'Joker' : 'Joker face'}
    accessibilityRole={onPress || fan?.nudge ? 'button' : undefined} disabled={!onPress && !fan?.nudge} onPress={onPress}
    accessibilityActions={fan?.nudge ? cardReorderActions : undefined}
    onAccessibilityAction={event => {
      const action = event.nativeEvent.actionName;
      if (action === 'earlier' || action === 'later') fan?.nudge?.(action === 'earlier' ? -1 : 1);
    }}
    style={[styles.face, large ? sizes.regular : mini ? sizes.mini : sizes.dense, advance !== undefined && styles.fanFace, selected && styles.selected]}>
    <Text style={[styles.symbol, large && styles.largeSymbol, mini && styles.miniSymbol,
      advance !== undefined && { fontSize: Math.max(9, Math.min(15, advance - 4)) }]}>🃏</Text>
    <Text style={[styles.rank, sizes.dense.width < 50 && { fontSize: 9 }, advance !== undefined && styles.fanRank]}>JOKER</Text>
  </Pressable>;
}

export function JokerDiscardPile({ pairs, top, anchor, mini }: {
  pairs: number;
  top?: JokerPair;
  anchor: (slot: number) => (node: CardAnchor | null) => void;
  mini?: boolean;
}) {
  const sizes = useCardSizes();
  return <View style={styles.pile} testID="joker-discard-pile">
    <View style={styles.pileCards} testID="joker-discard-pair">
      {([0, 1] as const).map(slot => <View key={slot} ref={anchor(slot)} collapsable={false}
        style={[styles.pileSlot, mini ? sizes.mini : sizes.compact]}>
        {top && <PlayingCard compact mini={mini} card={top[slot]} />}
      </View>)}
    </View>
    <View>
      <Text style={styles.pileLabel}>Discard pile</Text>
      <Text accessibilityLiveRegion="polite" style={styles.pairCount}>{pairs} {pairs === 1 ? 'pair' : 'pairs'}</Text>
    </View>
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
  face: { backgroundColor: '#FFFDF8', borderWidth: 1, borderColor: '#D7C9B2', borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  symbol: { fontSize: 25 },
  largeSymbol: { fontSize: 36 },
  miniSymbol: { fontSize: 17 },
  rank: { color: '#A93831', fontSize: 11, fontWeight: '900' },
  fanFace: { alignItems: 'flex-start', paddingLeft: 3 },
  fanRank: { fontSize: 7 },
  selected: { borderColor: '#D5A94E', borderWidth: 3, transform: [{ translateY: -8 }] },
  pile: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pileCards: { flexDirection: 'row', gap: 4 },
  pileSlot: { borderRadius: 9, borderWidth: 1, borderColor: '#78A999',
    borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  pileLabel: { color: '#FFF7E5', fontWeight: '800', fontSize: 14 },
  pairCount: { color: '#D9E9DF', fontSize: 13 },
  reveal: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 20, padding: 24 },
  title: { color: '#FFF8EA', fontSize: 28, fontWeight: '900', textAlign: 'center' },
  holder: { color: '#FFDB8C', fontSize: 17, fontWeight: '800', textAlign: 'center' },
});
