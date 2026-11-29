import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { useGameFeedback } from './GameFeedback';
import { PlayingCard } from './PlayingCard';
import type { MarriageCard } from '@/src/games/marriage/deck';

const TURN_MS = 520;
const NEXT_GROUP_MS = 280;

type RevealGroup = { cards: MarriageCard[]; label: string; detail?: string };

export function DrawPairsReveal({ groups, wild, announcement, onComplete }: {
  groups: RevealGroup[];
  wild?: string;
  announcement: string;
  onComplete: () => void;
}) {
  const [progress] = useState(() => new Animated.Value(0));
  const [faceUpCount, setFaceUpCount] = useState(0);
  const { cue } = useGameFeedback();

  useEffect(() => {
    let lastCount = 0;
    let hold: ReturnType<typeof setTimeout> | undefined;
    const duration = (groups.length - 1) * NEXT_GROUP_MS + TURN_MS;
    const listener = progress.addListener(({ value }) => {
      const count = Math.min(groups.length, Math.max(0, 1 + Math.floor((value - TURN_MS / 2) / NEXT_GROUP_MS)));
      if (count === lastCount) return;
      lastCount = count;
      setFaceUpCount(count);
      cue('card');
    });
    const flip = Animated.timing(progress, { toValue: duration, duration, easing: Easing.linear, useNativeDriver: false });
    flip.start(({ finished }) => {
      if (finished) {
        setFaceUpCount(groups.length);
        hold = setTimeout(onComplete, 1300);
      }
    });
    return () => {
      progress.removeListener(listener);
      flip.stop();
      if (hold !== undefined) clearTimeout(hold);
    };
  }, [cue, groups.length, onComplete, progress]);

  return <View style={s.scene}>
    <Text accessibilityRole="header" style={s.title}>{announcement}</Text>
    {groups.map(({ cards, label, detail }, index) => {
      const faceUp = index < faceUpCount;
      const first = index * NEXT_GROUP_MS;
      const rotate = progress.interpolate({
        inputRange: [first, first + TURN_MS / 2, first + TURN_MS],
        outputRange: ['0deg', '90deg', '0deg'],
        extrapolate: 'clamp',
      });
      return <View key={index} style={s.hand}>
        <View style={s.heading}>
          <Text style={s.name}>{label}</Text>
          {faceUp && detail && <Text style={s.detail}>{detail}</Text>}
        </View>
        <View style={s.cards}>
          {cards.map(card => <Animated.View key={card.id} style={{ transform: [{ perspective: 600 }, { rotateY: rotate }] }}>
            <PlayingCard card={faceUp ? card : undefined} faceDown={!faceUp} highlighted={faceUp && card.rank === wild} compact />
          </Animated.View>)}
        </View>
      </View>;
    })}
  </View>;
}

const s = StyleSheet.create({
  scene: { width: '100%', maxWidth: 390, alignSelf: 'center', gap: 7 },
  title: { color: '#FFF8EA', fontSize: 24, fontWeight: '900', textAlign: 'center', marginBottom: 5 },
  hand: { paddingVertical: 5, paddingHorizontal: 7, borderRadius: 11, backgroundColor: '#264C3E', gap: 5 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { color: '#FFF8EA', fontSize: 14, fontWeight: '800', flexShrink: 1 },
  detail: { color: '#FFE6A8', fontSize: 12, fontWeight: '800' },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
});
