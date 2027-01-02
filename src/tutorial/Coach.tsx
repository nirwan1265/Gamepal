// What a tutorial looks like: the guide's words, a ring round the thing to press, and a hand
// that shows how. It lies over the whole app and lets every touch through, except on its buttons.
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { LiveModel } from '../character/Stage';
import { tableCast } from '../character/tableCast';
import { dusk } from '../lounge/Dusk';
import type { Hand, Step } from './lessons';
import { measure, type Box } from './targets';
import { useTutorial } from './TutorialProvider';

const guide = tableCast.find((p) => p.id === 'Dolma')!;
/** A computer with a mouse gets the keyboard words. */
const keyboard = Platform.OS === 'web' && typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: fine)').matches;

export function Coach() {
  const { step, progress, did, skip } = useTutorial();
  const box = useBox(step?.at);
  if (!step) return null;
  const words = (keyboard && step.keys) || step.say;
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 1000 }]}>
      {step.next ? (
        <Talk words={words} next={step.next} press={() => did('next')} skip={progress.at === 0 ? skip : undefined} />
      ) : (
        <>
          {box && <Pointer key={step.id} box={box} hand={step.hand ?? 'tap'} />}
          <Words step={step} words={words} progress={progress} skip={skip} />
        </>
      )}
    </View>
  );
}

/** Follow a target around the screen while a step is about it. */
function useBox(name?: string) {
  const [box, setBox] = useState<Box>();
  const { width, height } = useWindowDimensions();
  useEffect(() => {
    setBox(undefined);
    if (!name) return;
    if (name === 'view') return setBox({ x: width * 0.3, y: height * 0.38, width: width * 0.4, height: height * 0.24 });
    let live = true;
    const look = () =>
      measure(name, (b) => live && setBox((was) => (was && b && Math.abs(was.x - b.x) + Math.abs(was.y - b.y) + Math.abs(was.width - b.width) < 1 ? was : b)));
    look();
    const timer = setInterval(look, 80);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [name, width, height]);
  return box;
}

/** The big card for the first and the last words, with the guide herself. */
function Talk({ words, next, press, skip }: { words: string; next: string; press: () => void; skip?: () => void }) {
  const { width, height } = useWindowDimensions();
  const wide = width > height;
  const spin = useRef(0);
  return (
    <View accessibilityViewIsModal style={s.shade}>
      <View style={[s.card, wide && { flexDirection: 'row' }]}>
        <View style={[s.stage, wide ? { width: 170, height: Math.min(220, height - 60) } : { width: 190, height: 200 }]}>
          <LiveModel look={guide.look} focus="Face" spin={spin} />
        </View>
        <View style={{ flexShrink: 1, gap: 12 }}>
          <Text style={s.name}>Dolma</Text>
          <Text accessibilityLiveRegion="polite" style={s.big}>{words}</Text>
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            <Pressable accessibilityRole="button" onPress={press} style={({ pressed }) => [s.next, pressed && s.down]}>
              <Text style={s.nextText}>{next}</Text>
            </Pressable>
            {skip && (
              <Pressable accessibilityRole="button" accessibilityLabel="Skip the tutorial" onPress={skip} style={({ pressed }) => [s.later, pressed && s.down]}>
                <Text style={s.laterText}>Skip</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

function Words({ step, words, progress, skip }: { step: Step; words: string; progress: { at: number; of: number }; skip: () => void }) {
  const { width, height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  // Beside a window in the middle when there is space, and under it on an upright phone.
  const aside = (width - 440) / 2 - inset.left - 18;
  const spot = step.spot === 'side' ? (aside > 150 ? 'side' : 'bottom') : (step.spot ?? 'left');
  const room = spot === 'side' ? Math.min(aside, 260) : Math.min(width - 24, 372);
  const place =
    spot === 'bottom'
      ? { bottom: inset.bottom + 10, left: (width - room) / 2 }
      : { top: inset.top + (spot === 'top' ? 6 : 68), left: spot === 'left' || spot === 'side' ? inset.left + 10 : (width - room) / 2 };
  return (
    <View pointerEvents="box-none" style={[s.words, { width: room }, place, height < 420 && { paddingVertical: 5 }, spot === 'side' && { flexDirection: 'column' }]}>
      <Image source={guide.image} style={s.face} />
      <View style={spot === 'side' ? { alignSelf: 'stretch', gap: 5 } : { flex: 1, gap: 5 }}>
        <Text accessibilityLiveRegion="polite" style={s.say}>{words}</Text>
        <View style={s.track}>
          <View style={[s.fill, { width: `${(100 * progress.at) / (progress.of - 1)}%` }]} />
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Skip the tutorial" hitSlop={6} onPress={skip} style={({ pressed }) => [s.skip, pressed && s.down]}>
        <Text style={s.laterText}>Skip</Text>
      </Pressable>
    </View>
  );
}

/** The glowing ring, and the hand doing what the player should do. */
function Pointer({ box, hand }: { box: Box; hand: Hand }) {
  const [clock] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let live = true;
    const loop = Animated.loop(Animated.timing(clock, { toValue: 1, duration: hand === 'tap' ? 1100 : 1700, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((still) => live && !still && loop.start());
    return () => {
      live = false;
      loop.stop();
    };
  }, [clock, hand]);
  const move = (at: number[], x: number[]) => clock.interpolate({ inputRange: at, outputRange: x });
  const slide = hand === 'slide',
    pad = slide ? 0 : 7;
  const ring = { left: box.x - pad, top: box.y - pad, width: box.width + 2 * pad, height: box.height + 2 * pad };
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  // The fingertip is at the top of the drawing, a little left of the middle.
  const reach = hand === 'push' ? box.height * 0.2 : box.height * 0.42;
  const path = slide
    ? [{ translateX: move([0, 0.15, 0.75, 1], [-box.width * 0.4, -box.width * 0.4, box.width * 0.4, box.width * 0.4]) }]
    : hand === 'tap'
      ? [{ translateY: move([0, 0.35, 0.5, 1], [15, 15, 0, 15]) }, { scale: move([0, 0.4, 0.5, 0.62, 1], [1, 1, 0.88, 1, 1]) }]
      : [{ translateY: move([0, 0.2, 0.55, 0.85, 1], [0, 0, -reach, -reach, 0]) }];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {!slide && (
        <>
          <View style={[s.ring, ring]} />
          <Animated.View style={[s.ring, s.echo, ring, { opacity: move([0, 0.45, 1], [0, 0.9, 0]), transform: [{ scale: move([0, 0.45, 1], [1, 1, 1.35]) }] }]} />
        </>
      )}
      <Animated.View style={{ position: 'absolute', left: middle.x - 17, top: middle.y - 4, opacity: slide ? move([0, 0.12, 0.85, 1], [0, 1, 1, 0]) : 1, transform: path }}>
        <Svg width={46} height={54} viewBox="0 0 46 54">
          <Path
            d="M17 4Q21 4 21 8V22L24 21Q27 20 28 23L31 22Q34 21 35 24L37 24Q41 24 41 29V37Q41 50 29 50H24Q17 50 13 43L5 31Q3 27 7 26Q10 25 13 29V8Q13 4 17 4Z"
            fill="#FFF9ED"
            stroke="#191838"
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          <Path d="M21 22V30M28 24V31M35 25V31" stroke="#191838" strokeWidth={2} strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  shade: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: '#100C2D99', padding: 12 },
  card: { maxWidth: 560, gap: 16, padding: 14, alignItems: 'center', borderRadius: 24, borderWidth: 2, borderColor: dusk.gold, backgroundColor: dusk.ink },
  stage: { borderRadius: 18, overflow: 'hidden', backgroundColor: '#7a4a5e' },
  name: { fontFamily: 'Lilita', fontSize: 24, color: dusk.gold },
  big: { fontSize: 17, lineHeight: 24, fontWeight: '600', color: dusk.paper },
  next: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 15, backgroundColor: dusk.gold, borderBottomWidth: 4, borderColor: '#DF9124' },
  nextText: { fontFamily: 'Lilita', fontSize: 19, color: dusk.ink },
  later: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 15, backgroundColor: dusk.plum },
  laterText: { color: dusk.paper, fontWeight: '800', fontSize: 14 },
  words: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 9, padding: 8, borderRadius: 18, borderWidth: 2, borderColor: dusk.gold, backgroundColor: '#191838F2' },
  face: { width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: dusk.gold },
  say: { color: dusk.paper, fontSize: 15, lineHeight: 20, fontWeight: '700' },
  track: { height: 4, borderRadius: 2, backgroundColor: '#4A4282' },
  fill: { height: 4, borderRadius: 2, backgroundColor: dusk.gold },
  skip: { minHeight: 44, minWidth: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: dusk.plum },
  down: { transform: [{ scale: 0.94 }] },
  ring: { position: 'absolute', borderRadius: 999, borderWidth: 4, borderColor: dusk.gold, boxShadow: '0px 0px 14px #FFC552' },
  echo: { borderWidth: 3 },
});
