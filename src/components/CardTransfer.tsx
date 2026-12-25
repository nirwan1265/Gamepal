import { useMatchHidden } from '@/src/hooks/matchClock';
import { useCardSizes } from '@/src/components/TableScenery';
import { useEffect, useState, type ComponentRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useWidePlay } from './PlayColumns';
import { PlayingCard } from '@/src/components/PlayingCard';
import type { CardFlight, CardMotion } from '@/src/games/cardMotion';

export type CardAnchor = ComponentRef<typeof View>;
type Rect = { x: number; y: number; w: number; h: number };
type Point = { x: number; y: number };
type FlightPath = CardFlight & { start: Point; end: Point };

export function measureAnchor(view?: CardAnchor): Promise<Rect | undefined> {
  if (!view) return Promise.resolve(undefined);
  if (Platform.OS === 'web') {
    const box = (view as unknown as HTMLElement).getBoundingClientRect();
    return Promise.resolve(box.width && box.height ? { x: box.left, y: box.top, w: box.width, h: box.height } : undefined);
  }
  return new Promise(resolve => {
    const fallback = setTimeout(() => resolve(undefined), 95);
    view.measureInWindow((x, y, w, h) => {
      clearTimeout(fallback);
      resolve(w > 0 && h > 0 ? { x, y, w, h } : undefined);
    });
  });
}

export function CardTransfer<T extends CardMotion>({ transfer, anchors, onComplete, dense = false }: {
  transfer: T;
  anchors: Map<string, CardAnchor>;
  onComplete: (transfer: T) => void;
  dense?: boolean;
}) {
  const sizes = useCardSizes();
  const { wide } = useWidePlay();
  const [paths, setPaths] = useState<FlightPath[]>([]);
  const [progress] = useState(() => new Animated.Value(0));
  const dimensions = useWindowDimensions();
  const fallbackW = dimensions.width;
  const fallbackH = dimensions.height;

  const background = useMatchHidden();
  useEffect(() => {
    let cancelled = false;
    if (background) { onComplete(transfer); return; }
    let animation: Animated.CompositeAnimation | undefined;
    async function go() {
      const keys = new Set(['table', ...transfer.flights.flatMap(flight => [flight.from, flight.to])]);
      const measured = await Promise.all([...keys].map(async key => [
        key, await measureAnchor(anchors.get(key) ?? (key.startsWith('hand:') ? anchors.get('hand') : undefined)),
      ] as const));
      if (cancelled) return;

      const boxes = new Map(measured);
      const root = boxes.get('table') ?? { x: 0, y: 0, w: fallbackW, h: fallbackH };
      const { width: cardWidth, height: cardHeight } = dense ? sizes.dense : sizes.compact;
      function cardAt(x: number, y: number, scale = 1): Point {
        const halfW = cardWidth * scale / 2;
        const halfH = cardHeight * scale / 2;
        return {
          x: Math.max(halfW + 3, Math.min(root.w - halfW - 3, x)) - cardWidth / 2,
          y: Math.max(halfH + 3, Math.min(root.h - halfH - 3, y)) - cardHeight / 2,
        };
      }
      // Offscreen sources and targets enter or leave through the nearest visible edge.
      function place(key: string, spreadX = 0, spreadY = 0, scale = 1): Point {
        const box = boxes.get(key);
        const x = box ? box.x - root.x + box.w / 2 : root.w * (key === 'stock' ? .5 : key === 'discard' ? .64 : .42);
        const y = box ? box.y - root.y + Math.min(box.h, cardHeight) / 2 : root.h * (key === 'stock' ? .5 : key.startsWith('hand') ? .72 : .33);
        return cardAt(x + spreadX, y + spreadY, scale);
      }
      setPaths(transfer.flights.map(flight => ({
        ...flight,
        start: flight.fromPoint ? cardAt(flight.fromPoint.x - root.x, flight.fromPoint.y - root.y) : place(flight.from),
        end: place(flight.to, flight.spreadX, flight.spreadY, flight.endScale),
      })));
      progress.setValue(0);
      animation = Animated.timing(progress, {
        toValue: 1,
        duration: 390 + Math.min(240, Math.max(0, transfer.flights.length - 1) * 24),
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      });
      animation.start(() => { if (!cancelled) onComplete(transfer); });
    }

    void go();
    return () => { cancelled = true; animation?.stop(); };
  }, [background, transfer, anchors, progress, onComplete, fallbackW, fallbackH, dense, sizes]);

  const groupSize = transfer.flightGroupSize ?? 1;
  const groups = Math.ceil(paths.length / groupSize);
  return <View pointerEvents="none" style={styles.layer}>
    {!dense && <Text accessibilityLiveRegion="polite" style={wide ? styles.hiddenNotice : styles.notice}>{transfer.label}</Text>}
    {paths.map(({ start, end, card, to, endScale = 1 }, index) => {
      const stagger = groups > 1 ? Math.floor(index / groupSize) / (groups - 1) * 0.36 : 0;
      const arrival = groups > 1 ? stagger + 0.64 : 1;
      const path = [stagger, (stagger + arrival) / 2, arrival];
      const arc = to === 'discard' ? 28 : 18;
      const tilt = to === 'discard' ? '15deg' : index % 2 ? '8deg' : '-8deg';
      return <Animated.View key={index} pointerEvents="none" style={[styles.card, {
        opacity: progress.interpolate({ inputRange: [stagger - .001, stagger], outputRange: [0, 1], extrapolate: 'clamp' }),
        transform: [
          { translateX: progress.interpolate({ inputRange: path, outputRange: [start.x, (start.x + end.x) / 2, end.x], extrapolate: 'clamp' }) },
          { translateY: progress.interpolate({ inputRange: path, outputRange: [start.y, (start.y + end.y) / 2 - arc, end.y], extrapolate: 'clamp' }) },
          { rotate: progress.interpolate({ inputRange: path, outputRange: ['0deg', tilt, '0deg'], extrapolate: 'clamp' }) },
          { scale: progress.interpolate({ inputRange: [path[0], path[2]], outputRange: [1, endScale], extrapolate: 'clamp' }) },
        ],
      }]}><PlayingCard compact dense={dense} faceDown={!card} card={card}/></Animated.View>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 20, alignItems: 'center' },
  hiddenNotice: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  notice: { marginTop: 5, backgroundColor: '#FFF8EA', color: '#17261F', borderRadius: 12, paddingVertical: 6, paddingHorizontal: 12, fontSize: 13, fontWeight: '800' },
  card: { position: 'absolute', left: 0, top: 0 },
});
