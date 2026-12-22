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

export function JokerDiscards({ pairs, visible, anchor, mini }: {
  pairs: JokerPair[];
  visible: number;
  anchor: (slot: number) => (node: CardAnchor | null) => void;
  mini: boolean;
}) {
  const sizes = useCardSizes();
  const {width,height} = mini ? sizes.mini : sizes.compact;
  // Keep a stable landing spot for each pair, including while its cards are in flight.
  const [spots] = useState(() => Array.from({length:26}, (_,i) => ({
    x: ((i * 0.618 + Math.random() * 0.22) % 1) * 100,
    y: Math.random() * 100,
    angle: Math.random() * 24 - 12,
  })));
  return <View pointerEvents="none" testID="joker-discards" style={{width:'100%',height:height + (mini ? 18 : 48)}}>
    <View style={{marginHorizontal:width, marginVertical:height/2, flex:1}}>
      {pairs.map((cards,i) => {
        const {x,y,angle} = spots[i];
        return <View key={i} style={{position:'absolute',left:`${x}%`,top:`${y}%`,marginLeft:-width,
          marginTop:-height/2,flexDirection:'row',transform:[{rotate:`${angle}deg`}]}}>
          {cards.map((card,j) => <View key={j} ref={anchor(i*2+j)} collapsable={false}
            style={{width,height,transform:[{rotate:j?'4deg':'-3deg'}]}}>
            {i < visible && <PlayingCard pickupAngle={angle + (j ? 4 : -3)} compact mini={mini} card={card}/>}
          </View>)}
        </View>;
      })}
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
  reveal: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 20, padding: 24 },
  title: { color: '#FFF8EA', fontSize: 28, fontWeight: '900', textAlign: 'center' },
  holder: { color: '#FFDB8C', fontSize: 17, fontWeight: '800', textAlign: 'center' },
});
