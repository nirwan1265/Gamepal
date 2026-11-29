import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { PlayingCard } from '@/src/components/PlayingCard';

const SEND_EVERY = 43;
const FLIGHT_MS = 230;

export function CardDealMotion({ names, cardsPerSeat, packetSize = 1, firstSeat = 0, totalCards, onComplete }: {
  names: string[];
  firstSeat?: number;
  onComplete: () => void;
} & ({ cardsPerSeat: number; packetSize?: number; totalCards?: never }
  | { totalCards: number; cardsPerSeat?: never; packetSize?: never })) {
  const [shuffle] = useState(() => new Animated.Value(0));
  const [deal] = useState(() => new Animated.Value(0));
  const [dealing, setDealing] = useState(false);
  const [landed, setLanded] = useState(0);
  const packets = totalCards === undefined
    ? names.length * Math.ceil(cardsPerSeat / packetSize)
    : Math.ceil(totalCards / packetSize);
  const { width } = useWindowDimensions();
  const columns = Math.min(names.length, 8, Math.max(2, Math.floor((Math.min(width - 56, 540)) / 54)));
  const feltHeight = 144 + Math.ceil(names.length / columns) * 96;

  useEffect(() => {
    let stopped = false;
    let reveal: ReturnType<typeof setTimeout> | undefined;
    const listener = deal.addListener(({ value }) => {
      const count = Math.min(packets, Math.max(0, 1 + Math.floor((value - FLIGHT_MS) / SEND_EVERY)));
      setLanded(count);
    });
    const fly = Animated.timing(deal, {
      toValue: (packets - 1) * SEND_EVERY + FLIGHT_MS,
      duration: (packets - 1) * SEND_EVERY + FLIGHT_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    const mix = Animated.timing(shuffle, {
      toValue: 1,
      duration: 540,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: false,
    });
    mix.start(({ finished }) => {
      if (stopped || !finished) return;
      setDealing(true);
      fly.start(({ finished: dealt }) => {
        if (stopped || !dealt) return;
        setLanded(packets);
        reveal = setTimeout(onComplete, 230);
      });
    });
    return () => {
      stopped = true;
      if (reveal !== undefined) clearTimeout(reveal);
      deal.removeListener(listener);
      mix.stop();
      fly.stop();
    };
  }, [packets, deal, shuffle, onComplete]);

  const layout = useMemo(() => names.map((_, index) => {
    const row = Math.floor(index / columns);
    const inRow = Math.min(columns, names.length - row * columns);
    const col = index % columns;
    return { top: 132 + row * 96, left: 100 * col / inRow, width: 100 / inRow };
  }), [columns, names]);

  const cards = useMemo(() => Array.from({ length: packets }, (_, index) => {
    const seat = layout[(firstSeat + index) % names.length];
    const start = index * SEND_EVERY;
    const end = start + FLIGHT_MS;
    return <Animated.View key={index} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.packet, {
      opacity: deal.interpolate({
        inputRange: [start - 1, start, end - 1, end], outputRange: [0, 1, 1, 0], extrapolate: 'clamp',
      }),
      left: deal.interpolate({
        inputRange: [start, end], outputRange: ['50%', `${seat.left + seat.width / 2}%`], extrapolate: 'clamp',
      }),
      top: deal.interpolate({
        inputRange: [start, (start + end) / 2, end], outputRange: [65, 89, seat.top + 35], extrapolate: 'clamp',
      }),
    }]}><PlayingCard compact faceDown/></Animated.View>;
  }), [deal, packets, names.length, firstSeat, layout]);

  return <View style={styles.content}>
    <Text accessibilityLiveRegion="polite" style={styles.title}>{dealing
      ? totalCards === undefined ? `Dealing ${cardsPerSeat} cards each…` : `Dealing ${totalCards} cards…`
      : 'Shuffling cards…'}</Text>
    <View style={[styles.felt, { height: feltHeight }]}>
      {[-1, 1].map(side => <Animated.View key={side} style={[styles.packet, {
        left: '50%',
        top: 65,
        transform: [
          { translateX: shuffle.interpolate({ inputRange: [0, .28, .6, 1], outputRange: [side * 8, side * 56, side * -23, side * 3] }) },
          { translateY: shuffle.interpolate({ inputRange: [0, .45, 1], outputRange: [0, side * 13, side * 2] }) },
          { rotate: shuffle.interpolate({ inputRange: [0, .35, 1], outputRange: ['0deg', `${side * 26}deg`, '0deg'] }) },
        ],
      }]}><PlayingCard compact faceDown/></Animated.View>)}

      {names.map((name, seat) => {
        const order = (seat - firstSeat + names.length) % names.length;
        const handSize = totalCards === undefined ? cardsPerSeat : Math.floor((totalCards + names.length - 1 - order) / names.length);
        const count = Math.min(handSize, Math.max(0, Math.floor((landed + names.length - 1 - order) / names.length)) * packetSize);
        const box = layout[seat];
        return <View key={seat} style={[styles.seat, { top: box.top, width: `${box.width}%`, left: `${box.left}%` }]}>
          <View style={[styles.stack, !count && styles.emptyStack]}>{count > 0 && <PlayingCard faceDown compact/>}</View>
          <Text numberOfLines={1} style={styles.name}>{name}</Text>
          <Text style={styles.count}>{count} / {handSize}</Text>
        </View>;
      })}

      {dealing && cards}
    </View>
    <Text style={styles.help}>Hands are dealt face down.</Text>
  </View>;
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 540, alignItems: 'center', gap: 16 },
  title: { color: '#FFF8EA', fontSize: 25, fontWeight: '900', textAlign: 'center' },
  felt: { width: '100%', borderRadius: 22, backgroundColor: '#246B57', borderWidth: 1, borderColor: '#3A846F' },
  packet: { position: 'absolute', marginLeft: -25, marginTop: -35 },
  seat: { position: 'absolute', alignItems: 'center', paddingHorizontal: 2 },
  stack: { width: 50, height: 70, borderRadius: 9, marginBottom: 4 },
  emptyStack: { borderWidth: 1, borderColor: '#A1B8AC', borderStyle: 'dashed' },
  name: { color: '#FFF8EA', fontWeight: '800', fontSize: 10, maxWidth: '100%' },
  count: { color: '#FFF8EA', fontSize: 11, fontWeight: '800', fontVariant: ['tabular-nums'] },
  help: { color: '#C8D3CC', fontSize: 14 },
});
