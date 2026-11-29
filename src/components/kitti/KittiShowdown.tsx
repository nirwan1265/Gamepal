import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';

import { measureAnchor, type CardAnchor } from '@/src/components/CardTransfer';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { PlayingCard } from '@/src/components/PlayingCard';
import { TableSeatAvatar } from '@/src/components/TableSeatAvatar';
import { flashHandLabels, rankFlashHand, type FlashCard, type FlashSequenceRule } from '@/src/games/flash/engine';
import type { KittiResolution } from '@/src/games/kitti/engine';

type Seat = { id: number; name: string; groups: FlashCard[][]; status: 'arranging' | 'ready' | 'packed' };
const SHOWING_COUNT = 3;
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

export function KittiShowdown({ players, resolution, sequenceRule, amount, wonByPacking, onComplete }: {
  players: Seat[];
  resolution: KittiResolution;
  sequenceRule: FlashSequenceRule;
  amount: string;
  wonByPacking: boolean;
  onComplete: () => void;
}) {
  const [index, setIndex] = useState(wonByPacking ? SHOWING_COUNT : 0);
  const [landed, setLanded] = useState(false);
  const pot = useRef<CardAnchor>(null);
  const destination = useRef<CardAnchor>(null);
  const winner = players.find(player => player.id === resolution.winnerId);
  const settling = index === SHOWING_COUNT;
  const advance = useCallback(() => setIndex(current => current + 1), []);
  const land = useCallback(() => setLanded(true), []);

  useEffect(() => {
    if (!settling || (winner && !landed)) return;
    const timer = setTimeout(onComplete, landed ? 620 : 1050);
    return () => clearTimeout(timer);
  }, [settling, winner, landed, onComplete]);

  return <View style={styles.scene}>
    <Text accessibilityRole="header" style={styles.title}>Kitti showdown</Text>
    <View style={styles.table}>
      <View style={styles.seats}>
        {players.map(player => (
          <View key={player.id} style={[styles.seat, settling && winner?.id === player.id && styles.highlight]}>
            <TableSeatAvatar seat={player.id} active={settling && winner?.id === player.id} />
            <Text numberOfLines={1} style={styles.seatName}>{player.name}</Text>
            {settling && winner?.id === player.id && <>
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
        {settling && winner
          ? !landed && <ChipPayout pot={pot} destination={destination} onLanded={land} label={`Pot · ${amount}`} />
          : <KittiPotStack label={settling ? `Carry pot · ${amount}` : `Pot · ${amount}`} />}
      </View>
    </View>
    {!settling ? <Showing key={index} index={index} players={players} winnerId={resolution.roundWinners[index]}
      sequenceRule={sequenceRule} onComplete={advance} />
      : <Text accessibilityLiveRegion="polite" style={styles.outcome}>
        {winner ? winner.name === 'You' ? 'You win the pot!' : `${winner.name} wins the pot!` : 'The chips stay for the next deal.'}
      </Text>}
  </View>;
}

function Showing({ index, players, winnerId, sequenceRule, onComplete }: {
  index: number;
  players: Seat[];
  winnerId?: number;
  sequenceRule: FlashSequenceRule;
  onComplete: () => void;
}) {
  const [progress] = useState(() => new Animated.Value(0));
  const [faceUp, setFaceUp] = useState(false);
  const { cue } = useGameFeedback();
  const winner = players.find(player => player.id === winnerId);

  useEffect(() => {
    let cancelled = false;
    let shown = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const listener = progress.addListener(({ value }) => {
      if (cancelled || shown || value < .5) return;
      shown = true;
      setFaceUp(true);
      cue('card');
    });
    const flip = Animated.timing(progress, {
      toValue: 1,
      duration: 420,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    flip.start(({ finished }) => {
      if (!finished || cancelled) return;
      setFaceUp(true);
      timer = setTimeout(onComplete, 900);
    });
    return () => {
      cancelled = true;
      if (timer !== undefined) clearTimeout(timer);
      progress.removeListener(listener);
      flip.stop();
    };
  }, [progress, cue, onComplete]);

  const rotation = progress.interpolate({ inputRange: [0, .5, 1], outputRange: ['0deg', '90deg', '0deg'] });

  return <View style={styles.showing}>
    <Text accessibilityRole="header" style={styles.groupTitle}>Group {index + 1} of {SHOWING_COUNT}</Text>
    {players.filter(player => player.status === 'ready').map(player => {
      const group = player.groups[index];
      const won = faceUp && winnerId === player.id;
      return <View key={player.id} style={[styles.hand, won && styles.highlight]}>
        <View style={styles.handLabel}>
          <Text numberOfLines={2} style={styles.handName}>{player.name}</Text>
          {faceUp && <Text style={styles.rank}>{flashHandLabels[rankFlashHand(group, sequenceRule).category]}</Text>}
        </View>
        <View style={styles.cards}>{group.map(card => (
          <Animated.View key={card.id} style={{ transform: [{ perspective: 600 }, { rotateY: rotation }] }}>
            <PlayingCard compact faceDown={!faceUp} card={faceUp ? card : undefined} />
          </Animated.View>
        ))}</View>
      </View>;
    })}
    <Text accessibilityLiveRegion="polite" style={styles.outcome}>{faceUp
      ? winner ? `${winner.name === 'You' ? 'You win' : `${winner.name} wins`} group ${index + 1}` : 'Group tied'
      : 'Revealing cards…'}</Text>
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
  showing: { gap: 5 },
  groupTitle: { color: '#FFF8EA', fontWeight: '900', textAlign: 'center', fontSize: 18, paddingVertical: 4 },
  hand: { flexDirection: 'row', alignItems: 'center', gap: 7, padding: 4, paddingHorizontal: 8, backgroundColor: '#284C3F', borderRadius: 10, borderWidth: 1, borderColor: 'transparent' },
  highlight: { backgroundColor: '#41583D', borderColor: '#F2C880' },
  handLabel: { flex: 1, minWidth: 0 },
  handName: { color: '#FFF8EA', fontWeight: '900', fontSize: 14 },
  rank: { color: '#DBE9DD', fontSize: 11, marginTop: 2 },
  cards: { flexDirection: 'row', gap: 4 },
  outcome: { color: '#FFE2A1', fontWeight: '800', textAlign: 'center', fontSize: 14, marginVertical: 3 },
});
