import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, Path, Rect, Circle, G, Stop, LinearGradient, Text as Label } from 'react-native-svg';
import { useGameFeedback } from '../components/GameFeedback';
import { slots, type Station } from './floor';
import { canStart, initial, winningRuns, lineReturns, play, rules, type Round } from './round';
import { useCasino } from './session';
import { brass, Finish, Gradient, useReducedMotion } from './Finish';
import { SymbolArt } from './Symbol';
import { Lever } from './Lever';
import { serif, ui } from './controls';

type Bank = (typeof slots)[number];
const native = Platform.OS !== 'web';
const row = [0, 1, 2];

const Cabinet = memo(function Cabinet({ spec }: { spec: Bank }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 1000 420" preserveAspectRatio="none">
        <Defs>
          <Gradient id="plate" colors={brass} />
          <Gradient
            id="edge"
            horizontal
            colors={['#150a23', spec.paint, spec.light, '#fff8bc', spec.light, spec.paint, '#110622']}
          />
          <Gradient id="enamel" colors={[spec.light, spec.paint, '#270d36', '#130623', spec.paint, spec.light]} />
        </Defs>
        <Rect
          x={5}
          y={3}
          width={990}
          height={414}
          rx={49}
          stroke="url(#plate)"
          strokeWidth={8}
          fill="url(#enamel)"
        />
        <Rect x={15} y={13} width={970} height={394} rx={41} stroke={spec.light} strokeWidth={4} fill="#14081f" />
        <Rect
          x={43}
          y={23}
          width={914}
          height={374}
          rx={21}
          stroke="url(#plate)"
          strokeWidth={10}
          fill={spec.paint}
        />
        {[0, 1].map((side) => (
          <G key={side} transform={side ? 'translate(1000 0) scale(-1 1)' : 'translate(0 0)'}>
            <Rect x={20} y={52} width={15} height={316} rx={8} fill="url(#edge)" />
            {Array.from({ length: 34 }, (_, i) => (
              <G key={i}>
                {[13, 407].map((y) => (
                  <G key={y}>
                    <Circle cx={55 + i * 27} cy={y} r={7} fill={i % 3 ? spec.light : '#ffad26'} opacity=".6" />
                    <Circle cx={55 + i * 27} cy={y} r={4} fill={i % 3 ? '#fffcdf' : '#ffe358'} />
                  </G>
                ))}
              </G>
            )).slice(0, 17)}
            {(spec.lines === 3 ? row : [1]).map((i) => (
              <Path
                key={i}
                d={'M10 ' + (75 + i * 117) + 'l37 18 -37 18Z'}
                stroke="#ffed8b"
                strokeWidth={2}
                fill="url(#plate)"
              />
            ))}
          </G>
        ))}
      </Svg>
    </View>
  );
});
function Drum({
  spec,
  col,
  values,
  previous,
  rolling,
  height,
  winning,
  onStop,
}: {
  onStop: () => void;
  spec: Bank;
  col: number;
  values: number[];
  previous: number[];
  rolling: boolean;
  height: number;
  winning: boolean[];
}) {
  const amount = useRef(new Animated.Value(0)).current;
  const distance = 9 + col * 2;
  useEffect(() => {
    if (!rolling) return;
    amount.setValue(0);
    const motion = Animated.timing(amount, {
      toValue: 1,
      duration: 1010 + col * 221,
      easing: Easing.bezier(0.23, 0.08, 0.17, 1),
      useNativeDriver: native,
    });
    motion.start(({ finished }) => {
      if (finished && col === spec.width - 1) onStop();
    });
    return () => motion.stop();
  }, [values, amount, rolling, col, spec.width, onStop]);
  const cell = height / 3;
  const strip = (v: number[]) => row.map((i) => v[i * spec.width + col] ?? (i * 2 + col) % 6);
  const icons = rolling
    ? [...strip(values), ...Array.from({ length: distance - 3 }, (_, i) => (i + col) % 6), ...strip(previous)]
    : strip(values);
  return (
    <View style={{ flex: 1, overflow: 'hidden', backgroundColor: '#18092b', borderRadius: 7 }}>
      <Finish colors={['#110923', spec.paint, '#190c30', spec.paint, '#0c081a']} />
      <Animated.View
        style={{
          height: cell * icons.length,
          transform: [
            {
              translateY: rolling
                ? amount.interpolate({ inputRange: [0, 1], outputRange: [-cell * distance, 0] })
                : 0,
            },
          ],
        }}
      >
        {icons.map((v, i) => (
          <View key={i} style={{ height: cell, alignItems: 'center', justifyContent: 'center' }}>
            {!rolling && winning[i] && (
              <View
                style={[
                  StyleSheet.absoluteFill,
                  { borderColor: '#fff6a1', borderWidth: 3, borderRadius: 9, backgroundColor: '#ffc33644' },
                ]}
              />
            )}
            <SymbolArt face={spec.icons[v]} />
          </View>
        ))}
      </Animated.View>
    </View>
  );
}
const Glass = memo(function Glass({ lines }: { lines: number }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 900 360" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="glass" x1="0%" y1="0%" x2="0%" y2="100%">
            {[0, 0.12, 0.24, 0.34, 0.66, 0.9, 1].map((f, i) => (
              <Stop
                key={i}
                offset={f}
                stopColor={i < 1 || i > 4 ? '#090321' : '#fff4ff'}
                stopOpacity={[0.74, 0.04, 0.12, 0, 0, 0.1, 0.75][i]}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width={900} height={360} fill="url(#glass)" />
        {lines === 1 && <Path d="M0 120H900M0 240H900" stroke="#ffd886" strokeWidth={1.4} opacity=".66" />}
      </Svg>
    </View>
  );
});
function Marquee({ spec }: { spec: Bank }) {
  return (
    <View style={{ flex: 1, height: '100%' }}>
      <Svg width="100%" height="100%" viewBox="0 0 560 95">
        <Defs>
          <Gradient id="lettering" colors={['#fffef4', '#fff5a2', '#ffb33c', '#fffac3', '#f69823']} />
        </Defs>
        {[0, 1].map((i) => (
          <G key={i} transform={i ? 'translate(560 0) scale(-1 1)' : 'translate(0 0)'}>
            <Path d="M4 45H50L76 76L27 60ZM21 30L47 37L13 36ZM60 82H239L225 87Z" fill="url(#lettering)" />
            <Path d="M3 52L46 65L57 77L24 66Z" fill={spec.light} />
            <Path d="M68 3L72 16L85 20L72 24L68 37L64 24L51 20L64 16Z" fill="#fff9b8" />
          </G>
        ))}
        {[3, 0].map((offset) => (
          <Label
            key={offset}
            x={280}
            y={65 + offset}
            textAnchor="middle"
            fontFamily={serif}
            fontWeight="bold"
            fontSize={spec.name.length > 10 ? 48 : 54}
            stroke={offset ? '#430d19' : '#ffe5a8'}
            strokeWidth={offset ? 7 : 1}
            fill={offset ? '#8b3111' : 'url(#lettering)'}
          >
            {spec.name.toUpperCase()}
          </Label>
        ))}
        <Path d="M280 75L300 84L280 93L260 84Z" fill="url(#lettering)" />
      </Svg>
    </View>
  );
}
function Key({
  title,
  label,
  go,
  disabled,
  main = false,
}: {
  title: string;
  label?: string;
  go: () => void;
  disabled?: boolean;
  main?: boolean;
}) {
  const { width, height } = useWindowDimensions();
  const size = Math.min(width / 1000, height / 500);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      disabled={disabled}
      onPress={go}
      style={({ pressed }) => [
        styles.key,
        { opacity: disabled ? 0.55 : 1, transform: [{ scale: pressed ? 0.95 : 1 }] },
        main && { width: '24%', borderRadius: 50, borderWidth: 3 },
      ]}
    >
      <Finish
        colors={
          main
            ? ['#e2ffd0', '#4bdc82', '#0ca569', '#007449', '#004e3c', '#10ac65']
            : ['#927288', '#432c58', '#281738', '#1e102e', '#523055']
        }
      />
      <Text
        style={[
          ui.text,
          {
            fontSize: main
              ? Math.max(14, Math.min(34, 26 * size))
              : title.length === 1
                ? 25
                : Math.max(11, Math.min(18, 15 * size)),
            letterSpacing: main ? 2 : 0,
            textShadowColor: '#120819',
            textShadowRadius: 2,
            textShadowOffset: { width: 0, height: 2 },
          },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}
function Meter({ name, value }: { name: string; value: number }) {
  const { width, height } = useWindowDimensions();
  return (
    <View style={styles.meter}>
      <Text style={styles.small}>{name}</Text>
      <Text
        style={{
          color: '#fff0a9',
          fontSize: Math.min(32, Math.max(17, Math.min(height * 0.047, width * 0.05))),
          fontWeight: '900',
          fontVariant: ['tabular-nums'],
        }}
      >
        {value.toLocaleString()}
      </Text>
    </View>
  );
}
export function SlotMachine({ station, leave }: { station: Station; leave: () => void }) {
  const { balance, setBalance } = useCasino();
  const { cue } = useGameFeedback();
  const spec = slots[station.bank];
  const [s, set] = useState(() => initial('slot', balance, station.bank));
  const [previous, save] = useState<Round>();
  const [info, show] = useState(false);
  const [height, measure] = useState(0);
  const locked = useRef(false);
  const reduce = useReducedMotion();
  const onStop = useCallback(() => {
    locked.current = false;
    save(undefined);
    cue(s.net > 0 ? 'chip' : 'piece');
  }, [cue, s.net]);
  const rolling = !!previous;
  const empty = s.chips < rules.stakes[0],
    index = rules.stakes.indexOf(s.stake as (typeof rules.stakes)[number]);
  const disabled = rolling || !canStart(s) || info;
  function spin() {
    if (disabled || locked.current || !height) return;
    const result = play(s, 'Spin', Math.random);
    cue('chip');
    setBalance(result.chips);
    set(result);
    if (reduce) return;
    locked.current = true;
    save(s);
  }
  const wins = winningRuns(s);
  const payout = s.net + s.wager;
  const { width } = useWindowDimensions();
  const skinny = width < 530;
  const change = (i: number) => {
    if (!rolling) set({ ...s, stake: rules.stakes[i] });
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0b0716' }}>
      <View style={{ flex: 1, paddingHorizontal: '2%', paddingVertical: 4 }}>
        <Finish colors={['#100621', spec.paint, '#180926', '#0a0514', spec.paint, '#11071e']} />
        <View style={[ui.head, { height: '15%', minHeight: 46 }]}>
          <Key title={skinny ? '‹' : '‹  FLOOR'} label="Back to floor" go={leave} />
          <Marquee spec={spec} />
          <Meter name="PLAY CHIPS" value={previous ? previous.chips - s.stake : s.chips} />
        </View>
        <View style={{ flexDirection: 'row', flex: 1 }}>
          <View style={{ flex: 8.5 }}>
            <Cabinet spec={spec} />
            <View style={styles.window} onLayout={(e) => measure(e.nativeEvent.layout.height)}>
              <Finish horizontal colors={brass} />
              {height > 0 &&
                Array.from({ length: spec.width }, (_, i) => (
                  <Drum
                    key={i + String(rolling)}
                    onStop={onStop}
                    height={height}
                    spec={spec}
                    col={i}
                    values={s.numbers}
                    previous={previous?.numbers ?? []}
                    rolling={rolling}
                    winning={wins.map((length) => length > i)}
                  />
                ))}
              <Glass lines={spec.lines} />
              {info && (
                <ScrollView
                  style={[StyleSheet.absoluteFill, { backgroundColor: '#10081cf7' }]}
                  contentContainerStyle={{
                    padding: 12,
                    gap: 9,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexGrow: 1,
                  }}
                >
                  <Text style={ui.title}>
                    {spec.name} · Machine {station.number}
                  </Text>
                  <View style={ui.row}>
                    {spec.icons.map((face) => (
                      <View key={face} style={{ width: skinny ? 33 : 54, aspectRatio: 1 }}>
                        <SymbolArt face={face} />
                      </View>
                    ))}
                  </View>
                  <Text style={ui.text}>
                    Match from the left. The longest run on each active row pays.
                    {spec.icons[0] === 'wild' ? ' Lotus substitutes for any symbol.' : ''}
                  </Text>
                  <Text style={ui.title}>
                    {[2, 3, 4, 5]
                      .slice(0, spec.width - 1)
                      .map((n) => n + ' alike   ' + lineReturns[n] + '×')
                      .join('     ')}
                  </Text>
                  <Text style={ui.sub}>Returns include the bet. Play chips have no cash value.</Text>
                </ScrollView>
              )}
            </View>
          </View>
          <Lever disabled={disabled} onSpin={spin} reduce={reduce} />
        </View>
        <View style={{ minHeight: 26, height: '6%', justifyContent: 'center' }}>
          <Text
            accessibilityLiveRegion="polite"
            style={[ui.text, { color: payout > 0 ? '#fff57e' : '#ffe1af', fontSize: skinny ? 12 : 15 }]}
          >
            {spec.lines === 3 ? 'ALL 3 ROWS' : 'CENTER ROW'} ◆{' '}
            {rolling
              ? 'Spinning…'
              : !canStart(s)
                ? empty
                  ? 'Start a new practice stack'
                  : 'Lower your bet'
                : payout > 0
                  ? 'Won ' + payout + ' chips   ·   ' + payout / s.wager + '×'
                  : s.message || 'Pull the handle or press Spin'}
          </Text>
        </View>
        <View
          style={[ui.head, { height: '15%', minHeight: 48, gap: skinny ? 2 : 9, justifyContent: 'space-evenly' }]}
        >
          <Key
            title={info ? 'CLOSE' : skinny ? 'ⓘ' : 'PAYS'}
            label={info ? 'Close payouts' : 'Payouts'}
            go={() => show(!info)}
            disabled={rolling}
          />
          <Key title="−" label="Lower bet" disabled={index === 0 || rolling} go={() => change(index - 1)} />
          <Meter name="BET" value={s.stake} />
          <Key
            title="+"
            label="Raise bet"
            disabled={rolling || index === rules.stakes.length - 1 || s.chips < rules.stakes[index + 1]}
            go={() => change(index + 1)}
          />
          <Meter name="WIN" value={rolling ? 0 : payout} />
          {empty && !rolling ? (
            <Key
              title="REFILL"
              label="New practice stack"
              go={() => {
                setBalance(rules.start);
                set(initial('slot', rules.start, station.bank));
              }}
              main
            />
          ) : (
            <Key main title="SPIN" disabled={disabled} go={spin} />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  window: {
    position: 'absolute',
    top: '7%',
    bottom: '7%',
    left: '5%',
    right: '5%',
    overflow: 'hidden',
    borderRadius: 12,
    flexDirection: 'row',
    gap: 5,
    backgroundColor: '#f7c054',
  },
  key: {
    minWidth: 44,
    minHeight: 44,
    height: '84%',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.6,
    borderColor: '#ffdc8d',
    paddingHorizontal: '1.7%',
    borderRadius: 13,
    overflow: 'hidden',
  },
  small: { color: '#fdc16a', fontWeight: '800', fontSize: 10, letterSpacing: 0.8, textAlign: 'center' },
  meter: {
    width: '17%',
    minWidth: 54,
    backgroundColor: '#090514',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1.4,
    borderColor: '#ce9348',
    height: '85%',
  },
});
