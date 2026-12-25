import { useMatchHidden } from '@/src/hooks/matchClock';
import { SkipDeal } from './CardDealMotion';
import { usePickupRefs } from './DeckStage';
import { CardBackArt } from '@/src/components/CardBackArt';
import { useCardSizes } from '@/src/components/TableScenery';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { CardDragGesture, type CardDragPoint } from './CardDragGesture';
import { CardTransfer, measureAnchor, type CardAnchor } from './CardTransfer';
import { useGameFeedback } from './GameFeedback';
import { PlayingCard } from './PlayingCard';
import { CardTable, type TableSeat } from './CardTable';
import { PlayColumns, useWidePlay } from './PlayColumns';
import { TableHand } from './TableHand';
import { useTableDrag } from './useTableDrag';
import type { CardMotion } from '@/src/games/cardMotion';
import type { FlashCard } from '@/src/games/flash/engine';
import type { WagerResult } from '@/src/games/inbetween/engine';

const POST_SIDES = ['left', 'right'] as const;
const POST_DEALS: CardMotion[] = POST_SIDES.map(side => ({
  label: `Dealing ${side} post…`,
  flights: [{ from: 'dealer', to: side }],
}));
const CHIP_SIZE = 28;
const CHIP_FRAME = { width: CHIP_SIZE, height: CHIP_SIZE };
const CHIP_OFFSETS = [0, 4, 8, 12];
const CHIP_IMAGE = require('../../assets/icons/maal-chip.png');
const CHIP_MS = 620;

export function InBetweenFelt({ navigationTools, posts, seats, viewer, seatId, balance, pot, wager, result, settled, betChip, onDealt, onSettled, children,
  feltActions, wagerPanel, railStatus }: {
  navigationTools: ReactNode;
  posts: FlashCard[];
  seats: TableSeat[];
  viewer: number;
  seatId: number;
  balance: number;
  pot: number;
  wager?: WagerResult;
  result?: { card?: FlashCard };
  settled: boolean;
  betChip?: { amount?: number; onBet: (amount: number) => void };
  onDealt: () => void;
  onSettled: () => void;
  children: ReactNode;
  feltActions?: ReactNode;
  wagerPanel?: ReactNode;
  railStatus?: string;
}) {
  const sizes = useCardSizes();
  const { wide, short } = useWidePlay();
  const [landed, setLanded] = useState(0);
  const [reversedPosts, setReversedPosts] = useState(false);
  const [faceUp, setFaceUp] = useState(false);
  const [paying, setPaying] = useState(false);
  const [flip] = useState(() => new Animated.Value(0));
  const anchors = useRef(new Map<string, CardAnchor>());
  const potAnchor = useRef<CardAnchor>(null);
  const potDrop = useRef<CardAnchor>(null);
  const seatAnchor = useRef<CardAnchor>(null);
  const amount = betChip?.amount;
  const { source: draggingAmount, position, move, drop, cancel } =
    useTableDrag<number>(posts, () => anchors.current.get('table'), potDrop, CHIP_FRAME);
  const { cue, skipDeal } = useGameFeedback();
  const deal = settled ? undefined : POST_DEALS[landed];

  useEffect(() => cancel(), [amount, cancel]);
  useFocusEffect(useCallback(() => cancel, [cancel]));

  function anchor(key: string) {
    return (node: CardAnchor | null) => {
      if (node) anchors.current.set(key, node);
      else anchors.current.delete(key);
    };
  }

  const finishedDeal = useRef(false);
  const finishDeal = useCallback(() => {
    if (finishedDeal.current) return;
    finishedDeal.current = true;
    setLanded(POST_DEALS.length);
    onDealt();
  }, [onDealt]);

  useEffect(() => { if (skipDeal && deal) finishDeal(); }, [skipDeal, deal, finishDeal]);

  const landPost = useCallback((transfer: CardMotion) => {
    if (finishedDeal.current || transfer !== deal) return;
    cue('card');
    setLanded(landed + 1);
    if (landed + 1 === POST_DEALS.length) finishDeal();
  }, [cue, deal, landed, finishDeal]);

  const background = useMatchHidden();
  useEffect(() => {
    if (!wager) return;
    if (background) { setFaceUp(true); setPaying(true); return; }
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
  }, [background, cue, flip, wager]);

  const ownTurn = viewer === seatId;
  const player = seats[seatId].name;
  const card = result?.card ?? (faceUp ? wager?.card : undefined);
  const compactStacks = short && seats.length > 5 && ownTurn && !!(feltActions || wagerPanel);
  const rotation = wager && flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '90deg', '0deg'] });
  const moving = paying && wager;
  const winning = wager && wager.change > 0;
  const status = settled ? 'Table settled' : moving ? winning ? `Chips to ${player}` : 'Chips to pot' : wager ? 'Revealing the third card…'
    : result ? result.card ? 'Third card revealed' : 'Passed' : deal ? ' ' : 'Posts dealt';

  function placeBet() {
    if (amount !== undefined) betChip?.onBet(amount);
  }

  async function releaseChip(point?: CardDragPoint) {
    if (amount !== undefined && await drop(amount, point)) placeBet();
  }

  const pickup = usePickupRefs();
  const postOrder = reversedPosts ? [1, 0] : [0, 1];
  const postCards = postOrder.map((index, position) => (
    <View key={POST_SIDES[index]} style={s.column}>
      <View ref={anchor(POST_SIDES[index])} collapsable={false} style={[s.slot, sizes.dense]}>
        {landed > index && <PlayingCard pickupSeat={seatId} card={posts[index]} dense />}
      </View>
      <Text numberOfLines={1} style={[s.caption, ownTurn && s.postCaption]} accessibilityLabel={position === 0 ? 'Left post' : 'Right post'}>
        {position === 0 ? 'Left' : 'Right'}
      </Text>
    </View>
  ));

  const deckStack = <View style={[s.column, compactStacks && s.inlineStack]}>
    <View ref={pickup?.({ covers: Infinity })} collapsable={false} style={s.deck}><CardBackArt><View style={s.deckInset} /></CardBackArt></View>
    <Text style={s.caption}>Deck</Text>
  </View>;
  const potStack = <View ref={potDrop} collapsable={false}
    style={[s.column, s.potDrop, compactStacks && s.inlineStack]} testID="in-between-pot">
    {draggingAmount !== undefined && amount !== undefined && <View pointerEvents="none" style={s.dropOutline} testID="in-between-pot-highlight" />}
    <View ref={potAnchor} collapsable={false} style={s.stack}>
      <Image source={CHIP_IMAGE} style={s.chip} accessible={false} />
    </View>
    <Text style={s.caption}>Pot · {pot} chips</Text>
  </View>;
  const wallet = <View ref={ownTurn ? seatAnchor : undefined} collapsable={false} style={[s.balance, wide && s.railBalance]}>
    <Image source={CHIP_IMAGE} style={s.balanceChip} accessible={false} />
    <Text style={s.caption}>{balance.toFixed(2)}</Text>
  </View>;
  const wagerButton = betChip && <CardDragGesture enabled={amount !== undefined} onTap={placeBet}
    onDrag={point => { if (amount !== undefined) move(amount, point); }} onEnd={point => void releaseChip(point)}>
    <Pressable accessibilityRole="button" accessibilityLabel={amount === undefined ? 'Set a valid wager' : `Bet ${amount} chips`}
      disabled={amount === undefined} onPress={placeBet} testID="in-between-bet-chip"
      style={[s.betChip, wide && s.railBetChip, amount === undefined && s.invalidBetChip]}>
      <Image source={CHIP_IMAGE} style={[s.balanceChip, draggingAmount !== undefined && s.liftedChip]} accessible={false} />
      <Text style={s.betChipText}>{amount === undefined ? 'Set wager' : wide ? String(amount) : `${amount} chips`}</Text>
      {!wide && amount !== undefined && <Text style={s.betChipHint}>Drag to pot</Text>}
    </Pressable>
  </CardDragGesture>;

  return <View ref={anchor('table')} collapsable={false} style={s.live}>
    <PlayColumns navigationTools={navigationTools} contentStyle={s.controls} locked={!!wager} railWidth={116}
      controlsKey={`${seatId}:${Boolean(wager)}:${Boolean(result)}`} railStatus={railStatus}
      railStart={wagerPanel ? wagerButton : wallet} wagerPanel={wagerPanel} hand={
      <TableHand seat={viewer} name={seats[viewer].name} active={ownTurn && !settled}
        reorder={ownTurn && !settled && !deal && !wager && !result ? {
          ids: postOrder.map(index => POST_SIDES[index]),
          onOrder: ids => setReversedPosts(ids[0] === 'right'),
        } : undefined}
        empty={`Watching ${player}`}
        trailing={wide ? (wagerPanel && wallet) : <View style={s.handTrailing}>{wallet}{wagerButton}</View>}>
        {ownTurn && postCards}
      </TableHand>
    } board={
      <CardTable fill dealingPosts={!!deal} dealerHandRef={anchor('dealer')} seats={seats} viewer={viewer} current={seatId}
        currentCardsRef={ownTurn ? undefined : node => { seatAnchor.current = node; }}>
        <View style={s.felt}>
          {!feltActions && !wagerPanel && <Text accessibilityLiveRegion="polite" style={s.status}>{status}</Text>}
          <View style={[s.posts, !!feltActions && s.postsWithActions]}>
            {ownTurn ? deckStack : postCards[0]}
            {(!compactStacks || card) && <View style={s.column}>
              <View style={[s.slot, short ? sizes.short : sizes.dense]}>
                {!deal && ((!settled && !result) || card) && <Animated.View style={rotation ? { transform: [{ perspective: 600 }, { rotateY: rotation }] } : undefined}>
                  <PlayingCard card={card} faceDown={!card} dense short={short} highlighted={!!card} />
                </Animated.View>}
              </View>
              {!compactStacks && <Text style={s.caption}>Third card</Text>}
            </View>}
            {ownTurn ? potStack : postCards[1]}
          </View>
          {!ownTurn && <View style={s.stacks}>{deckStack}{potStack}</View>}
          {moving && <Text accessibilityLiveRegion="polite" style={s.change}>{winning ? '+' : '−'}{Math.abs(moving.change)} chips</Text>}
          {feltActions}
          {!wide && wagerPanel}
        </View>
      </CardTable>
    }>{children}</PlayColumns>
    {draggingAmount !== undefined && amount !== undefined && <Animated.Image source={CHIP_IMAGE} pointerEvents="none" accessible={false}
      testID="in-between-chip-preview" style={[s.chip, s.chipPreview, { transform: position.getTranslateTransform() }]} />}
    {deal && <CardTransfer key={landed} transfer={deal} anchors={anchors.current} onComplete={landPost} />}
    {deal && <SkipDeal onPress={finishDeal} />}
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

  const background = useMatchHidden();
  useEffect(() => {
    if (background) { onComplete(); return; }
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
  }, [background, cue, from, onComplete, progress, root, to]);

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
  live: { flex: 1, minHeight: 0 },
  controls: { padding: 8, paddingBottom: 24, gap: 8 },
  handTrailing: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  balance: { alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 5 },
  railBalance: { minHeight: 44, backgroundColor: '#243D32', borderRadius: 9 },
  balanceChip: { width: 21, height: 21 },
  betChip: { minHeight: 52, minWidth: 74, paddingHorizontal: 5, paddingVertical: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1C5546', borderRadius: 9 },
  railBetChip: { minHeight: 44, minWidth: 52, flexDirection: 'row', gap: 2, borderWidth: 1, borderColor: '#B29164' },
  betChipText: { color: '#FFF4D4', fontSize: 14, fontWeight: '900' },
  betChipHint: { color: '#E3F2EB', fontSize: 10, fontWeight: '700' },
  invalidBetChip: { opacity: 0.55 },
  liftedChip: { opacity: 0 },
  chipPreview: { position: 'absolute', top: 0, left: 0, zIndex: 31 },
  felt: { width: '100%', maxWidth: 430, alignSelf: 'center', paddingHorizontal: 7, paddingBottom: 4, alignItems: 'center' },
  status: { minHeight: 20, color: '#FFF8EA', fontSize: 13, fontWeight: '800', textAlign: 'center' },
  posts: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 6 },
  postsWithActions: { marginBottom: 4 },
  column: { alignItems: 'center', minWidth: 0, gap: 3 },
  inlineStack: { flexDirection: 'row', minHeight: 44 },
  potDrop: { minWidth: 44, paddingHorizontal: 4, paddingBottom: 3 },
  dropOutline: { ...StyleSheet.absoluteFill, borderRadius: 10, borderWidth: 2, borderColor: '#FFD886' },
  slot: { alignItems: 'center', justifyContent: 'center', borderRadius: 9, borderWidth: 1, borderColor: '#51927C', borderStyle: 'dashed' },
  caption: { color: '#FFF8EA', fontSize: 14, fontWeight: '700', textAlign: 'center', maxWidth: '100%' },
  postCaption: { fontSize: 13 },
  stacks: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-end', width: '100%', marginTop: 4 },
  stack: { width: 36, height: 37, alignItems: 'center', justifyContent: 'center' },
  deck: { width: 31, height: 37, borderRadius: 6, borderColor: '#FFD983', borderWidth: 1, overflow: 'hidden', backgroundColor: '#A93831' },
  deckInset: { margin: 4, flex: 1, borderRadius: 3, borderWidth: 1, borderColor: '#FFD983' },
  chipLayer: { ...StyleSheet.absoluteFill, zIndex: 30 },
  chip: { width: CHIP_SIZE, height: CHIP_SIZE },
  change: { color: '#FFD983', fontSize: 13, fontWeight: '900', minHeight: 15, marginTop: 2 },
});
