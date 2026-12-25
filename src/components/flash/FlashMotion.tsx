import { useMatchHidden } from '@/src/hooks/matchClock';
import { useEffect, useState, type Ref } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import type { CardAnchor } from '@/src/components/CardTransfer';
import { PlayingCard } from '@/src/components/PlayingCard';
import type { ResultRow } from '@/src/games/flash/table';

export type Wager = { name: string; amount: number; showFee: boolean; sideShow?: boolean; release?: { xFraction: number; y: number } };
export const FLASH_CHIP_SIZE = { width: 32, height: 32 };

const CHIP_TRAVEL_MS = 510;
const CHIP_OFFSETS = [0, 4, 8];
const FLIP_MS = 340;
const BETWEEN_CARDS_MS = 116;

export function FlashChip() {
  return <View style={s.chip}><View style={s.chipCenter}/></View>;
}

export function FlashPot({ amount, stake, wager, onPaid, potRef, compact, dropActive }: {
  amount: number;
  stake: number;
  wager?: Wager;
  onPaid: (wager: Wager) => void;
  potRef: Ref<CardAnchor>;
  compact?: boolean;
  dropActive: boolean;
}) {
  const [progress] = useState(() => new Animated.Value(0));

  const background = useMatchHidden();
  useEffect(() => {
    if (!wager) return;
    if (background) { onPaid(wager); return; }
    let cancelled = false;
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: CHIP_TRAVEL_MS,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (!cancelled && finished) onPaid(wager);
    });
    return () => { cancelled = true; animation.stop(); };
  }, [background, wager, progress, onPaid]);

  const stackX = compact ? 50 : 80;
  const stackY = compact ? 21 : 55;
  const startX = wager?.release ? wager.release.xFraction * 100 : 16;
  const startY = wager?.release ? Math.max(0, wager.release.y - FLASH_CHIP_SIZE.height / 2) : stackY;
  return <View ref={potRef} collapsable={false} style={[s.pot, compact && s.compactPot]} testID="flash-pot">
    {dropActive && <View pointerEvents="none" style={s.dropOutline} testID="flash-pot-highlight" />}
    <View accessibilityLiveRegion="polite" style={s.wager}>
      <Text numberOfLines={1} style={s.label}>{wager ? `${wager.name} · ${wager.sideShow ? 'Side show' : wager.showFee ? 'Show fee' : 'Bet'}` : 'Stake'}</Text>
      <Text style={s.chips}>{wager ? `+${wager.amount.toLocaleString()}` : stake.toLocaleString()} chips</Text>
    </View>
    <View style={s.total} accessibilityLiveRegion="polite">
      <Text style={s.label}>Pot</Text>
      <Text style={s.chips}>{amount.toLocaleString()} chips</Text>
    </View>
    <View pointerEvents="none" style={[s.stack, { top: stackY, left: `${stackX}%` }]}>{CHIP_OFFSETS.map(offset => (
      <View key={offset} style={{ position: 'absolute', top: -offset, left: 0 }}><FlashChip /></View>
    ))}</View>
    {wager && <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityLabel="Chips moving into the pot">
      {CHIP_OFFSETS.map((offset, index) => {
        const start = index * .1;
        const end = start + .8;
        const path = [start, (start + end) / 2, end];
        return <Animated.View key={offset} style={[s.flight, {
          left: progress.interpolate({ inputRange: path, outputRange: [`${startX}%`, `${(startX + stackX) / 2 + 1}%`, `${stackX}%`], extrapolate: 'clamp' }),
          top: progress.interpolate({ inputRange: path, outputRange: [startY - offset, (startY + stackY) / 2 - 15 - offset, stackY - offset], extrapolate: 'clamp' }),
          transform: [{
            rotate: progress.interpolate({ inputRange: path, outputRange: ['0deg', '25deg', '0deg'], extrapolate: 'clamp' }),
          }],
        }]}><FlashChip /></Animated.View>;
      })}
    </View>}
  </View>;
}

export function FlashShowdown({ hands, onComplete }: {
  hands: ResultRow[];
  onComplete: () => void;
}) {
  const [progress] = useState(() => new Animated.Value(0));
  const [revealed, setRevealed] = useState(0);
  const cardCount = hands.reduce((count, row) => count + row.hand.length, 0);

  const background = useMatchHidden();
  useEffect(() => {
    let cancelled = false;
    let finishTimer: ReturnType<typeof setTimeout> | undefined;
    if (background) { onComplete(); return; }
    const duration = (cardCount - 1) * BETWEEN_CARDS_MS + FLIP_MS;
    const subscription = progress.addListener(({ value }) => {
      setRevealed(Math.min(cardCount, Math.max(0, 1 + Math.floor((value - FLIP_MS / 2) / BETWEEN_CARDS_MS))));
    });
    const animation = Animated.timing(progress, {
      toValue: duration,
      duration,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (!finished || cancelled) return;
      setRevealed(cardCount);
      finishTimer = setTimeout(onComplete, 400);
    });
    return () => {
      cancelled = true;
      if (finishTimer !== undefined) clearTimeout(finishTimer);
      progress.removeListener(subscription);
      animation.stop();
    };
  }, [background, progress, cardCount, onComplete]);

  return <View style={s.showdown}>
    <Text style={s.heading}>Showdown</Text>
    {hands.map((row, seat) => <View key={row.id} style={s.hand}>
      <Text style={s.name}>{row.name}</Text>
      <View style={s.cards}>
        {row.hand.map((card, index) => {
          const order = seat * row.hand.length + index;
          const start = order * BETWEEN_CARDS_MS;
          const up = revealed > order;
          return <Animated.View key={card.id} style={{ transform: [
            { perspective: 600 },
            { rotateY: progress.interpolate({
              inputRange: [start, start + FLIP_MS / 2, start + FLIP_MS],
              outputRange: ['0deg', '90deg', '0deg'],
              extrapolate: 'clamp',
            }) },
          ] }}><PlayingCard faceDown={!up} card={up ? card : undefined}/></Animated.View>;
        })}
      </View>
    </View>)}
  </View>;
}

const s = StyleSheet.create({
  pot: { width: '100%', maxWidth: 350, minHeight: 91, borderRadius: 14, backgroundColor: '#1C5546' },
  compactPot: { maxWidth: 278, minHeight: 53 },
  dropOutline: { ...StyleSheet.absoluteFill, borderRadius: 14, borderWidth: 2, borderColor: '#FFD886' },
  wager: { position: 'absolute', top: 9, left: 12, maxWidth: '58%', gap: 2 },
  total: { position: 'absolute', top: 9, right: 12, alignItems: 'flex-end', gap: 2 },
  label: { fontSize: 14, fontWeight: '800', color: '#E3F2EB' },
  chips: { fontSize: 18, fontWeight: '900', color: '#FFF4D4' },
  stack: { position: 'absolute', marginLeft: -FLASH_CHIP_SIZE.width / 2 },
  flight: { position: 'absolute', marginLeft: -FLASH_CHIP_SIZE.width / 2 },
  chip: { ...FLASH_CHIP_SIZE, borderRadius: FLASH_CHIP_SIZE.width / 2, borderWidth: 3, borderColor: '#F8D683', backgroundColor: '#AC352E', alignItems: 'center', justifyContent: 'center' },
  chipCenter: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: '#F8D683', backgroundColor: '#D25845' },
  showdown: { width: '100%', maxWidth: 430, gap: 16, alignItems: 'center' },
  heading: { fontSize: 30, fontWeight: '900', color: '#FFF8EA' },
  hand: { width: '100%', borderRadius: 16, padding: 12, gap: 8, alignItems: 'center', backgroundColor: '#246B57' },
  name: { color: '#FFF8EA', fontSize: 15, fontWeight: '800' },
  cards: { flexDirection: 'row', gap: 8 },
});
