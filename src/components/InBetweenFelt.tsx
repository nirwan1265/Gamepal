import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';

import { CardTransfer, measureAnchor, type CardAnchor } from './CardTransfer';
import { useGameFeedback } from './GameFeedback';
import { PlayingCard } from './PlayingCard';
import { TableSeatAvatar } from './TableSeatAvatar';
import type { CardMotion } from '@/src/games/cardMotion';
import type { FlashCard } from '@/src/games/flash/engine';
import type { WagerResult } from '@/src/games/inbetween/engine';

const POST_DEALS: CardMotion[] = ['left', 'right'].map(side => ({
  label: `Dealing ${side} post…`,
  flights: [{ from: 'deck', to: side }],
}));
const CHIP_SIZE = 28;
const CHIP_OFFSETS = [0, 4, 8, 12];
const CHIP_IMAGE = require('../../assets/icons/maal-chip.png');
const CHIP_MS = 620;

export function InBetweenFelt({ posts, player, seatId, balance, pot, wager, result, onDealt, onSettled }: {
  posts: FlashCard[];
  player: string;
  seatId: number;
  balance: number;
  pot: number;
  wager?: WagerResult;
  result?: { card?: FlashCard };
  onDealt: () => void;
  onSettled: () => void;
}) {
  const [landed, setLanded] = useState(0);
  const [faceUp, setFaceUp] = useState(false);
  const [paying, setPaying] = useState(false);
  const [flip] = useState(() => new Animated.Value(0));
  const anchors = useRef(new Map<string, CardAnchor>());
  const potAnchor = useRef<CardAnchor>(null);
  const seatAnchor = useRef<CardAnchor>(null);
  const { cue } = useGameFeedback();
  const deal = POST_DEALS[landed];

  function anchor(key: string) {
    return (node: CardAnchor | null) => {
      if (node) anchors.current.set(key, node);
      else anchors.current.delete(key);
    };
  }

  const landPost = useCallback((transfer: CardMotion) => {
    if (transfer !== deal) return;
    cue('card');
    setLanded(landed + 1);
    if (landed + 1 === POST_DEALS.length) onDealt();
  }, [cue, deal, landed, onDealt]);

  useEffect(() => {
    if (!wager) return;
    let revealed = false;
    let hold: ReturnType<typeof setTimeout> | undefined;
    const listener = flip.addListener(({ value }) => {
      if (revealed || value < 0.5) return;
      revealed = true;
      setFaceUp(true);
      cue('card');
    });
    const turn = Animated.timing(flip, { toValue: 1, duration: 570, easing: Easing.linear, useNativeDriver: false });
    turn.start(({ finished }) => {
      if (!finished) return;
      setFaceUp(true);
      hold = setTimeout(() => setPaying(true), 380);
    });
    return () => {
      flip.removeListener(listener);
      turn.stop();
      if (hold !== undefined) clearTimeout(hold);
    };
  }, [cue, flip, wager]);

  const card = result?.card ?? (faceUp ? wager?.card : undefined);
  const rotation = wager && flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '90deg', '0deg'] });
  const moving = paying && wager;
  const winning = wager && wager.change > 0;
  const status = moving ? winning ? `Chips to ${player}` : 'Chips to pot' : wager ? 'Revealing the third card…'
    : result ? result.card ? 'Third card revealed' : 'Passed' : deal ? ' ' : 'Posts dealt';

  return <View ref={anchor('table')} collapsable={false} style={s.felt}>
    <Text accessibilityLiveRegion="polite" style={s.status}>{status}</Text>
    <View style={s.posts}>
      <View style={s.column}>
        <View ref={anchor('left')} collapsable={false} style={s.slot}>
          {landed > 0 && <PlayingCard card={posts[0]} compact />}
        </View>
        <Text style={s.caption}>Left post</Text>
      </View>
      <View style={s.column}>
        <View style={s.slot}>
          {!deal && (!result || card) && <Animated.View style={rotation ? { transform: [{ perspective: 600 }, { rotateY: rotation }] } : undefined}>
            <PlayingCard card={card} faceDown={!card} compact highlighted={!!card} />
          </Animated.View>}
        </View>
        <Text style={s.caption}>Third card</Text>
      </View>
      <View style={s.column}>
        <View ref={anchor('right')} collapsable={false} style={s.slot}>
          {landed > 1 && <PlayingCard card={posts[1]} compact />}
        </View>
        <Text style={s.caption}>Right post</Text>
      </View>
    </View>
    <View style={s.stacks}>
      <View style={[s.column, s.stackColumn]}>
        <View ref={anchor('deck')} collapsable={false} style={s.deck}>
          <View style={s.deckInset} />
        </View>
        <Text style={s.caption}>Deck</Text>
      </View>
      <View style={[s.column, s.stackColumn]}>
        <View ref={potAnchor} collapsable={false} style={s.stack}>
          <Image source={CHIP_IMAGE} style={s.chip} accessible={false} />
        </View>
        <Text style={s.caption}>Pot · {pot} chips</Text>
      </View>
      <View style={[s.column, s.stackColumn]}>
        <View ref={seatAnchor} collapsable={false} style={s.stack}>
          <TableSeatAvatar seat={seatId} active />
        </View>
        <Text numberOfLines={1} style={s.caption}>{player} · {balance.toFixed(2)}</Text>
      </View>
    </View>
    <Text accessibilityLiveRegion="polite" style={s.change}>{moving ? `${winning ? '+' : '−'}${Math.abs(moving.change)} chips` : ' '}</Text>
    {deal && <CardTransfer key={landed} transfer={deal} anchors={anchors.current} onComplete={landPost} />}
    {moving && <WagerChips root={anchors.current} from={winning ? potAnchor : seatAnchor}
      to={winning ? seatAnchor : potAnchor} onComplete={onSettled} />}
  </View>;
}

type ChipAnchor = { current: CardAnchor | null };

function WagerChips({ root, from, to, onComplete }: {
  root: Map<string, CardAnchor>;
  from: ChipAnchor;
  to: ChipAnchor;
  onComplete: () => void;
}) {
  const { cue } = useGameFeedback();
  const [progress] = useState(() => new Animated.Value(0));
  const [path, setPath] = useState<{ x: number; y: number; dx: number; dy: number }>();

  useEffect(() => {
    let cancelled = false;
    let animation: Animated.CompositeAnimation | undefined;

    async function send() {
      const [board, origin, target] = await Promise.all([
        measureAnchor(root.get('table')), measureAnchor(from.current ?? undefined), measureAnchor(to.current ?? undefined),
      ]);
      if (cancelled) return;
      if (!board || !origin || !target) {
        onComplete();
        return;
      }
      const start = { x: origin.x + origin.w / 2, y: origin.y + origin.h / 2 };
      setPath({
        x: start.x - board.x - CHIP_SIZE / 2,
        y: start.y - board.y - CHIP_SIZE / 2,
        dx: target.x + target.w / 2 - start.x,
        dy: target.y + target.h / 2 - start.y,
      });
      cue('chip');
      animation = Animated.timing(progress, { toValue: 1, duration: CHIP_MS, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' });
      animation.start(({ finished }) => { if (!cancelled && finished) onComplete(); });
    }
    void send();
    return () => { cancelled = true; animation?.stop(); };
  }, [cue, from, onComplete, progress, root, to]);

  if (!path) return null;
  return <View pointerEvents="none" style={s.chipLayer}>
    {CHIP_OFFSETS.map((offset, index) => {
      const launch = index * 0.075;
      const arrive = launch + 0.775;
      const range = [launch, (launch + arrive) / 2, arrive];
      return <Animated.Image key={offset} source={CHIP_IMAGE} accessible={false} style={[s.chip, {
        position: 'absolute', left: path.x, top: path.y,
        transform: [
          { translateX: progress.interpolate({ inputRange: range, outputRange: [0, path.dx / 2, path.dx], extrapolate: 'clamp' }) },
          { translateY: progress.interpolate({ inputRange: range, outputRange: [0, path.dy / 2 - 18 - offset, path.dy], extrapolate: 'clamp' }) },
          { rotate: progress.interpolate({ inputRange: range, outputRange: ['0deg', '70deg', '140deg'], extrapolate: 'clamp' }) },
        ],
      }]} />;
    })}
  </View>;
}

const s = StyleSheet.create({
  felt: { width: '100%', maxWidth: 430, alignSelf: 'center', paddingHorizontal: 7, paddingBottom: 4, alignItems: 'center' },
  status: { minHeight: 36, paddingTop: 8, color: '#FFF8EA', fontSize: 13, fontWeight: '800', textAlign: 'center' },
  posts: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  column: { alignItems: 'center', minWidth: 0, gap: 3 },
  slot: { width: 50, height: 70, borderRadius: 9, borderWidth: 1, borderColor: '#51927C', borderStyle: 'dashed' },
  caption: { color: '#FFF8EA', fontSize: 11, fontWeight: '700', textAlign: 'center', maxWidth: '100%' },
  stacks: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-end', width: '100%', marginTop: 10 },
  stackColumn: { flex: 1 },
  stack: { width: 36, height: 37, alignItems: 'center', justifyContent: 'center' },
  deck: { width: 31, height: 37, borderRadius: 6, borderColor: '#FFD983', borderWidth: 1, padding: 4, backgroundColor: '#A93831' },
  deckInset: { flex: 1, borderRadius: 3, borderWidth: 1, borderColor: '#FFD983' },
  chipLayer: { ...StyleSheet.absoluteFill, zIndex: 30 },
  chip: { width: CHIP_SIZE, height: CHIP_SIZE },
  change: { color: '#FFD983', fontSize: 13, fontWeight: '900', minHeight: 18, marginTop: 4 },
});
