import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Defs, Circle, Path, G, Text as Label } from 'react-native-svg';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePreventRemove } from 'expo-router';
import { useGameFeedback } from '../components/GameFeedback';
import { useCasino } from './session';
import { Die, Felt, Cards, Chip } from './TableArt';
import { brass, Gradient, useReducedMotion, Finish } from './Finish';
import { Button, ui } from './controls';
import { stationLabel, type Station } from './floor';
import {
  rules,
  raiseBy,
  canStart,
  initial,
  instructions,
  options,
  play,
  reds,
  starting,
  verbs,
  wheel,
  type Round,
} from './round';

const numbers = Array.from({ length: 80 }, (_, i) => i + 1);
const pockets = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18,
  29, 7, 28, 12, 35, 3, 26,
];
function Wheel({
  big,
  rolling,
  result,
  size,
  rotation,
}: {
  size: number;
  big: boolean;
  rolling: boolean;
  result?: number;
  rotation: Animated.Value;
}) {
  const seq = big ? wheel : pockets;
  const arc = 360 / seq.length,
    a = (arc * Math.PI) / 360;

  const degrees = rotation.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] });
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: degrees }] }]}>
        <Svg width={size} height={size} viewBox="-106 -106 212 212">
          <Defs>
            <Gradient id="rim" colors={brass} />
          </Defs>
          <Circle r={101} fill="#441b16" stroke="url(#rim)" strokeWidth={8} />
          <Circle r={98} fill="#170d20" stroke="#ffdb86" strokeWidth={1} />
          <G>
            {seq.map((n, i) => (
              <G key={i} transform={'rotate(' + i * arc + ')'}>
                <Path
                  d={`M0 0 L${-96 * Math.sin(a)} ${-96 * Math.cos(a)} H${96 * Math.sin(a)}Z`}
                  stroke="#e7bc76"
                  strokeWidth={0.65}
                  fill={
                    big
                      ? ['#763480', '#ac233c', '#176376', '#0d4949'][i % 4]
                      : n === 0
                        ? '#0e8364'
                        : reds.includes(n)
                          ? '#c11f44'
                          : '#140d19'
                  }
                />
                <Label x={0} y={-76} fill="#fff" textAnchor="middle" fontSize={10} fontWeight="bold">
                  {n}
                </Label>
              </G>
            ))}
          </G>
          <Circle r={57} fill="#562015" stroke="url(#rim)" strokeWidth={4} />
          <Circle r={49} fill="#271022" stroke="url(#rim)" strokeWidth={3} />
          <Circle r={44} fill="#1a0d17" stroke="#c19b65" strokeWidth={1} />
        </Svg>
      </Animated.View>
      <View style={StyleSheet.absoluteFill}>
        <Svg width={size} height={size} viewBox="-106 -106 212 212">
          <Label x={0} y={11} fontWeight="bold" fill="#fff1c2" textAnchor="middle" fontSize={33}>
            {rolling ? '✦' : (result ?? '✦')}
          </Label>
          <Path d="M-8 -104 L8 -104 L0 -88Z" fill="#ffda78" />
          {!big && !rolling && result !== undefined && (
            <Circle cx={0} cy={-63} r={4} fill="white" stroke="#c98f4b" />
          )}
        </Svg>
      </View>
    </View>
  );
}
function Numerals({ s, set, pick }: { s: Round; set: (s: Round) => void; pick: (n: number) => void }) {
  const keno = s.id === 'keno';
  const { width } = useWindowDimensions();
  const cell = Math.min(56, Math.max(44, (width - 84) / (keno ? 16 : 13)));
  return (
    <View style={[ui.row, { gap: 0, maxWidth: cell * (keno ? 16 : 13) + 1, alignSelf: 'center' }]}>
      {(keno ? numbers : pockets.slice().sort((a, b) => a - b)).map((n) => {
        const selected = keno ? s.selected.includes(n) : String(n) === s.choice;
        const hit = s.phase === 'done' && s.numbers.includes(n);
        return (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={String(n)}
            accessibilityState={{ selected }}
            onPress={() => (keno ? pick(n) : set({ ...s, choice: String(n) }))}
            style={{
              width: cell,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: keno ? 22 : 3,
              backgroundColor: keno ? '#21343a' : n === 0 ? '#0b775b' : reds.includes(n) ? '#ab1a36' : '#140d21',
              borderWidth: selected ? 3 : 1,
              borderColor: selected ? '#ffcf68' : '#76726a',
            }}
          >
            <Text style={[ui.text, hit && { color: '#7efae3' }]}>
              {selected ? '•' : ''}
              {n}
              {hit ? '✓' : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
export function Salon({ station, leave }: { station: Station; leave: () => void }) {
  const { balance, setBalance } = useCasino();
  const { cue } = useGameFeedback();
  const reduce = useReducedMotion();
  const inset = useSafeAreaInsets();
  const [s, set] = useState(() => initial(station.game!, balance, station.bank));
  const { id, phase } = s;
  const [tick, spin] = useState(0),
    [quit, ask] = useState(false),
    [expanded, expand] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const { height, width } = useWindowDimensions();
  const short = height < 475;
  const keno = id === 'keno',
    roulette = id === 'roulette',
    rolling = !!tick;
  const [info, show] = useState(false);
  const busy = phase === 'turn';
  const rotation = useRef(new Animated.Value(0)).current;
  const motion = useRef<Animated.CompositeAnimation | undefined>(undefined);
  useEffect(
    () => () => {
      clearInterval(timer.current);
      motion.current?.stop();
    },
    [],
  );

  function perform(action: string) {
    if (rolling || timer.current !== undefined || motion.current) return;
    const next = play(s, action, Math.random);
    if (next === s) return;
    setBalance(next.chips);
    cue(id === 'sic' || id === 'craps' ? 'dice' : id === 'wheel' || roulette || keno ? 'chip' : 'card');
    if (reduce && (roulette || id === 'wheel')) {
      const seq = roulette ? pockets : wheel;
      rotation.setValue((-seq.indexOf(next.numbers[0]) * 360) / seq.length);
    }
    if (reduce || !['roulette', 'craps', 'sic', 'wheel', 'keno'].includes(id)) {
      set(next);
      return;
    }
    let count = 1;
    spin(count);
    if (roulette || id === 'wheel') {
      // Land the selected pocket directly under the fixed pointer, even on successive spins.
      const seq = roulette ? pockets : wheel;
      const angle = (n: number) => (-Math.max(0, seq.indexOf(n)) * 360) / seq.length;
      rotation.setValue(angle(s.numbers[0]));
      motion.current = Animated.timing(rotation, {
        toValue: 1080 + angle(next.numbers[0]),
        duration: 2080,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      });
      motion.current.start(({ finished }) => {
        motion.current = undefined;
        if (finished) {
          set(next);
          spin(0);
          cue('piece');
        }
      });
      return;
    }
    timer.current = setInterval(() => {
      if (++count < 9) spin(count);
      else {
        clearInterval(timer.current);
        timer.current = undefined;
        set(next);
        spin(0);
      }
    }, 55);
  }
  function pick(c: number) {
    if (rolling) return;
    const selected = s.selected.includes(c) ? s.selected.filter((n) => n !== c) : [...s.selected, c];
    if (selected.length > (id === 'pai' ? 2 : 5)) return;
    set({ ...s, selected, message: '', phase: keno ? 'ready' : s.phase });
  }
  const result = phase === 'done' ? (s.net === 0 ? 'Push' : (s.net > 0 ? '+' : '') + s.net + ' chips') : '';
  const betOptions = options[id]?.slice(0, roulette ? 4 : undefined);
  const extra = id === 'stud' || id === 'three';
  const noFunds = s.chips < (extra ? 10 : 5);
  const rollDice = id === 'sic' || id === 'craps';
  const label = rolling
    ? 'In play…'
    : s.message ||
      (id === 'pai' && busy
        ? 'Select your two low cards'
        : id === 'video' && busy
          ? 'Tap cards to hold'
          : id === 'blackjack' && busy
            ? 'Hit or stand?'
            : (id === 'holdem' || id === 'ultimate') && busy
              ? 'Check or raise?'
              : busy
                ? 'Match your stake or fold'
                : keno
                  ? s.selected.length + ' / 5 selected'
                  : 'Choose your stake');
  const [leaving, markLeaving] = useState(false);
  const unguard = usePreventRemove((busy || rolling) && !leaving, () => {
    if (!rolling) ask(true);
  });
  const wheelGame = roulette || id === 'wheel';
  const space = height - inset.top - inset.bottom - (short ? 152 : 211);
  const size = Math.max(119, Math.min(space, width * 0.45, 448));
  const gameColor = wheelGame
    ? '#046950'
    : keno
      ? '#234f87'
      : rollDice
        ? '#862345'
        : id === 'video'
          ? '#652c80'
          : '#097663';
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#130a17' }}>
      <Felt color={gameColor} />
      <View
        style={[
          ui.head,
          {
            height: short ? 48 : 64,
            paddingHorizontal: 10,
            backgroundColor: '#130a17',
            borderBottomColor: '#efbe7a',
            borderBottomWidth: 1,
          },
        ]}
      >
        <Button
          title="‹  Floor"
          label="Back to floor"
          disabled={rolling}
          onPress={() => (busy ? ask(true) : leave())}
        />
        <View style={{ flex: 1 }}>
          <Text style={[ui.title, { fontSize: short ? 18 : 24 }]} numberOfLines={1} adjustsFontSizeToFit>
            {stationLabel(station)}
          </Text>
          <Text style={ui.sub}>
            {rolling ? s.chips - (busy ? 0 : s.stake) : s.chips} play chips
            {busy ? '   ·   ' + s.wager + ' in play' : ''}
          </Text>
        </View>
        <Button
          title={info ? 'Close' : 'Rules'}
          active={info}
          disabled={rolling || quit}
          onPress={() => show(!info)}
        />
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: short ? 6 : 14,
          paddingHorizontal: 13,
          paddingVertical: 4,
        }}
      >
        {info ? (
          <View style={{ maxWidth: 540, gap: 15, backgroundColor: '#0c1022e6', padding: 20, borderRadius: 16 }}>
            <Text style={ui.title}>Soltini house rules</Text>
            <Text style={[ui.text, { fontSize: 17, lineHeight: 25 }]}>{instructions[id]}</Text>
            <Text style={ui.sub}>Practice chips only · No cash value</Text>
          </View>
        ) : (
          <>
            {wheelGame ? (
              <View style={[ui.row, { gap: width > 710 ? 40 : 10 }]}>
                <Wheel
                  rolling={rolling}
                  rotation={rotation}
                  result={s.numbers[0]}
                  big={!roulette}
                  size={expanded ? Math.min(size, 170) : size}
                />
                <View style={{ maxWidth: Math.min(width - 34, roulette ? 283 : 194), gap: 7 }}>
                  <Text style={ui.title}>
                    {roulette ? 'Bet on ' + s.choice : 'Payout · ' + s.choice + ' to 1'}
                  </Text>
                  <View style={ui.row}>
                    {betOptions?.map((c) => (
                      <Button
                        key={c}
                        title={c}
                        active={c === s.choice}
                        disabled={rolling}
                        onPress={() => set({ ...s, choice: c })}
                      />
                    ))}
                  </View>
                  {roulette && (
                    <Button
                      disabled={rolling}
                      title={expanded ? 'Hide numbers' : 'Pick a number'}
                      onPress={() => expand(!expanded)}
                    />
                  )}
                </View>
              </View>
            ) : rollDice ? (
              <View style={{ alignItems: 'center', gap: 12 }}>
                <Text style={ui.title}>
                  {id === 'sic' ? 'SIC BO' : s.point && busy ? 'Point  •  ' + s.point : 'PASS LINE'}
                </Text>
                <View style={[ui.row, { gap: 24, paddingVertical: 7 }]}>
                  {Array.from({ length: id === 'sic' ? 3 : 2 }, (_, i) => (
                    <Die
                      key={i}
                      size={Math.max(50, Math.min(132, (space - 98) * 0.73, width * 0.21))}
                      turn={rolling ? tick * 44 + i * 21 : i % 2 ? 9 : -9}
                      value={rolling ? ((tick + i) % 6) + 1 : (s.numbers[i] ?? i + 2)}
                    />
                  ))}
                </View>
              </View>
            ) : keno ? null : (
              <Cards
                reduce={reduce}
                s={s}
                pick={pick}
                space={space - (betOptions ? 53 : 0)}
                width={width - inset.left - inset.right}
              />
            )}
            {!wheelGame && betOptions && (
              <View style={ui.row}>
                {betOptions.map((c) => (
                  <Button
                    key={c}
                    title={c}
                    disabled={busy || rolling}
                    active={s.choice === c}
                    onPress={() => set({ ...s, choice: c })}
                  />
                ))}
              </View>
            )}
            {keno && (
              <Button
                title="Clear picks"
                disabled={rolling}
                onPress={() => set({ ...s, phase: 'ready', selected: [], message: '' })}
              />
            )}
            {(keno || (roulette && expanded)) && (
              <Numerals
                s={s}
                set={(v) => {
                  if (!rolling) set(v);
                }}
                pick={pick}
              />
            )}
          </>
        )}
      </ScrollView>
      <View style={{ alignItems: 'center', minHeight: short ? 29 : 42, justifyContent: 'center' }}>
        <Text
          accessibilityLiveRegion="polite"
          style={[
            ui.text,
            {
              color: '#ffe2a5',
              fontSize: short ? 14 : 17,
              backgroundColor: '#0d0b19eb',
              paddingVertical: 5,
              paddingHorizontal: 19,
              borderRadius: 21,
            },
          ]}
        >
          {quit
            ? 'Forfeit ' + s.wager + ' chips in play?'
            : label + (!rolling && result ? '   ·   ' + result : '')}
        </Text>
      </View>
      <View style={[ui.row, { minHeight: short ? 64 : 89, paddingVertical: 6, gap: width < 500 ? 6 : 18 }]}>
        <Finish colors={['#48211f', '#1d101b', '#0c0913']} />
        <View style={{ position: 'absolute', top: 0, width: '100%', height: 3 }}>
          <Finish colors={brass} />
        </View>
        {info && !quit ? (
          <Button title="Back to game" active onPress={() => show(false)} />
        ) : quit ? (
          <>
            <Button title="Stay" active onPress={() => ask(false)} />
            <Button
              title="Forfeit"
              onPress={() => {
                markLeaving(true);
                unguard();
                leave();
              }}
            />
          </>
        ) : busy ? (
          verbs[id]?.map((a) => (
            <Button
              key={a}
              active={a !== 'Fold'}
              title={a + (a === 'Raise' || a === 'Call' ? ' +' + raiseBy(s) : '')}
              disabled={
                rolling || (a === 'Raise' && s.chips < raiseBy(s)) || (id === 'pai' && s.selected.length !== 2)
              }
              onPress={() => perform(a)}
            />
          ))
        ) : noFunds ? (
          <Button
            title="New practice stack · 500"
            onPress={() => {
              setBalance(rules.start);
              set(initial(id, rules.start, station.bank));
            }}
          />
        ) : (
          <>
            {rules.stakes.map((n, i) => (
              <Chip
                key={n}
                idx={i}
                selected={s.stake === n}
                size={short || width < 500 ? 46 : 63}
                disabled={rolling || s.chips < n * (extra ? 2 : 1)}
                n={n}
                press={() => {
                  cue('chip');
                  set({ ...s, stake: n });
                }}
              />
            ))}
            <Button
              title={starting(id) + ' · ' + s.stake}
              active
              disabled={rolling || !canStart(s)}
              onPress={() => perform(starting(id))}
            />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}
