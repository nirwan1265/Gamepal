import { useEffect, useState } from 'react';
import { Platform, useWindowDimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSaveStore } from '@/src/account/AccountProvider';
import {
  pressSpecial,
  shortcut,
  press,
  release,
  canRevert,
  resetInput,
  pending,
  rules,
  type Rider,
} from '../games/skate/engine';
import { direction, combos, directions, type Button, type Direction } from '../games/skate/controls';
import { airMoves, darkslide, handstand, meter } from '../games/skate/specials';
import { GamePad } from './sports/GamePad';

type Props = {
  r: Rider;
  left: boolean;
  move: (x: number, z: number) => void;
  change: (mode: 'walk' | 'jam' | 'free') => void;
  paused: boolean;
  pause: (value: boolean) => void;
};

const arrows: Record<Direction, string> = {
  '': '—',
  '↑': '↑',
  '↓': '↓',
  '←': '←',
  '→': '→',
  '↑←': '↖',
  '↑→': '↗',
  '↓←': '↙',
  '↓→': '↘',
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
  const balancing = r.mode === 'rail' || r.mode === 'manual';
  const [flip, grab] = combos[direction(r.input, r.elapsed)];
  const ready = shortcut(r);
  const trigger = () => {
    if (!paused && !over && ready) pressSpecial(r);
  };
  const key = Platform.OS === 'web' ? 'SPACE' : 'TAP';
  const prompt =
    r.stunt || r.manual === handstand.name || r.grind === darkslide.name
      ? 'SPECIAL ACTIVE'
      : ready
        ? key + ' · ' + ready.name
        : r.hot
          ? 'READY · GET AIR'
          : 'SPECIAL  ' + Math.floor(r.specialMeter) + '%';
  const note =
    r.stunt?.name ?? r.grind ?? r.manual ?? r.grab ?? r.flip ?? (r.elapsed < r.until ? r.notice : '');
  const link = canRevert(r) ? 'Revert' : r.grind ? 'Switch' : r.manual ? 'End' : 'Manual';
  const pad = (button: Button, highlight: boolean, label: string = button) => ({
    label,
    highlight,
    press: () => press(r, button),
    release: (cancel: boolean) => release(r, button, cancel),
  });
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={ready ? 'Special · ' + ready.name : prompt}
          accessibilityValue={{ min: 0, max: 100, now: Math.floor(r.specialMeter) }}
          disabled={!ready || paused || over}
          {...(Platform.OS === 'web'
            ? {
                onPointerDown: trigger,
                onPress: (e: import('react-native').GestureResponderEvent) => {
                  if ('detail' in e.nativeEvent && e.nativeEvent.detail === 0) trigger();
                },
              }
            : { onTouchStart: trigger, onAccessibilityTap: trigger })}
          style={[
            s.special,
            { width: Math.min(width * 0.36, 230) },
            r.hot && {
              borderColor: '#fff2ab',
              backgroundColor: ready ? gold : '#543119',
              boxShadow: '0px 0px ' + Math.round(13 + 6 * Math.sin(r.elapsed * 5)) + 'px #ffad26',
            },
          ]}
        >
          <Text style={[s.label, { color: ready ? ink : r.hot ? gold : '#fff6dc' }]}>{prompt}</Text>
          <View style={s.gauge}>
            <View
              style={{
                height: 6,
                width: `${r.specialMeter}%`,
                backgroundColor: r.hot ? '#fff5bb' : mint,
              }}
            />
          </View>
        </Pressable>
        <View style={s.row}>
          <View style={[s.panel, { paddingHorizontal: 8 }]}>
            {r.contest && <Text style={s.small}>{Math.ceil(r.remaining)} s</Text>}
            <Text style={s.text}>{Math.round(r.speed * 3.6)} km/h</Text>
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
              <Text style={s.text}>{r.grind ? '←' : '↓'}</Text>
              <View style={s.track}>
                <View style={s.center} />
                <View style={[s.cursor, { left: 77 + 76 * r.balance }]} />
              </View>
              <Text style={s.text}>{r.grind ? '→' : '↑'}</Text>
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
        hint={
          paused || over || balancing || !!r.stunt
            ? ''
            : (r.holding || r.mode === 'air') && !r.flip && !r.grab
              ? Platform.OS === 'web'
                ? 'A · ' + flip + '    D · ' + grab
                : flip + '   /   ' + grab
              : ''
        }
        actions={[
          pad('Manual', !!r.manual || canRevert(r) || (!!r.queued && r.queueUntil >= r.elapsed), link),
          pad('Flip', !!r.flip),
          pad('Grab', !!r.grab),
          pad('Jump', r.holding),
        ]}
      />
      {(paused || over) && (
        <View accessibilityViewIsModal style={s.veil}>
          <ScrollView style={s.card} contentContainerStyle={{ padding: 19, gap: 10, alignItems: 'center' }}>
            <Text style={s.small}>MONKEY SKATE PARK</Text>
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
            {!over && (
              <>
                <Text style={s.small}>FOUR BUTTONS</Text>
                <Text style={s.copy}>
                  Use the stick or arrows to move. Hold S (Jump) and release to pop. Tap A (Flip) or hold D
                  (Grab) in the air. Hold left or right to spin. Release ↑ near the bowl lip for vertical air.
                  Keep pressing ↑ to carry forward.
                </Text>
                <Text style={s.copy}>
                  Jump onto a rail to grind. Balance left or right. Tap W or D to switch grinds, or A to flip
                  out. Tap W for a manual, then balance forward or back. Tap W again to finish.
                </Text>
                <Text style={s.copy}>
                  Double-tap Flip for a double kickflip or heelflip. With down-left, hold or double-tap Flip
                  for a Tre Flip.
                </Text>
                <Text style={s.small}>STICK OR ARROWS</Text>
                <View style={{ alignSelf: 'stretch' }}>
                  {(['header', ...directions] as const).map((d) => {
                    const row =
                      d === 'header' ? ['Aim', 'A · Flip', 'D · Grab', 'Grind'] : [arrows[d], ...combos[d]];
                    return (
                      <View key={d} style={s.line}>
                        {row.map((cell, i) => (
                          <Text
                            key={i}
                            style={[
                              s.cell,
                              { flex: i ? 1 : 0.67 },
                              (i === 0 || d === 'header') && { color: mint },
                            ]}
                          >
                            {cell}
                          </Text>
                        ))}
                      </View>
                    );
                  })}
                </View>
                <Text style={s.copy}>
                  Near landing, flick back then forward for Manual or forward then back for Nose Manual. Tap W
                  as you land from vert to revert and extend your combo. Mix tricks and land clean for{' '}
                  {rules.target} points in 60 seconds.
                </Text>
                <Text style={s.small}>SPECIALS</Text>
                <Text style={s.copy}>
                  Bank {meter.full} points to light the meter. Tap it or press Space for the displayed move.
                  Or press arrows in order or sweep the stick, then hit the action within 650 ms.
                  For McTwist on a high vert jump, go down, then right, then Grab (D). Finish before landing. A bail empties the meter and idle riding drains it.
                </Text>
                {([...airMoves, darkslide, handstand] as const).map((move) => (
                  <View key={move.name} style={[s.line, { alignSelf: 'stretch', alignItems: 'center' }]}>
                    <Text style={[s.cell, { flex: 1.3 }]}>{move.name}</Text>
                    <Text style={[s.cell, { flex: 1.6, color: mint }]}>
                      {move.motion[0]} › {move.motion[1]}
                      {'button' in move ? (move.button === 'Flip' ? ' › Flip (A)' : ' › Grab (D)') : ''}
                      {'\n'}
                      {'height' in move
                        ? (move.vert ? 'Vert ' : 'Air ') + '> ' + move.height + ' m'
                        : move.name === darkslide.name
                          ? 'Onto a rail'
                          : 'Flat ground'}
                    </Text>
                    <Text style={[s.cell, { color: gold }]}>{move.points} pts</Text>
                  </View>
                ))}
              </>
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  special: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#958fc4',
    backgroundColor: '#161730f5',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 5,
  },
  gauge: { height: 6, backgroundColor: '#454463', width: '100%', borderRadius: 6, overflow: 'hidden' },
  label: { fontWeight: '900', fontSize: 13, letterSpacing: 0.6, textAlign: 'center' },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomColor: '#ffffff22',
    borderBottomWidth: 1,
  },
  cell: { fontSize: 13, color: 'white', fontWeight: '700' },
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
    maxWidth: 520,
    maxHeight: '94%',
    flexGrow: 0,
  },
  copy: { color: 'white', fontSize: 15, lineHeight: 20 },
});
