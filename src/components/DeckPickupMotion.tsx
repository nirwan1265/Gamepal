import { memo, useContext, useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { DeckStage } from './DeckStage';
import { measureAnchor, type CardAnchor } from './CardTransfer';
import { DeckBack, deckCardStyle } from './DeckPack';
import { suitSymbols } from './PlayingCard';
import { pickupLayout, type Pickup, type PickupCard, type PickupGroup } from './pickupLayout';

const size = .84;

const PrintedCard = memo(function PrintedCard({ card }: Pick<PickupCard, 'card'>) {
  if (!card) return <View style={deckCardStyle}><DeckBack /></View>;
  const red = card.suit === 'diamonds' || card.suit === 'hearts';
  const ink = red && s.red;
  return <View style={s.face}>
    <Text style={[s.rank, ink]} allowFontScaling={false}>{card.rank}</Text>
    <Text style={[s.suit, ink]} allowFontScaling={false}>{suitSymbols[card.suit]}</Text>
    <Text style={[s.rank, ink, s.bottom]} allowFontScaling={false}>{card.rank}</Text>
  </View>;
});

// The top public face stays visible while closed packets slide underneath.
// Rotate around the long edge, switching faces only when the pack is edge-on.
function Stack({ top, turn }: { top?: PickupCard; turn?: Animated.Value }) {
  const times = [0, .14, .32, .50, .68, .86, 1];
  const track = (...outputRange: number[]) => turn?.interpolate({ inputRange: times, outputRange });
  const back = turn?.interpolate({ inputRange: [.495, .505], outputRange: [0, 1], extrapolate: 'clamp' });
  return <>
    {turn && <Animated.View style={[s.spine, {
      opacity: track(0, 0, 0, 1, 0, 0, 0),
      transform: [{ translateY: track(0, 0, -14, -18, -12, 0, 0)! }],
    }]} />}
    <Animated.View style={[s.card, { transform: [
      { perspective: 540 },
      { translateY: track(-4, -7, -18, -23, -16, -3, -4) ?? -4 },
      { translateX: track(0, -2, -6, 0, 5, 1, 0) ?? 0 },
      { rotateY: turn?.interpolate({ inputRange: times,
        outputRange: ['0deg', '4deg', '38deg', '90deg', '142deg', '178deg', '180deg'] }) ?? '0deg' },
      { scale: track(size, .88, .97, 1, .95, .86, size) ?? size },
    ] }]}>
      {Array.from({ length: 6 }, (_, i) => <Animated.View key={i} style={[s.edge, {
        transform: [{ translateY: (5 - i) * 2 }, { translateX: track(0, 0, i, i * 2, i, 0, 0) ?? 0 }],
      }]} />)}
      <PrintedCard card={top?.card} />
      {turn && <Animated.View style={[deckCardStyle, { opacity: back, transform: [{ rotateY: '180deg' }] }]}>
        <DeckBack />
      </Animated.View>}
    </Animated.View>
  </>;
}

const Packet = memo(function Packet({ group, progress }: { group: PickupGroup; progress?: Animated.Value }) {
  return <>{group.cards.map(({ x, y, angle = 0, card, width, height }, i) => {
    const delay = .09 + i / Math.max(1, group.cards.length - 1) * Math.min(.44, .06 * (group.cards.length - 1));
    const times = [0, .12, .45, .78, 1].map(t => delay + (.97 - delay) * t);
    const track = (...outputRange: number[]) => progress
      ? progress.interpolate({ inputRange: times, outputRange, extrapolate: 'clamp' }) : outputRange[0];
    const rotation = progress ? progress.interpolate({ inputRange: times,
      outputRange: [angle, angle, angle * .7 - Math.sign(x) * 10, angle * .12, 0].map(v => v + 'deg'),
      extrapolate: 'clamp' }) : angle + 'deg';
    return <Animated.View key={i} style={[s.card, { transform: [
      { translateX: track(x, x * .98, x * .61, x * .08, 0) },
      { translateY: track(y, y - 3, y * .56 - 16, y * .08 - 9, -4) },
      { rotate: rotation },
      { scaleX: track(width / 60, width / 58, .78, .89, size) },
      { scaleY: track(height / 84, height / 81, .78, .89, size) },
    ] }]}><PrintedCard card={card} /></Animated.View>;
  })}</>;
});

export function DeckPickupMotion({ packets, index, progress, ready, scene }: {
  packets: Pickup[]; index: number; progress: Animated.Value;
  ready: (groups: PickupGroup[]) => void; scene?: PickupGroup[];
}) {
  const layer = useRef<CardAnchor>(null);
  const { width, height } = useWindowDimensions();
  const { targets, sources } = useContext(DeckStage)!;
  useEffect(() => {
    if (scene) return;
    let cancelled = false;
    const frame = requestAnimationFrame(async () => {
      // Read the old layout before replacing anything on the felt or hand rail.
      const registered = [...sources];
      const [root, positions, boxes] = await Promise.all([
        measureAnchor(layer.current ?? undefined),
        Promise.all(packets.map(p => measureAnchor(p.seat === undefined ? undefined : targets.get(p.seat)))),
        Promise.all(registered.map(([node]) => measureAnchor(node))),
      ]);
      if (cancelled) return;
      const w = root?.w ?? width, h = root?.h ?? height;
      function center(box: NonNullable<typeof root>) {
        return { x: box.x + box.w / 2 - (root?.x ?? 0) - w / 2,
          y: box.y + box.h / 2 - (root?.y ?? 0) - h / 2 };
      }
      const origins = positions.map((box, i) => {
        if (packets[i].seat === undefined) return { x: -w * .13, y: 0 };
        if (!box) return { x: 0, y: h * .36 };
        const { x, y } = center(box);
        return { x: Math.min(w / 2 - 24, Math.max(24 - w / 2, x)),
          y: Math.min(h / 2 - 24, Math.max(24 - h / 2, y)) };
      });
      const visible = boxes.flatMap((box, i) => {
        if (!box) return [];
        const { x, y } = center(box);
        if (Math.abs(x) > w / 2 || Math.abs(y) > h / 2) return [];
        const source = registered[i][1];
        return [{ ...source, x, y, width: source.width ?? box.w, height: source.height ?? box.h }];
      });
      ready(pickupLayout(packets, visible, origins));
    });
    return () => { cancelled = true; cancelAnimationFrame(frame); };
  }, [height, width, packets, ready, targets, sources, scene]);

  let top: PickupCard | undefined;
  for (let i = 0; scene && i < index; i++) {
    for (const item of scene[i].cards) if (item.card) top = item;
  }
  const turning = index === scene?.length;
  const cover = top && !scene?.[index]?.cards.some(c => c.card);
  const stack = index > 0 && <Stack top={top} turn={turning ? progress : undefined} />;
  return <View ref={layer} collapsable={false} style={s.layer} pointerEvents="none" testID="deck-pickup">
    {!cover && stack}
    {scene?.map((group, i) => i > index && <Packet group={group} key={i} />)}
    {scene?.[index] && <Packet group={scene[index]} progress={progress} />}
    {cover && stack}
  </View>;
}

const s = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  card: { position: 'absolute', width: 60, height: 84 },
  spine: { position: 'absolute', width: 11, height: 84, backgroundColor: '#fff6dc',
    borderRadius: 2, borderWidth: 1, borderColor: '#b5a48e' },
  edge: { ...StyleSheet.absoluteFill, backgroundColor: '#fff6dc', borderRadius: 6,
    borderColor: '#b5a48e', borderWidth: 1 },
  face: { ...StyleSheet.absoluteFill, backgroundColor: '#FFFDF8', borderRadius: 7, borderWidth: 1,
    borderColor: '#D7C9B2', justifyContent: 'center', boxShadow: '0px 2px 3px rgba(0,12,18,0.24)' },
  rank: { position: 'absolute', left: 3, top: 1, fontSize: 19, fontWeight: '900', color: '#17261F' },
  bottom: { top: 'auto', left: 'auto', bottom: 1, right: 3, transform: [{ rotate: '180deg' }] },
  suit: { fontSize: 30, fontWeight: '900', alignSelf: 'center', color: '#17261F' },
  red: { color: '#B4312D' },
});
