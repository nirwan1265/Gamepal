import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useIsFocused } from 'expo-router';
import { automatic, cuts, prepareDeck, procedure, shuffles, stack, validPlan, type Move, type Packet } from '../games/deckPrep';
import { TableScenery } from './TableScenery';
import { CardTable } from './CardTable';
import type { CardAnchor } from './CardTransfer';
import { DeckStage } from './DeckStage';
import type { Pickup, PickupGroup, PickupSource } from './pickupLayout';
import { DeckPickupMotion } from './DeckPickupMotion';
import { DeckPack } from './DeckPack';
import { moves } from './deckMotion';
import { useGameFeedback } from './GameFeedback';

type Card = { id: string };
type Request<T> = { cards: T[]; packets: Pickup[]; deal: (cards: T[]) => void };

// A screen owns its physical pack. The next round isn't committed until Deal.
export function useDealer<T extends Card>(fresh: () => T[]) {
  const saved = useRef<Packet<T>[] | undefined>(undefined);
  const previous = useRef<T[]>([]);
  const [request, setRequest] = useState<Request<T>>();
  const targets = useRef(new Map<number, CardAnchor>()).current;
  const sources = useRef(new Map<CardAnchor, PickupSource>()).current;
  const [scene, setScene] = useState<PickupGroup[]>();
  const [gathering, setGathering] = useState(false);
  const gathered = useCallback(() => setGathering(false), []);
  const [last, setLast] = useState<Move[]>([]);
  const prepare = useCallback((packets: Packet<T>[] | undefined, deal: Request<T>['deal']) => {
    packets ??= saved.current;
    const cards = packets ? stack(previous.current, packets) : fresh();
    setScene(undefined);
    setGathering(!!packets?.length);
    setRequest({ cards, packets: packets?.map(p => ({ seat: p.seat, label: p.label, ids: p.cards.map(card => card.id) })) ?? [], deal });
  }, [fresh]);
  const screen = request && <Dealer scene={scene} ready={setScene} count={request.cards.length} packets={request.packets} gathered={gathered} last={last}
    back={() => setRequest(undefined)} finish={plan => {
      const cards = prepareDeck(request.cards, plan);
      saved.current = undefined;
      previous.current = cards;
      setLast(plan);
      setRequest(undefined);
      request.deal(cards);
    }} />;
  const stage = request && { gathering, measuring: gathering && !scene, targets, sources };
  // Only setup has no live table yet. Repeat deals keep the existing CardTable.
  const opening = request && <DeckStage.Provider value={stage}>
    <SafeAreaView style={s.opening}>
      <Stack.Screen options={{ headerShown: false }} />
      <TableScenery />
      <CardTable fill marriage current={-1} viewer={0} seats={request.packets.flatMap(p =>
        p.seat === undefined ? [] : [{ id: p.seat, name: p.label, cards: p.ids.length, status: '' }])
        .sort((a, b) => a.id - b.id)}>{null}</CardTable>
      {screen}
    </SafeAreaView>
  </DeckStage.Provider>;
  return { screen, opening, stage, prepare, keep: (packets?: Packet<T>[]) => { saved.current = packets; }, stock: (used: number) => previous.current.slice(used) };
}

function Button({ text, press, disabled, gold, label }: {
  text: string; press: () => void; disabled?: boolean; gold?: boolean; label?: string;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label ?? text}
    accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={press}
    style={({ pressed }) => [s.button, gold && s.gold, (pressed || disabled) && s.dim]}>
    <Text style={[s.text, gold && s.ink]}>{text}</Text>
  </Pressable>;
}

function Dealer({ count, packets, scene, ready, gathered, last, back, finish }: {
  scene?: PickupGroup[]; ready: (groups: PickupGroup[]) => void;
  count: number; packets: Pickup[]; gathered: () => void; last: Move[]; back: () => void; finish: (moves: Move[]) => void;
}) {
  const [reveal] = useState(() => new Animated.Value(packets.length ? 0 : 1));
  const [plan, setPlan] = useState<Move[]>([]);
  const [run, setRun] = useState<Move[]>();
  const [index, setIndex] = useState(0);
  const [collect, setCollect] = useState(!!packets.length);
  function showChoices() {
    setIndex(0);
    setCollect(false);
  }
  // A fresh clock keeps the previous move’s final frame out of the new one.
  const clock = useMemo(() => new Animated.Value(0), [index, run, collect]);
  const [reduce, setReduce] = useState<boolean>();
  const focused = useIsFocused();
  const { cue, autoShuffle, skipDeal, ready: preferencesReady } = useGameFeedback();
  useEffect(() => {
    if (preferencesReady && autoShuffle && !collect && !run) setRun(automatic());
  }, [preferencesReady, autoShuffle, collect, run]);
  const done = useRef(false);
  const { width, height } = useWindowDimensions();
  const active = collect || !!run;
  const step = collect ? index : Math.min(index, (run?.length ?? 1) - 1);
  const current = run?.[step];
  const turning = collect && index === scene?.length;
  const group = scene?.[index];
  const duration = current ? moves[current][0] : turning ? 900
    : Math.max(400, Math.min(780, 4000 / Math.max(1, packets.length))) + Math.min(950, (group?.cards.length ?? 0) * 23);
  const end = useRef(finish);
  end.current = finish;
  function complete(moves: Move[]) {
    if (done.current) return;
    done.current = true;
    end.current(moves);
  }
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => setReduce(false));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (collect || run) return;
    gathered();
    if (reduce || !packets.length) {
      reveal.setValue(1);
      return;
    }
    const fade = Animated.timing(reveal, {
      toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web',
    });
    fade.start();
    return () => fade.stop();
  }, [collect, gathered, packets.length, reduce, reveal, run]);
  useEffect(() => {
    if (!focused || !active || reduce === undefined) return;
    if (skipDeal || reduce || (run && index === run.length)) {
      if (run) complete(run);
      else showChoices();
      return;
    }
    if (collect && !scene) return;
    clock.setValue(0);
    cue('card');
    const motion = Animated.timing(clock, {
      toValue: 1, duration,
      easing: Easing.linear, useNativeDriver: Platform.OS !== 'web',
    });
    let cancelled = false;
    motion.start(({ finished }) => {
      if (cancelled || !finished) return;
      if (turning) showChoices();
      else setIndex(i => i + 1);
    });
    return () => { cancelled = true; motion.stop(); };
  }, [clock, index, run, active, focused, reduce, duration, cue, collect, scene, turning, skipDeal]);

  const steps = run?.length ?? (scene?.length ?? packets.length) + 1;
  const full = plan.length === procedure.max;
  const hint = !plan.some(m => cuts.some(c => c === m)) ? 'Include a cut'
    : !plan.some(m => shuffles.some(c => c === m)) ? 'Include a shuffle' : 'Repeat any move';
  const wide = width > height && width >= 520;
  function choices(title: string, options: readonly Move[]) {
    return <View style={[s.bank, wide && s.wideBank]}>
      <Text style={s.caption}>{title}</Text>
      <View style={s.grid}>
        {options.map(m => <View key={m} style={{ width: wide ? '50%' : '33.33%', padding: 2 }}>
          <Button text={m} disabled={full || (plan.length === procedure.max - 1 && !validPlan([...plan, m]))}
            press={() => setPlan(prev => prev.length < procedure.max ? [...prev, m] : prev)} />
        </View>)}
      </View>
    </View>;
  }

  return <SafeAreaView style={s.overlay} testID="deck-preparation">
    <View style={s.stage}>
      {collect ? <DeckPickupMotion packets={packets} scene={scene} index={index} progress={clock} ready={ready} />
        : (wide || active) && <View style={s.pack} pointerEvents="none">
          <DeckPack move={current ?? 'Ready'} progress={clock} />
        </View>}
      {active ? <>
        <View style={s.controls}>
          <Text style={[s.caption, s.badge]}>{count} CARDS</Text>
          <Button text="Skip motion" press={() => run ? complete(run) : showChoices()} />
        </View>
        <View style={[s.banner, collect && s.pickup]}>
          <View style={s.steps}>
            {Array.from({ length: steps }, (_, i) =>
              <View key={i} style={[s.tick, i <= step && s.lit]} />)}
          </View>
          <Text accessibilityLiveRegion="polite" style={s.title}>
            <Text style={s.caption}>{step + 1} / {steps}   </Text>{current ?? (turning ? 'Turning the deck' : 'Gathering cards')}
          </Text>
          <Text style={s.note}>{current ? moves[current][1] : turning ? count + ' cards' : group?.label ?? 'Table'}</Text>
        </View>
      </> : <Animated.View style={[s.picker, { opacity: reveal }]}>
        <View style={s.row}>
          <Button text="‹ Back" press={back} />
          <View style={s.actions}>
            {!!last.length && <Button text="Use last sequence" press={() => setPlan(last)} />}
            <Button text="Auto" gold press={() => setRun(automatic())} />
          </View>
        </View>
        <ScrollView style={s.scroll} contentContainerStyle={[s.options, wide && s.wideOptions]}>
          {choices('SHUFFLES', shuffles)}
          {wide ? <View style={s.gap} /> : <DeckPack move="Ready" progress={clock} />}
          {choices('CUTS', cuts)}
        </ScrollView>
        <View style={[s.row, s.footer]}>
          <Button text="Undo" disabled={!plan.length} press={() => setPlan(plan.slice(0, -1))} />
          <Text accessibilityLiveRegion="polite" style={[s.note, s.flex]}>
            {plan.length ? plan.join('  ›  ') : 'Choose 4–7 moves including a shuffle and a cut.'}
          </Text>
          <Button text={validPlan(plan) ? 'Deal' : plan.length >= 4 ? hint : plan.length + ' / 4'} gold
            disabled={!validPlan(plan)} press={() => setRun(plan)} />
        </View>
      </Animated.View>}
    </View>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  opening: { flex: 1, backgroundColor: '#151337' },
  overlay: { ...StyleSheet.absoluteFill, zIndex: 30 },
  flex: { flex: 1 },
  stage: { flex: 1, padding: 6, alignItems: 'center' },
  pack: { position: 'absolute', top: '21%', bottom: '21%', width: '88%', alignItems: 'center', justifyContent: 'center' },
  controls: { position: 'absolute', top: 6, left: 10, right: 10, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center' },
  badge: { backgroundColor: '#151337ef', paddingHorizontal: 13, paddingVertical: 9, borderRadius: 14 },
  banner: { position: 'absolute', bottom: 6, alignItems: 'center', width: '92%', maxWidth: 360, padding: 8,
    borderWidth: 1, borderColor: '#CDA361', borderRadius: 16, backgroundColor: '#151337f5' },
  pickup: { left: 6, maxWidth: '33%' },
  steps: { width: '90%', maxWidth: 350, flexDirection: 'row', gap: 4, marginBottom: 6 },
  tick: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#37786c' },
  lit: { backgroundColor: '#FFCF52' },
  row: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  scroll: { flex: 1, width: '100%' },
  options: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  wideOptions: { flexDirection: 'row' },
  bank: { width: '98%', maxWidth: 420, alignItems: 'center' },
  wideBank: { width: '33%', maxWidth: 285 },
  grid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  gap: { width: '15%' },
  actions: { flexDirection: 'row', gap: 6 },
  picker: { flex: 1, width: '100%', alignItems: 'center' },
  footer: { maxWidth: 730, borderRadius: 16, padding: 4, backgroundColor: '#131531ef', borderWidth: 1, borderColor: '#d1ae6a' },
  title: { fontSize: 18, fontWeight: '900', color: 'white', textAlign: 'center' },
  caption: { color: '#FFE3A1', letterSpacing: 1.2, fontWeight: '900', fontSize: 12, textAlign: 'center' },
  note: { color: '#FFF8EB', fontWeight: '600', textAlign: 'center', fontSize: 13 },
  button: { minHeight: 44, minWidth: 62, alignItems: 'center', justifyContent: 'center', borderWidth: 1,
    borderColor: '#bbab87', backgroundColor: '#202040f5', borderRadius: 12, paddingHorizontal: 6, paddingVertical: 4 },
  gold: { backgroundColor: '#FFCF52', borderColor: '#FFE9A6' },
  text: { fontSize: 14, fontWeight: '800', color: 'white', textAlign: 'center' },
  ink: { color: '#211946' },
  dim: { opacity: 0.64 },
});
