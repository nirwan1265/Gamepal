import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';

import { measureAnchor, type CardAnchor } from '@/src/components/CardTransfer';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { TableSeatAvatar } from '@/src/components/TableSeatAvatar';

type Seat = { id: number; name: string; status: 'arranging' | 'ready' | 'packed' };
const CHIP_OFFSETS = [0, 4, 8, 12];
const CHIP_SIZE = 28;
const CHIP_TOP = 10;
const chipImage = require('../../../assets/icons/maal-chip.png');

export function KittiPotStack({ label, showChips = true }: { label: string; showChips?: boolean }) {
  return <View style={styles.potStack}>
    <View style={styles.potChips} pointerEvents="none">
      {showChips && CHIP_OFFSETS.map(offset => <Image key={offset} source={chipImage}
        accessible={false}
        style={[styles.chip, { top: CHIP_TOP - offset * 0.55 }]} />)}
    </View>
    <Text style={styles.potLabel}>{label}</Text>
  </View>;
}

export function KittiPayout({ players, winnerId, amount, onComplete }: {
  players: Seat[];
  winnerId?: number;
  amount: string;
  onComplete: () => void;
}) {
  const [landed, setLanded] = useState(false);
  const pot = useRef<CardAnchor>(null);
  const destination = useRef<CardAnchor>(null);
  const winner = players.find(player => player.id === winnerId);
  const land = useCallback(() => setLanded(true), []);

  useEffect(() => {
    if (winner && !landed) return;
    const timer = setTimeout(onComplete, landed ? 620 : 1050);
    return () => clearTimeout(timer);
  }, [winner, landed, onComplete]);

  return <View style={styles.scene}>
    <Text accessibilityRole="header" style={styles.title}>Kitti settlement</Text>
    <View style={styles.table}>
      <View style={styles.seats}>
        {players.map(player => (
          <View key={player.id} style={[styles.seat, winner?.id === player.id && styles.highlight]}>
            <TableSeatAvatar seat={player.id} active={winner?.id === player.id} />
            <Text numberOfLines={1} style={styles.seatName}>{player.name}</Text>
            {winner?.id === player.id && <>
              <View ref={destination} collapsable={false} style={styles.awardSpot}>
                {landed && <Image source={chipImage} style={styles.awardChip} accessible={false} />}
              </View>
              {landed && <Text style={styles.awarded}>{amount}</Text>}
            </>}
            {player.status === 'packed' && <Text style={styles.seatDetail}>Packed</Text>}
          </View>
        ))}
      </View>
      <View ref={pot} collapsable={false} style={styles.pot} accessibilityLiveRegion="polite">
        {landed && <Text style={styles.potLabel}>Awarded to {winner?.name}</Text>}
        {winner
          ? !landed && <ChipPayout pot={pot} destination={destination} onLanded={land} label={`Pot · ${amount}`} />
          : <KittiPotStack label={`Carry pot · ${amount}`} />}
      </View>
    </View>
    <Text accessibilityLiveRegion="polite" style={styles.outcome}>
      {winner ? landed ? `${winner.name === 'You' ? 'You win' : `${winner.name} wins`} the pot!` : `Paying ${winner.name}…`
        : 'The chips stay for the next deal.'}
    </Text>
  </View>;
}

function ChipPayout({ pot, destination, onLanded, label }: {
  pot: { current: CardAnchor | null };
  destination: { current: CardAnchor | null };
  onLanded: () => void;
  label: string;
}) {
  const { cue } = useGameFeedback();
  const [progress] = useState(() => new Animated.Value(0));
  const [distance, setDistance] = useState<{ x: number; y: number }>();

  useEffect(() => {
    let cancelled = false;
    let animation: Animated.CompositeAnimation | undefined;
    const timer = setTimeout(async () => {
      const [start, end] = await Promise.all([measureAnchor(pot.current ?? undefined), measureAnchor(destination.current ?? undefined)]);
      if (cancelled) return;
      if (!start || !end) {
        onLanded();
        return;
      }
      setDistance({
        x: end.x + end.w / 2 - (start.x + start.w / 2),
        y: end.y + end.h / 2 - (start.y + CHIP_TOP + CHIP_SIZE / 2),
      });
      cue('chip');
      animation = Animated.timing(progress, {
        toValue: 1,
        duration: 650,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      });
      animation.start(({ finished }) => {
        if (!cancelled && finished) onLanded();
      });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      animation?.stop();
    };
  }, [cue, destination, onLanded, pot, progress]);

  return <>
    <KittiPotStack label={label} showChips={!distance} />
    {distance && <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityLabel="Chips moving to the winner">
      {CHIP_OFFSETS.map((offset, index) => {
        const start = index * .065;
        const end = start + .8;
        const path = [start, (start + end) / 2, end];
        return <Animated.Image key={offset} source={chipImage} accessible={false} style={[styles.flyingChip, {
          transform: [
            { translateX: progress.interpolate({ inputRange: path, outputRange: [0, distance.x / 2 + (index - 1.5) * 12, distance.x], extrapolate: 'clamp' }) },
            { translateY: progress.interpolate({ inputRange: path, outputRange: [-offset * 0.55, distance.y / 2 - 14, distance.y], extrapolate: 'clamp' }) },
            { rotate: progress.interpolate({ inputRange: path, outputRange: ['0deg', '70deg', '140deg'], extrapolate: 'clamp' }) },
          ],
        }]} />;
      })}
    </View>}
  </>;
}

const styles = StyleSheet.create({
  scene: { width: '100%', maxWidth: 540, alignSelf: 'center', gap: 9 },
  title: { color: '#FFF8EA', fontSize: 25, fontWeight: '900', textAlign: 'center' },
  table: { borderRadius: 22, padding: 7, backgroundColor: '#246B57', borderWidth: 2, borderColor: '#C59864' },
  seats: { flexDirection: 'row', alignItems: 'flex-start', gap: 3 },
  seat: { flex: 1, minWidth: 0, minHeight: 60, borderRadius: 8, alignItems: 'center', padding: 3, borderWidth: 1, borderColor: 'transparent' },
  seatName: { color: '#FFF8EA', fontWeight: '800', fontSize: 11, maxWidth: '100%', marginTop: 2 },
  seatDetail: { color: '#D4E5DB', fontSize: 10 },
  awarded: { color: '#FFDA86', fontSize: 10, fontWeight: '900', textAlign: 'center' },
  awardSpot: { alignItems: 'center', width: 22, height: 22 },
  awardChip: { width: 22, height: 22 },
  pot: { alignItems: 'center', alignSelf: 'stretch', minHeight: 51, marginTop: 6, zIndex: 1 },
  potStack: { alignItems: 'center', minHeight: 50 },
  potChips: { width: CHIP_SIZE, height: CHIP_TOP + CHIP_SIZE },
  chip: { position: 'absolute', width: CHIP_SIZE, height: CHIP_SIZE },
  potLabel: { color: '#FFE2A1', fontWeight: '900', textAlign: 'center', fontSize: 14 },
  flyingChip: { position: 'absolute', left: '50%', marginLeft: -CHIP_SIZE / 2, top: CHIP_TOP, width: CHIP_SIZE, height: CHIP_SIZE },
  highlight: { backgroundColor: '#41583D', borderColor: '#F2C880' },
  outcome: { color: '#FFE2A1', fontWeight: '800', textAlign: 'center', fontSize: 14, marginVertical: 3 },
});
