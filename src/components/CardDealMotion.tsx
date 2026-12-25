import { useMatchHidden } from '@/src/hooks/matchClock';
import { useGameFeedback } from './GameFeedback';
import { CardBackArt } from '@/src/components/CardBackArt';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, Text, StyleSheet, View } from 'react-native';
import { measureAnchor, type CardAnchor } from './CardTransfer';

export type TableDeal = {
  firstSeat?: number;
  onComplete: () => void;
} & ({ cardsPerSeat: number; packetSize?: number; totalCards?: never }
  | { totalCards: number; cardsPerSeat?: never; packetSize?: never });

type Point = { x: number; y: number };
const flight = 410;

export function SkipDeal({ onPress }: { onPress: () => void }) {
  return <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
    <Pressable accessibilityRole="button" accessibilityLabel="Skip deal" onPress={onPress}
      style={{ minHeight: 44, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: '#211a54', borderRadius: 12 }}>
      <Text style={{ color: 'white', fontWeight: '700' }}>Skip deal</Text>
    </Pressable>
  </View>;
}

export function CardDealMotion({ deal, seats, targets, hand }: {
  deal: TableDeal;
  seats: number;
  targets: Map<number, CardAnchor>;
  hand: React.RefObject<CardAnchor | null>;
}) {
  const { firstSeat = 0, packetSize = 1, onComplete } = deal;
  const completed = useRef(false);
  const finish = useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    onComplete();
  }, [onComplete]);
  const background = useMatchHidden();
  const { skipDeal } = useGameFeedback();
  useEffect(() => { if (skipDeal || background) finish(); }, [skipDeal, background, finish]);
  const count = deal.totalCards ?? seats * Math.ceil(deal.cardsPerSeat / packetSize);
  const interval = Math.min(155, Math.floor(3180 / count));
  const duration = (count - 1) * interval + flight + 150;
  const layer = useRef<CardAnchor>(null);
  const [clock] = useState(() => new Animated.Value(0));
  const [paths, setPaths] = useState<{ start: Point; ends: Point[] }>();

  useEffect(() => {
    let cancelled = false;
    const frame = requestAnimationFrame(async () => {
      const [reduced, root, source, ...destinations] = await Promise.all([
        AccessibilityInfo.isReduceMotionEnabled().catch(() => false),
        measureAnchor(layer.current ?? undefined), measureAnchor(hand.current ?? undefined),
        ...Array.from({ length: seats }, (_, i) => measureAnchor(targets.get(i))),
      ]);
      if (cancelled) return;
      if (reduced || !root || !source) return finish();
      // The far row can scroll beyond the visible table at crowded tables.
      const ends = destinations.map(box => ({
        x: box ? Math.min(root.w - 12, Math.max(12, box.x + box.w / 2 - root.x)) : root.w / 2,
        y: box ? box.y + box.h / 2 - root.y : 55,
      }));
      setPaths({ start: { x: source.x - root.x, y: source.y - root.y }, ends });
    });
    return () => { cancelled = true; cancelAnimationFrame(frame); };
  }, [seats, targets, hand, finish]);

  useEffect(() => {
    if (!paths) return;
    const motion = Animated.timing(clock, { toValue: duration, duration, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' });
    motion.start(({ finished }) => { if (finished) finish(); });
    return () => motion.stop();
  }, [paths, duration, clock, finish]);

  return <View ref={layer} collapsable={false} pointerEvents="box-none" testID="table-deal"
    style={StyleSheet.absoluteFill}>
    {paths && Array.from({ length: count }, (_, i) => {
      const { start, ends } = paths;
      const end = ends[(firstSeat + i) % seats];
      const round = Math.floor(i / seats);
      const offset = (Math.min(4, round) - 2) * 3;
      const direction = end.x < start.x ? -1 : 1;
      const lift = Math.min(36, Math.hypot(end.x - start.x, end.y - start.y) * .14);
      const t = interval * i;
      const inputRange = [t, t + flight * .2, t + flight * .5, t + flight * .83, t + flight];
      const track = (...outputRange: number[]) => clock.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
      return <Animated.View pointerEvents="none" key={i} style={[styles.card, {
        opacity: clock.interpolate({ inputRange: [t, t + 32], outputRange: [0, 1], extrapolate: 'clamp' }),
        transform: [
          { translateX: track(start.x, start.x * .84 + end.x * .16, start.x * .4 + end.x * .6,
            end.x + offset - (end.x - start.x) * .045, end.x + offset) },
          { translateY: track(start.y, start.y * .84 + end.y * .16 - lift * .55,
            start.y * .4 + end.y * .6 - lift, end.y - (end.y - start.y) * .045 - 4, end.y - offset / 3) },
          { rotate: clock.interpolate({ inputRange, outputRange: ['-4deg', direction * 9 + 'deg',
            direction * 18 + 'deg', offset * 2 + direction * 2 + 'deg', offset * 2 + 'deg'], extrapolate: 'clamp' }) },
          { scale: track(.8, 1.2, 1.42, .92, .75) },
        ],
      }]}><CardBackArt><View style={styles.inset} /></CardBackArt></Animated.View>;
    })}
    <SkipDeal onPress={finish} />
  </View>;
}

const styles = StyleSheet.create({
  card: { position: 'absolute', left: -11, top: -15, width: 22, height: 30, overflow: 'hidden',
    backgroundColor: '#A6372D', borderWidth: 1, borderColor: '#FFF3CC', borderRadius: 4 },
  inset: { margin: 2, flex: 1, borderWidth: 1, borderColor: '#F3C473', borderRadius: 2 },
});
