import { useRef, useEffect } from 'react';
import { Animated, Platform, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop, Text as Label } from 'react-native-svg';
import { serif, ui } from './controls';
import { brass, Gradient, Finish } from './Finish';
import { useGameFeedback } from '../components/GameFeedback';
import { cardName, twentyOne, type Round } from './round';

export function Felt({ color }: { color: string }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 1200 580" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="felt" cx="50%" cy="42%" rx="68%" ry="74%">
            <Stop offset="0" stopColor={color} />
            <Stop offset="1" stopColor="#04121d" />
          </RadialGradient>
          <Gradient id="inlay" colors={brass} />
          <Gradient id="leather" colors={['#100916', '#5e2e31', '#331521', '#200e16', '#814332', '#1a0d1a']} />
        </Defs>
        <Rect width={1200} height={580} fill="#140b17" />
        <Rect
          x={-80}
          y={40}
          width={1360}
          height={475}
          rx={201}
          fill="url(#leather)"
          stroke="url(#inlay)"
          strokeWidth={4}
        />
        <Rect
          x={-53}
          y={54}
          width={1306}
          height={440}
          rx={182}
          fill="url(#felt)"
          stroke="url(#inlay)"
          strokeWidth={5}
        />
        <Rect
          x={-37}
          y={66}
          width={1274}
          height={416}
          rx={177}
          fill="none"
          stroke="#ffda90"
          opacity=".64"
          strokeWidth={1.4}
        />
        <G opacity=".18" stroke="#ffe392" fill="none">
          <Ellipse cx={600} cy={266} rx={452} ry={198} strokeWidth={2} />
          <Ellipse cx={600} cy={266} rx={438} ry={190} strokeDasharray="3 6" strokeWidth={3} />
          {Array.from({ length: 24 }, (_, i) => (
            <Ellipse key={i} cx={600} cy={266} rx={51} ry={166} transform={'rotate(' + i * 7.5 + ' 600 266)'} />
          ))}
        </G>
        {[0, 1].map((i) => (
          <G key={i} transform={i ? 'translate(1200 0) scale(-1 1)' : 'translate(0 0)'}>
            {['♠', '♥', '♣', '♦'].map((s, k) => (
              <G
                key={s}
                transform={'translate(' + (80 + Math.abs(1.5 - k) * 16) + ' ' + (157 + k * 73) + ')'}
                opacity=".54"
              >
                <Path d="M0 -36L26 0L0 36L-26 0Z" stroke="#e6c78b" fill="none" />
                <Label x={0} y={10} fill="#f4d59d" fontSize={30} textAnchor="middle">
                  {s}
                </Label>
              </G>
            ))}
          </G>
        ))}
      </Svg>
    </View>
  );
}
export function Chip({
  n,
  idx,
  size,
  selected,
  disabled,
  press,
}: {
  n: number;
  idx: number;
  size: number;
  selected: boolean;
  disabled: boolean;
  press: () => void;
}) {
  const color = ['#b31c37', '#2457ba', '#047866', '#682583'][idx];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={n + ' chips'}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={press}
      style={({ pressed }) => ({
        width: size,
        height: size,
        opacity: disabled ? 0.45 : 1,
        transform: [{ translateY: pressed ? 1 : selected ? -4 : 0 }],
      })}
    >
      <Svg width="100%" height="100%" viewBox="0 0 70 70">
        <Circle cx={35} cy={38} r={31} fill="#0a0812" />
        <Circle
          cx={35}
          cy={33}
          r={31}
          fill={color}
          stroke={selected ? '#ffe066' : '#a57751'}
          strokeWidth={selected ? 4 : 1}
        />
        <Circle cx={35} cy={33} r={26} fill="none" stroke="#fff2cb" strokeWidth={8} strokeDasharray="8.17 8.17" />
        <Circle cx={35} cy={33} r={20} fill="#180f25" stroke="#ffe29e" strokeWidth={1.5} />
        <Label x={35} y={40} fontSize={21} fill="white" fontWeight="bold" textAnchor="middle">
          {n}
        </Label>
        {selected && <Path d="M29 68L35 60L41 68Z" fill="#ffdf7b" />}
      </Svg>
    </Pressable>
  );
}
export function Die({ value, size, turn }: { value: number; size: number; turn: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        transform: [{ rotate: turn + 'deg' }],
        borderRadius: size * 0.17,
        overflow: 'hidden',
        borderColor: '#ffd597',
        borderWidth: 2,
        backgroundColor: '#b50019',
      }}
    >
      <Finish colors={['#ff7162', '#d61033', '#710522']} />
      <View style={StyleSheet.absoluteFill} accessible accessibilityLabel={'Die showing ' + value}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          <Rect x={5} y={5} width={90} height={87} rx={13} stroke="#ffcea2" strokeWidth={1} fill="none" />
          {[
            [50, 50],
            [24, 24],
            [76, 76],
            [24, 76],
            [76, 24],
            [24, 50],
            [76, 50],
          ].map(
            ([x, y], i) =>
              (i === 0 ? value % 2 === 1 : i < 3 ? value > 1 : i < 5 ? value > 3 : value === 6) && (
                <G key={i}>
                  <Circle cx={x} cy={y} r={9} fill="#63031a" />
                  <Circle cx={x} cy={y + 1.5} r={8} fill="#fff7d5" />
                </G>
              ),
          )}
        </Svg>
      </View>
    </View>
  );
}
function Face({ c, w, hidden, mark }: { c: number; w: number; hidden: boolean; mark?: string }) {
  const h = w * 1.32;
  const name = cardName(c),
    suit = name.slice(-1),
    rank = name.slice(0, -1);
  const ink = c >= 13 && c < 39 ? '#b31338' : '#151126';
  return (
    <View
      accessibilityLabel={hidden ? 'Face down' : name}
      style={{
        width: w,
        height: h,
        borderWidth: mark ? 3 : 1.5,
        borderColor: mark ? '#ffbf29' : '#ffedce',
        backgroundColor: hidden ? '#491333' : '#fffaea',
        borderRadius: w * 0.085,
        overflow: 'hidden',
        boxShadow: '0px 4px 6px #09041165',
      }}
    >
      {hidden ? (
        <Svg width="100%" height="100%" viewBox="0 0 74 100">
          <Rect x={4} y={4} width={66} height={92} rx={4} fill="#671532" stroke="#ffda9e" />
          {Array.from({ length: 12 }, (_, i) => (
            <Ellipse
              key={i}
              cx={37}
              cy={50}
              rx={10}
              ry={29}
              transform={'rotate(' + 15 * i + ' 37 50)'}
              fill="none"
              stroke="#e2a259"
              strokeWidth={0.8}
            />
          ))}
          <Circle cx={37} cy={50} r={13} fill="#370f2e" stroke="#ffda9e" />
          <Label x={37} y={57} fontFamily={serif} textAnchor="middle" fontSize={21} fill="#ffda9e">
            S
          </Label>
        </Svg>
      ) : (
        <>
          {[0, 1].map((i) => (
            <View
              key={i}
              style={[
                StyleSheet.absoluteFill,
                { paddingLeft: w * 0.045, transform: [{ rotate: i ? '180deg' : '0deg' }] },
              ]}
            >
              <Text style={{ fontSize: w * 0.265, lineHeight: w * 0.29, fontWeight: '900', color: ink }}>
                {rank}
              </Text>
              <Text style={{ fontSize: w * 0.22, lineHeight: w * 0.22, color: ink }}>{suit}</Text>
            </View>
          ))}
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
            <Text style={{ fontSize: w * 0.57, color: ink }}>{suit}</Text>
          </View>
        </>
      )}
      {mark && (
        <Text
          style={{
            position: 'absolute',
            bottom: 0,
            width: '100%',
            textAlign: 'center',
            fontSize: Math.max(10, w * 0.16),
            fontWeight: 'bold',
            backgroundColor: '#ffcf59',
            color: '#301322',
          }}
        >
          {mark}
        </Text>
      )}
    </View>
  );
}
function DealtCard({ card, index, animate }: { card: React.ReactNode; index: number; animate: boolean }) {
  const t = useRef(new Animated.Value(animate ? 0 : 1)).current;
  useEffect(() => {
    if (!animate) {
      t.setValue(1);
      return;
    }
    const animation = Animated.timing(t, {
      toValue: 1,
      delay: index * 42,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [t, animate, index]);
  return (
    <Animated.View
      style={{
        opacity: t,
        transform: [
          { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [-45, 0] }) },
          { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '0deg'] }) },
        ],
      }}
    >
      {card}
    </Animated.View>
  );
}

export function Cards({
  reduce,
  s,
  pick,
  space,
  width,
}: {
  reduce: boolean;
  s: Round;
  pick: (n: number) => void;
  space: number;
  width: number;
}) {
  const { skipDeal } = useGameFeedback();
  const done = s.phase === 'done',
    pai = s.id === 'pai',
    video = s.id === 'video',
    baccarat = s.id === 'baccarat';
  if (!s.hand.length) {
    const w = Math.max(49, Math.min(122, space * 0.37, width * 0.17));
    return (
      <View style={{ alignItems: 'center', gap: 12 }}>
        <Text style={[ui.title, { letterSpacing: 6, fontSize: w * 0.23 }]}>SOLTINI</Text>
        <View style={[ui.row, { gap: 0, paddingBottom: w * 0.11 }]}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={{
                marginLeft: i ? -w * 0.44 : 0,
                transform: [{ translateY: i === 1 ? 0 : w * 0.1 }, { rotate: (i - 1) * 17 + 'deg' }],
              }}
            >
              <Face c={0} w={w} hidden />
            </View>
          ))}
        </View>
      </View>
    );
  }
  const rows = video ? 1 : s.board.length ? 3 : 2;
  const wide = rows === 3 && width > 640 && space < 330;
  const w = Math.max(
    44,
    Math.min(
      video ? 140 : 113,
      (space - 10) / (wide ? 2 : rows) / 1.48,
      (width - 100) / Math.max(s.hand.length, s.dealer.length, s.board.length, 1) - 5,
    ),
  );
  function hand(cards: number[], label: string, mine = false) {
    if (!cards.length) return null;
    const select = mine && !done && (video || pai);
    return (
      <View style={[ui.row, { gap: 4, flexWrap: 'nowrap' }]}>
        <Text style={[ui.text, { fontSize: 13, minWidth: 52 }]}>{label}</Text>
        {cards.map((c, i) => {
          const hidden = !mine && !done && label !== 'Board' && (i !== 0 || !['blackjack', 'stud'].includes(s.id));
          const mark = (pai && done && i < 2) || (mine && s.selected.includes(c));
          const card = (
            <DealtCard
              animate={!reduce && !skipDeal}
              index={i}
              card={<Face c={c} w={w} hidden={hidden} mark={mark ? (pai ? 'LOW' : 'HELD') : undefined} />}
            />
          );
          return select ? (
            <Pressable
              key={c}
              accessibilityRole="button"
              accessibilityLabel={cardName(c)}
              accessibilityState={{ selected: mark }}
              onPress={() => pick(c)}
            >
              {card}
            </Pressable>
          ) : (
            <View key={c}>{card}</View>
          );
        })}
      </View>
    );
  }
  const dealer = hand(s.dealer, baccarat ? 'Banker' : 'Dealer');
  const me = hand(s.hand, baccarat ? 'Player' : s.id === 'blackjack' ? 'You · ' + twentyOne(s.hand) : 'You', true);
  return (
    <View style={{ alignItems: 'center', gap: 9 }}>
      {wide ? (
        <View style={[ui.row, { gap: 36 }]}>
          {dealer}
          {me}
        </View>
      ) : (
        dealer
      )}
      {hand(s.board, 'Board')}
      {!wide && me}
    </View>
  );
}
