import { CardBackArt } from '@/src/components/CardBackArt';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { measureAnchor, type CardAnchor } from './CardTransfer';

export type TableDeal = {
  firstSeat?: number;
  onComplete: () => void;
} & ({ cardsPerSeat: number; packetSize?: number; totalCards?: never }
  | { totalCards: number; cardsPerSeat?: never; packetSize?: never });

type Point = { x: number; y: number };
const flight = 300;

export function CardDealMotion({ deal, seats, targets, hand }: {
  deal: TableDeal;
  seats: number;
  targets: Map<number, CardAnchor>;
  hand: React.RefObject<CardAnchor | null>;
}) {
  const { firstSeat = 0, packetSize = 1, onComplete } = deal;
  const count = deal.totalCards ?? seats * Math.ceil(deal.cardsPerSeat / packetSize);
  const interval = Math.min(105, Math.floor(2050 / count));
  const duration = (count - 1) * interval + flight;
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
      if (reduced || !root || !source) return onComplete();
      // The far row can scroll beyond the visible table at crowded tables.
      const ends = destinations.map(box => ({
        x: box ? Math.min(root.w - 12, Math.max(12, box.x + box.w / 2 - root.x)) : root.w / 2,
        y: box ? box.y + box.h / 2 - root.y : 55,
      }));
      setPaths({ start: { x: source.x - root.x, y: source.y - root.y }, ends });
    });
    return () => { cancelled = true; cancelAnimationFrame(frame); };
  }, [seats, targets, hand, onComplete]);

  useEffect(() => {
    if (!paths) return;
    const motion = Animated.timing(clock, { toValue: duration, duration, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' });
    motion.start(({ finished }) => { if (finished) onComplete(); });
    return () => motion.stop();
  }, [paths, duration, clock, onComplete]);

  return <View ref={layer} collapsable={false} pointerEvents="none" testID="table-deal"
    accessible accessibilityLabel="Dealing cards" style={StyleSheet.absoluteFill}>
    {paths && Array.from({ length: count }, (_, i) => {
      const { start, ends } = paths;
      const end = ends[(firstSeat + i) % seats];
      const offset = Math.min(3, Math.floor(i / seats)) * 2;
      const t = interval * i;
      const inputRange = [t, t + flight / 2, t + flight];
      const track = (...outputRange: number[]) => clock.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
      return <Animated.View key={i} style={[styles.card, {
        opacity: clock.interpolate({ inputRange: [t - 1, t], outputRange: [0, 1], extrapolate: 'clamp' }),
        transform: [
          { translateX: track(start.x, (start.x + end.x) / 2, end.x + offset) },
          { translateY: track(start.y, (start.y + end.y) / 2 - 16, end.y - offset / 2) },
          { rotate: clock.interpolate({ inputRange, outputRange: ['-6deg', end.x < start.x ? '-22deg' : '22deg', '5deg'], extrapolate: 'clamp' }) },
          { scale: track(.7, 1.25, .65) },
        ],
      }]}><CardBackArt><View style={styles.inset} /></CardBackArt></Animated.View>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  card: { position: 'absolute', left: -11, top: -15, width: 22, height: 30, overflow: 'hidden',
    backgroundColor: '#A6372D', borderWidth: 1, borderColor: '#FFF3CC', borderRadius: 4 },
  inset: { margin: 2, flex: 1, borderWidth: 1, borderColor: '#F3C473', borderRadius: 2 },
});
