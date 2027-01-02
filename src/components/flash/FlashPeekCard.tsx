import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { target } from '@/src/tutorial/targets';
import { PlayingCard } from '@/src/components/PlayingCard';
import type { FlashCard } from '@/src/games/flash/engine';

export function FlashPeekCard({ card, position, onPeek, seat, mark }: { mark?: string; seat: number; card?: FlashCard; position: number; onPeek?: () => void }) {
  const [faceUp, setFaceUp] = useState(!!card);
  const [turn] = useState(() => new Animated.Value(card ? 1 : 0));

  useEffect(() => {
    if (!card) {
      setFaceUp(false);
      turn.setValue(0);
      return;
    }
    let cancelled = false;
    const listener = turn.addListener(({ value }) => {
      if (!cancelled && value >= 0.5) setFaceUp(true);
    });
    let flip: Animated.CompositeAnimation | undefined;
    async function reveal() {
      const reduced = await AccessibilityInfo.isReduceMotionEnabled().catch(() => false);
      if (cancelled) return;
      if (reduced) {
        turn.setValue(1);
        setFaceUp(true);
        return;
      }
      flip = Animated.timing(turn, { toValue: 1, duration: 260, useNativeDriver: true });
      flip.start(({ finished }) => { if (finished && !cancelled) setFaceUp(true); });
    }
    void reveal();
    return () => {
      cancelled = true;
      turn.removeListener(listener);
      flip?.stop();
    };
  }, [card, turn]);

  const visible = card && faceUp ? card : undefined;
  return <Animated.View ref={target(mark)} collapsable={false} style={{ transform: [
    { perspective: 500 },
    { rotateY: turn.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '90deg', '0deg'] }) },
  ] }}>
    <PlayingCard dense pickupSeat={seat} card={visible} faceDown={!visible}
      label={onPeek ? `Reveal card ${position}` : undefined} onPress={onPeek} />
  </Animated.View>;
}
