import { useEffect, useState } from 'react';
import { Platform, useWindowDimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSaveStore } from '@/src/account/AccountProvider';
import {
  pressSpecial,
  specialNow,
  choices,
  press,
  release,
  resetInput,
  pending,
  rules,
  type Rider,
} from '../games/skate/engine';
import type { Button } from '../games/skate/controls';
import { SkateGuide } from './SkateGuide';
import { GamePad } from './sports/GamePad';

type Props = {
  r: Rider;
  left: boolean;
  move: (x: number, z: number) => void;
  change: (mode: 'walk' | 'jam' | 'free') => void;
  paused: boolean;
  pause: (value: boolean) => void;
};

const recordKey = 'gamepal.skate.' + rules.id;
const ink = '#181936',
  gold = '#ffca59',
  mint = '#74f5cc';
export function SkateHud({ r, left, move, change, paused, pause }: Props) {
  const inset = useSafeAreaInsets();
  const [, refresh] = useState(0);
  const { width, height } = useWindowDimensions();
  const [best, save] = useState<number>();
  const store = useSaveStore();
  const over = r.remaining === 0;
  useEffect(() => {
    if (paused || over) return;
    const timer = setInterval(() => refresh((n) => n + 1), 60);
    return () => clearInterval(timer);
  }, [paused, over]);
  useEffect(() => {
    store
      .getItem(recordKey)
      .then((value) => value ?? store.getItem('gamepal.skate.monkey-jam-v4'))
      .then((value) => value ?? store.getItem('gamepal.skate.monkey-jam-v2'))
      .then((value) => value ?? store.getItem('gamepal.skate.monkey-jam-v1'))
      .then((value) => save(Number(value) || 0))
      .catch(() => save(0));
  }, [store]);
  useEffect(() => {
    if (over && best !== undefined && r.score > best) {
      save(r.score);
      store.setItem(recordKey, String(r.score)).catch(() => {});
    }
  }, [over, best, store, r]);
  const btn = (label: string, press: () => void, bright = false) => (
    <Pressable
      accessibilityRole="button"
      onPress={press}
      style={({ pressed }) => [s.btn, bright && s.gold, pressed && s.pressed]}
    >
      <Text style={[s.text, bright && { color: ink }]}>{label}</Text>
    </Pressable>
  );
  const balancing = r.mode === 'rail' || r.mode === 'manual' || r.mode === 'lip';
  const across = r.mode !== 'manual'; // balance left and right, not forward and back
  const { pad: labels, tricks } = choices(r);
  const ready = specialNow(r);
  const web = Platform.OS === 'web';
  const active = r.stunt?.name;
  const note =
    active ?? r.grind ?? r.lip ?? r.manual ?? r.grab ?? r.flip ?? (r.elapsed < r.until ? r.notice : '');
  // What each button would do with the stick where it is now.
  const keys = r.mode === 'rail' ? ['W', 'D'] : r.mode === 'manual' ? ['D'] : r.mode === 'lip' ? ['W', 'D'] : ['A', 'D'];
  const hint =
    paused || over || active || r.flip || r.grab
      ? ''
      : tricks.map((name, i) => (web ? keys[i] + ' · ' : '') + name).join(web ? '    ' : '   /   ');
  const buttons: Button[] = ['Manual', 'Flip', 'Grab', 'Jump'];
  const lit = [!!r.manual || r.wantsLip || labels[0] === 'Revert', !!r.flip, !!r.grab, r.holding];
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { top: inset.top + 10, bottom: inset.bottom + 12, left: inset.left + 12, right: inset.right + 12 },
      ]}
    >
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <View style={s.panel}>
          <Text style={s.small}>{r.contest ? 'MONKEY JAM' : 'FREE SKATE'}</Text>
          <Text style={s.big}>
            {r.score} <Text style={s.text}>{r.contest ? '/ ' + rules.target : 'pts'}</Text>
          </Text>
        </View>
        <View style={s.row}>
          <View style={[s.panel, { paddingHorizontal: 8 }]}>
            {r.contest && <Text style={s.small}>{Math.ceil(r.remaining)} s</Text>}
            <Text style={s.text}>{r.mode === 'lip' ? 0 : Math.round(r.speed * 3.6)} km/h</Text>
          </View>
          {btn('Walk', () => change('walk'))}
          {btn('Pause', () => {
            move(0, 0);
            resetInput(r);
            pause(true);
          })}
        </View>
      </View>
      {(!!note || r.base > 0 || r.holding) && (
        <View style={[s.panel, { alignSelf: 'center', marginTop: 5 }]}>
          {!!note && <Text style={s.text}>{note}</Text>}
          {r.holding && (
            <View style={s.track}>
              <View style={{ backgroundColor: gold, height: 8, borderRadius: 6, width: 160 * r.charge }} />
            </View>
          )}
          {r.base > 0 && (
            <Text style={[s.text, { color: mint }]}>
              {Math.round(r.base)} × {Object.keys(r.uses).length} +{pending(r)}
            </Text>
          )}
          {balancing && (
            <View style={s.row}>
              <Text style={s.text}>{across ? '←' : '↓'}</Text>
              <View style={s.track}>
                <View style={s.center} />
                <View style={[s.cursor, { left: 77 + 76 * r.balance }]} />
              </View>
              <Text style={s.text}>{across ? '→' : '↑'}</Text>
            </View>
          )}
        </View>
      )}
      <GamePad
        w={width - inset.left - inset.right - 24}
        h={height - inset.top - inset.bottom - 22}
        paused={paused || over}
        frozen={false}
        swapped={left}
        onMove={move}
        hint={hint}
        actions={buttons.map((button, i) => ({
          label: labels[i],
          highlight: lit[i],
          press: () => press(r, button),
          release: (cancel: boolean) => release(r, button, cancel),
        }))}
        power={{
          label: active && ready ? 'AGAIN' : 'SPECIAL',
          note: active && !ready ? undefined : ready ? ready.name : Math.floor(r.specialMeter) + '%',
          fill: r.hot ? 1 : r.specialMeter / 100,
          ready: !!ready,
          press: () => pressSpecial(r),
        }}
      />
      {(paused || over) && (
        <View accessibilityViewIsModal style={s.veil}>
          <ScrollView style={s.card} contentContainerStyle={{ padding: 19, gap: 10, alignItems: 'center' }}>
            <Text style={s.small}>NEW SKATE PARK</Text>
            <Text style={s.big}>
              {over ? (r.score >= rules.target ? 'Jam cleared!' : 'Time’s up') : 'Run paused'}
            </Text>
            <Text style={s.text}>
              {r.score} points · Jam best {best ?? '—'}
            </Text>
            <View style={[s.row, { flexWrap: 'wrap', justifyContent: 'center' }]}>
              {!over && btn('Resume', () => pause(false), true)}
              {btn(over ? 'Retry Jam' : '60s Jam', () => change('jam'), over)}
              {btn('Free skate', () => change('free'))}
              {btn('Walk', () => change('walk'))}
            </View>
            {!over && <SkateGuide />}
          </ScrollView>
        </View>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  panel: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    backgroundColor: '#161730ed',
    alignItems: 'center',
    borderRadius: 16,
  },
  btn: {
    minHeight: 46,
    minWidth: 46,
    borderRadius: 15,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#181936ef',
    borderColor: '#9994cb',
    borderWidth: 1.5,
  },
  gold: { backgroundColor: gold, borderColor: '#fff0be' },
  pressed: { opacity: 0.75 },
  text: { color: '#fff6dc', fontWeight: '800', fontSize: 15 },
  small: { color: mint, fontWeight: '900', letterSpacing: 1.4, fontSize: 11 },
  big: { color: gold, fontWeight: '900', fontSize: 22 },
  track: { height: 8, backgroundColor: '#f27369', width: 160, borderRadius: 6, marginVertical: 7 },
  center: { width: 44, height: 8, alignSelf: 'center', backgroundColor: mint },
  cursor: { position: 'absolute', top: -5, width: 6, height: 18, borderRadius: 4, backgroundColor: 'white' },
  veil: {
    position: 'absolute',
    inset: -12,
    backgroundColor: '#090825aa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: ink,
    borderRadius: 20,
    width: '95%',
    maxWidth: 620,
    maxHeight: '94%',
    flexGrow: 0,
  },
});
