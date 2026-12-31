// Nepville, the farm. This screen joins the 3D farm (FarmStage) to its menus (nepville/ui).
// The rules are in nepville/farm.ts; this file only asks for moves and says what happened.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccount } from '@/src/account/AccountProvider';
import { accountApi } from '@/src/account/client';
import { FishingPier } from '@/src/lounge/FishingPier';
import { buildings, type BuildingId } from '@/src/nepville/buildings';
import { crops, type CropId } from '@/src/nepville/crops';
import { countOf, level, limit, nameOf, priceOf, roomFor, wants, waterRoom, type Farm, type FarmAction, type Thing } from '@/src/nepville/farm';
import { FarmStage } from '@/src/nepville/FarmStage';
import { goods } from '@/src/nepville/goods';
import { fits, land, nearestFree, tileAt, touching, type Spot } from '@/src/nepville/grid';
import { homes, type HomeId } from '@/src/nepville/homes';
import { neighbourFarm } from '@/src/nepville/neighbour';
import type { Point } from '@/src/nepville/plot';
import { AnimalHome } from '@/src/nepville/ui/AnimalHome';
import { Chips, Dock, LevelBadge } from '@/src/nepville/ui/Hud';
import { LevelUp } from '@/src/nepville/ui/LevelUp';
import { Orders } from '@/src/nepville/ui/Orders';
import { Btn, Coins, Window, s } from '@/src/nepville/ui/parts';
import { Shop, type ShopPick, type ShopTab } from '@/src/nepville/ui/Shop';
import { Station } from '@/src/nepville/ui/Station';
import { Storage } from '@/src/nepville/ui/Storage';
import { StylePicker } from '@/src/nepville/ui/StylePicker';
import { PlaceBar, ThingBar, ThingTools } from '@/src/nepville/ui/ThingBar';
import { useFarm } from '@/src/nepville/useFarm';
import { useWorld } from '@/src/world/useWorld';

type Panel =
  | { is: 'shop'; tab?: ShopTab }
  | { is: 'thing'; id: number }
  | { is: 'style'; building: BuildingId; id?: number }
  | { is: 'storage'; store: 'silo' | 'barn' }
  | { is: 'orders'; id?: number }
  | { is: 'land'; plot: number }
  | { is: 'level'; level: number }
  | { is: 'bus' };
/** Something in hand: new from the shop, or an old thing being moved. */
type Hand = { kind: string; what?: string; at: Spot; moving?: number };
/** These are put down one after another. */
const inRows = ['field', 'path', 'tree', 'flowers'];

export default function Nepville() {
  const router = useRouter();
  const { guest: guestName, friend } = useLocalSearchParams<{ guest?: string; friend?: string }>();
  const mine = useFarm();
  const { coins, move, now, ready, failed } = mine;
  const visit = useVisit(friend, guestName);
  const visiting = !!visit;
  const farm = visit?.farm ?? mine.farm;

  const [panel, show] = useState<Panel>();
  const [hand, setHand] = useState<Hand>();
  const [selected, select] = useState<number>();
  const [seed, setSeed] = useState<CropId>();
  const [sparkle, setSparkle] = useState<{ ids: number[]; no: number }>({ ids: [], no: 0 });
  const [fishing, setFishing] = useState(false);
  const centre = useRef<Point>({ x: 0, z: 0 });
  const { notice, fade, say } = useNotice();
  const { width, height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const room = width - inset.left - inset.right - 16,
    low = height < 480,
    narrow = width < 500;
  const world = useWorld({ place: 'Nepville', noCalls: visiting || !!hand || !!panel });
  const close = () => show(undefined);
  const lv = level(farm.xp);
  useLevelUp(ready && !visiting ? lv : undefined, (to) => show({ is: 'level', level: to }));

  // -------------------------------------------------------------------------
  // Moves. Each says what came of it, or why it could not be done.
  async function act(action: FarmAction, message: string, ids: number[] = []) {
    if (visiting) return false;
    if (!(await move(action))) {
      say('That did not work. Try again');
      return false;
    }
    if (message) say(message);
    if (ids.length) setSparkle((was) => ({ ids, no: was.no + 1 }));
    return true;
  }
  const things = (ids: number[]) => farm.things.filter((t) => ids.includes(t.id));
  function collect(ids: number[]) {
    const list = things(ids).filter((t) => wants(t, Date.now()) === 'collect' || t.kind === 'well');
    const fits = (t: Thing) => (t.kind === 'well' ? farm.water < waterRoom(farm) : roomFor(farm, t.plant || t.kind === 'tree' ? 'silo' : 'barn') > 0);
    if (!list.some(fits)) return say(list[0]?.kind === 'well' ? 'The water tank is full' : 'The ' + (list[0]?.plant || list[0]?.kind === 'tree' ? 'silo' : 'barn') + ' is full. Sell some or make more room');
    const one = list.length === 1 ? list[0] : undefined;
    const name = one && (one.kind === 'well' ? 'Water' : goods[one.plant?.what ?? one.what ?? (one.animals ? homes[one.kind as HomeId].gives : one.jobs![0].what)].name);
    void act({ type: 'collect', ids: list.map((t) => t.id) }, name ? name + ' collected' : 'Collected', list.map((t) => t.id));
  }
  function water(ids: number[]) {
    if (farm.water < 1) return say('No water left. Collect some from the well');
    void act({ type: 'water', ids }, ids.length > farm.water ? 'Watered ' + farm.water + '. The water ran out' : 'Watered', ids.slice(0, farm.water));
  }
  function feed(ids: number[]) {
    void act({ type: 'feed', ids }, 'Fed. Thank you!', ids);
  }
  function sow(what: CropId, ids: number[]) {
    if (coins < crops[what].cost) return say('You need ' + crops[what].cost + ' coins for ' + crops[what].name.toLowerCase());
    void act({ type: 'sow', ids, what }, crops[what].name + ' sown. Now water it', ids);
  }
  function tapThing(t: Thing) {
    if (visiting) return say(t.plant ? crops[t.plant.what].name : nameOf(t));
    select(t.id);
    const need = wants(t, Date.now());
    if (need === 'collect') return collect([t.id]);
    if (need === 'water') return water([t.id]);
    if (need === 'sow') return seed ? sow(seed, [t.id]) : show({ is: 'shop', tab: 'crops' });
    if (need === 'feed' && farm.stock[homes[t.kind as HomeId].eats]) return feed([t.id]);
    if (t.kind === 'board') return show({ is: 'orders', id: t.id });
    if (t.kind === 'silo' || t.kind === 'barn') return show({ is: 'storage', store: t.kind });
    if (t.kind in buildings && 'styles' in buildings[t.kind as BuildingId]) return show({ is: 'style', building: t.kind as BuildingId, id: t.id });
    if (t.animals || t.jobs) show({ is: 'thing', id: t.id });
  }

  // -------------------------------------------------------------------------
  // The shop, and putting things down.
  /** A free place near the middle of the view, or beside the last bed or tree if that is close by. */
  function nearView(kind: string) {
    const here = tileAt(centre.current.x, centre.current.z);
    const last = inRows.includes(kind) ? farm.things.filter((t) => t.kind === kind).at(-1) : undefined;
    return nearestFree(farm.things, farm.land, kind, last && Math.hypot(last.x - here.x, last.z - here.z) < 12 ? { x: last.x, z: last.z } : here);
  }
  function pick(p: ShopPick) {
    if (p.kind === 'fence') return void act({ type: 'fence', style: p.style }, 'New fence');
    if (p.kind === 'seed') {
      setSeed(p.what);
      close();
      const t = farm.things.find((q) => q.id === selected);
      if (t?.kind === 'field' && !t.plant) return sow(p.what, [t.id]);
      return say(farm.things.some((q) => q.kind === 'field' && !q.plant) ? 'Tap the empty soil to sow ' + crops[p.what].name.toLowerCase() : 'No empty soil. Put down a soil bed first');
    }
    const at = nearView(p.thing);
    if (!at) return say('No room for it. Move something or buy land');
    close();
    select(undefined);
    setHand({ kind: p.thing, what: p.what, at });
  }
  const pickUp = (t: Thing) => {
    close();
    select(undefined);
    setHand({ kind: t.kind, what: t.what, at: { x: t.x, z: t.z, turn: t.turn ?? 0 }, moving: t.id });
  };
  const handFits = !!hand && fits(farm.things, farm.land, hand.kind, hand.at, hand.moving);
  async function putDown() {
    if (!hand) return;
    const { kind, what, at, moving } = hand;
    if (moving !== undefined) {
      if (await act({ type: 'move', id: moving, at }, '')) setHand(undefined);
      return;
    }
    if (!(await act({ type: 'place', kind, what, at }, nameOf(hand) + ' placed'))) return;
    // Beds, paths and trees: the next one is ready beside it.
    const id = 1 + Math.max(...farm.things.map((t) => t.id));
    const next = nearestFree([...farm.things, { id, kind, ...at }], farm.land, kind, at);
    const more = inRows.includes(kind) && next && countOf(farm, kind) + 1 < limit(kind, lv) && coins >= 2 * priceOf(kind, what);
    setHand(more ? { kind, what, at: next } : undefined);
    if (!more && !inRows.includes(kind) && !(kind in buildings)) select(id);
  }
  const sellThing = (t: Thing) => {
    close();
    select(undefined);
    void act({ type: 'remove', id: t.id }, nameOf(t) + ' sold');
  };
  const toolsFor = (t: Thing) => <ThingTools thing={t} move={() => pickUp(t)} sell={() => sellThing(t)} />;

  // -------------------------------------------------------------------------
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/lounge'));
  if (visit && !visit.farm)
    return (
      <View style={[css.screen, { alignItems: 'center', justifyContent: 'center', gap: 12 }]}>
        <Text style={s.title}>{visit.error || 'Visiting farm…'}</Text>
        <Btn title="Back" onPress={exit} />
      </View>
    );

  const chosen = farm.things.find((t) => t.id === selected);
  const open = panel?.is === 'thing' ? farm.things.find((t) => t.id === panel.id) : undefined;
  const styled = panel?.is === 'style' ? farm.things.find((t) => t.kind === panel.building) : undefined;
  const board = panel?.is === 'orders' ? farm.things.find((t) => t.kind === 'board') : undefined;
  const quiet = !panel && !hand;
  const badge = <LevelBadge farm={farm} name={visit ? visit.name + '’s farm' : 'Nepville'} low={low || narrow} />;
  // Messages start under the bars at the top, which take one row more on an upright phone.
  const under = inset.top + (low ? 100 : narrow ? 158 : 112);
  return (
    <View style={css.screen}>
      <FarmStage
        farm={farm}
        visiting={visiting}
        paused={(!!panel && panel.is !== 'shop' && panel.is !== 'style') || fishing || (!ready && !visiting) || world.busy}
        sparkle={sparkle}
        selected={hand ? undefined : selected}
        ghost={hand && { ...hand, ok: handFits }}
        moveGhost={(at) => setHand((h) => h && { ...h, at })}
        centre={centre}
        tapThing={(t) => (panel ? close() : tapThing(t))}
        tapLand={(plot) => (panel ? close() : visiting ? undefined : show({ is: 'land', plot }))}
        tapGround={() => {
          close();
          select(undefined);
        }}
        tapBus={() => show({ is: 'bus' })}
        fish={() => !visiting && setFishing(true)}
      />

      <View pointerEvents="box-none" style={[css.top, { top: inset.top + 7, left: inset.left + 8, width: room }]}>
        {world.top(narrow ? undefined : badge, room)}
        {quiet && (
          <View pointerEvents="box-none" style={css.chips}>
            {narrow && <View style={{ width: '100%', alignItems: 'flex-start' }}>{badge}</View>}
            {!visiting && <Chips farm={farm} open={(store) => show({ is: 'storage', store })} water={() => say('Water: tap the well to collect more')} />}
            <Btn small title={visiting ? 'Leave visit' : 'Bus stop'} onPress={() => (visiting ? exit() : show({ is: 'bus' }))} />
          </View>
        )}
      </View>

      {!visiting && !panel && (
        <View pointerEvents="box-none" style={[css.bottom, { bottom: inset.bottom + 7, left: inset.left + (narrow ? 6 : 104), right: inset.right + (narrow ? 6 : 104) }]}>
          {hand ? (
            <PlaceBar
              name={nameOf(hand)}
              price={hand.moving === undefined ? priceOf(hand.kind, hand.what) : undefined}
              ok={handFits}
              why="It does not fit here"
              place={putDown}
              turn={hand.kind === 'field' || hand.kind === 'tree' || hand.kind === 'path' ? undefined : () => setHand({ ...hand, at: { ...hand.at, turn: ((hand.at.turn ?? 0) + 1) % 4 } })}
              cancel={() => setHand(undefined)}
            />
          ) : (
            <>
              {chosen && <ThingBar thing={chosen} farm={farm} now={now} move={() => pickUp(chosen)} sell={() => sellThing(chosen)} close={() => select(undefined)} />}
              <Dock
                farm={farm}
                now={now}
                seed={seed}
                dropSeed={() => setSeed(undefined)}
                shop={() => show({ is: 'shop' })}
                storage={() => show({ is: 'storage', store: 'silo' })}
                orders={() => show({ is: 'orders' })}
                all={(type, ids) => (type === 'water' ? water(ids) : type === 'collect' ? collect(ids) : type === 'feed' ? feed(ids) : sow(seed!, ids))}
                narrow={narrow}
              />
            </>
          )}
        </View>
      )}

      {panel?.is === 'shop' && <Shop farm={farm} coins={coins} seed={seed} first={panel.tab} pick={pick} say={say} close={close} />}
      {styled && panel?.is === 'style' && (
        <StylePicker
          kind={panel.building}
          farm={farm}
          coins={coins}
          choose={(style) => void act({ type: 'style', building: panel.building, style }, 'Looking good!', [styled.id])}
          say={say}
          move={() => pickUp(styled)}
          close={close}
        />
      )}
      {open?.jobs && (
        <Station
          thing={open}
          farm={farm}
          now={now}
          cook={(what) => void act({ type: 'cook', id: open.id, what }, goods[what].name + ' started')}
          collect={() => collect([open.id])}
          tools={toolsFor(open)}
          close={close}
        />
      )}
      {open?.animals && (
        <AnimalHome
          thing={open}
          farm={farm}
          coins={coins}
          now={now}
          buy={() => void act({ type: 'animal', id: open.id }, 'Welcome home! Feed it to get started')}
          feed={() => feed([open.id])}
          collect={() => collect([open.id])}
          tools={toolsFor(open)}
          close={close}
        />
      )}
      {panel?.is === 'storage' && (
        <Storage
          store={panel.store}
          farm={farm}
          coins={coins}
          show={(store) => show({ is: 'storage', store })}
          sell={(what, amount) => void act({ type: 'sell', what, amount }, '+' + goods[what].sell * amount + ' coins')}
          upgrade={() => void act({ type: 'upgrade', store: panel.store }, 'More room!')}
          looks={() => show({ is: 'style', building: panel.store })}
          close={close}
        />
      )}
      {panel?.is === 'orders' && (
        <Orders
          farm={farm}
          now={now}
          deliver={(order) => void act({ type: 'deliver', order }, 'Delivered!')}
          decline={(order) => void act({ type: 'decline', order }, '')}
          tools={board && <Btn small title="Move the board" onPress={() => pickUp(board)} />}
          close={close}
        />
      )}
      {panel?.is === 'land' && <LandWindow plot={panel.plot} farm={farm} coins={coins} buy={() => void act({ type: 'land', plot: panel.plot }, 'This land is yours!').then((ok) => ok && close())} close={close} />}
      {panel?.is === 'level' && <LevelUp level={panel.level} close={close} />}
      {panel?.is === 'bus' && (
        <Window title="Bus stop" close={close}>
          <Text style={s.text}>Where to?</Text>
          {!visiting && <Btn bright title="Kathmandu" label="Board bus to Kathmandu" onPress={() => router.dismissTo('/kathmandu')} />}
          <Btn bright title="Chautari" label="Board bus to Chautari" onPress={() => (visiting ? exit() : router.replace({ pathname: '/lounge', params: { arrival: 'bus' } }))} />
        </Window>
      )}
      {fishing && (
        <View style={[StyleSheet.absoluteFill, { zIndex: 100 }]}>
          <FishingPier returnLabel="Back to Nepville" close={() => setFishing(false)} />
        </View>
      )}

      <Animated.View pointerEvents="none" style={[css.notice, { top: under, opacity: failed || (!ready && !visiting) ? 1 : fade }]}>
        <Text accessibilityLiveRegion="polite" style={s.btnText}>{failed ? 'The farm could not be saved' : !ready && !visiting ? 'Opening the farm…' : notice}</Text>
      </Animated.View>
      {quiet && !visiting && lv < 3 && <FirstSteps farm={farm} now={now} top={under + 46} hidden={!!chosen} />}
      {world.overlays}
    </View>
  );
}

// ---------------------------------------------------------------------------
function LandWindow({ plot, farm, coins, buy, close }: { plot: number; farm: Farm; coins: number; buy: () => void; close: () => void }) {
  const p = land[plot];
  const closed = p.level > level(farm.xp),
    away = !touching(farm.land, plot);
  return (
    <Window title={closed ? 'Locked land' : 'New land'} icon="field" right={<Coins amount={coins} />} close={close}>
      <Text style={s.text}>
        {closed ? 'This land opens at level ' + p.level + '. You are level ' + level(farm.xp) + '.' : away ? 'Buy the land next to yours first.' : 'Clear this land and make it part of your farm.'}
      </Text>
      {!closed && !away && <Btn bright icon="coin" title={'Buy for ' + p.cost} disabled={coins < p.cost} onPress={buy} />}
      {closed && <Text style={s.note}>Pick crops, cook and deliver orders to level up.</Text>}
    </Window>
  );
}
/** One line of help for new farmers, about whatever can be done next. */
function FirstSteps({ farm, now, top, hidden }: { farm: Farm; now: number; top: number; hidden: boolean }) {
  const wanted = new Set(farm.things.filter((t) => t.kind === 'field').map((t) => wants(t, now)));
  const tip = wanted.has('collect')
    ? 'Tap the ripe crops to pick them'
    : wanted.has('water')
      ? farm.water ? 'Tap the water drops to water your crops' : 'Tap the well to collect water'
      : wanted.has('sow')
        ? 'Tap the empty soil to sow seeds'
        : 'Your crops are growing. Try the shop, or an order';
  if (hidden) return null;
  return (
    <View pointerEvents="none" style={[css.tip, { top }]}>
      <Text style={{ color: '#FFF4CD', fontWeight: '800', fontSize: 13 }}>{tip}</Text>
    </View>
  );
}

/** A short message that fades away. */
function useNotice() {
  const [notice, setNotice] = useState('');
  const fade = useRef(new Animated.Value(0)).current;
  function say(text: string) {
    setNotice(text);
    fade.setValue(1);
    Animated.sequence([Animated.delay(1700), Animated.timing(fade, { toValue: 0, duration: 360, useNativeDriver: true })]).start();
  }
  return { notice, fade, say };
}
function useLevelUp(level: number | undefined, up: (level: number) => void) {
  const before = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (level === undefined) return;
    if (before.current !== undefined && level > before.current) up(level);
    before.current = level;
  }, [level]);
}
/** Someone else's farm: a friend's real one from the account server, or a made-up one by name. */
function useVisit(friend?: string, guest?: string) {
  const { session } = useAccount();
  const [found, setFound] = useState<{ name: string; farm: Farm }>();
  const [error, setError] = useState('');
  useEffect(() => {
    if (!friend) return;
    let live = true;
    setFound(undefined);
    setError(session ? '' : 'Sign in to visit this farm.');
    if (session)
      accountApi<{ name: string; farm: Farm }>(session.user, { action: 'visitFarm', other: friend })
        .then((result) => live && setFound(result))
        .catch(() => live && setError('This farm is not available right now.'));
    return () => {
      live = false;
    };
  }, [session, friend]);
  const made = useMemo(() => (guest ? neighbourFarm(guest) : undefined), [guest]);
  if (friend) return { name: found?.name ?? friend, farm: found?.farm, error };
  if (guest) return { name: guest, farm: made, error };
}

const css = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#302118' },
  top: { position: 'absolute', zIndex: 2, gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  bottom: { position: 'absolute', zIndex: 2, alignItems: 'center', gap: 7 },
  notice: { position: 'absolute', zIndex: 8, alignSelf: 'center', maxWidth: '84%', backgroundColor: '#552B19', borderColor: '#FFCD4C', borderWidth: 2, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7 },
  tip: { position: 'absolute', zIndex: 1, alignSelf: 'center', backgroundColor: '#2C1B10D6', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
});
