import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { CardDragGesture } from '../CardDragGesture';
import { useGameFeedback } from '../GameFeedback';
import { Cube, Cover } from './Die';
import { AnimatedDie } from '../AnimatedDie';
import { HZ, cupCenter, cupHeight, cupOffset, cupWidth, dieSize, rattle, readyDie, shake, simulateThrow,
  type Chamber, type Launch, type Point, type Shake, type Toss } from './physics';

type Tray = { width: number; height: number; left: number; top: number };
type Held = { center: Point; die: Chamber };
type Control = { holding: boolean; bounds: Tray; reduced: boolean; lift: (sample?: Held) => void };
const TrayContext = createContext<Control | null>(null);

function local(p: Point, bounds: Tray) {
  return { x: p.x - bounds.left, y: p.y - bounds.top };
}

export type RollStyle = Launch | 'instant' | 'computer';

type Props = {
  face?: number;
  rolling: boolean;
  enabled: boolean;
  onRoll: (style: RollStyle) => void;
};

export function DiceCup({ face, rolling, enabled, onRoll }: Props) {
  const tray = useContext(TrayContext)!;
  const { width, height } = tray.bounds;
  const [auto, setAuto] = useState(false);
  const last = useRef<{ sample: Shake; time: number } | undefined>(undefined);
  const held = useRef<Held | undefined>(undefined);
  const request = useRef<number | undefined>(undefined);
  const contact = useRef<Point | undefined>(undefined);
  const started = useRef(0);
  const cancel = useCallback(() => {
    if (request.current !== undefined) cancelAnimationFrame(request.current);
    request.current = undefined;
    last.current = undefined;
    held.current = undefined;
    contact.current = undefined;
    tray.lift();
  }, [tray.lift]);
  useFocusEffect(useCallback(() => cancel, [cancel]));
  useEffect(() => { if (!enabled) cancel(); }, [enabled, cancel]);

  function roll(sample: Shake, die: Chamber) {
    if (!enabled) return;
    cancel();
    onRoll(result => simulateThrow(width, height, sample, tray.reduced, die, result));
  }

  function tap() {
    const { x, y } = contact.current ?? { x: width * .66, y: height * .81 };
    contact.current = undefined;
    roll({ x, y, vx: .5 - x/width, vy: .5 - y/height, speed: 840 }, readyDie(face ?? 5));
  }

  const latestRoll = useRef(onRoll);
  latestRoll.current = onRoll;
  useFocusEffect(useCallback(() => {
    if (!auto || !enabled || tray.holding) return;
    const timer = setTimeout(() => {
      if (!last.current) latestRoll.current('instant');
    }, 650);
    return () => clearTimeout(timer);
  }, [enabled, auto, tray.holding]));

  function release() {
    const entry = last.current;
    if (!entry || !held.current) return;
    const decay = Math.exp(-Math.max(0, performance.now() - entry.time - 60)/220);
    roll({ ...entry.sample, ...held.current.center, speed: entry.sample.speed * decay }, held.current.die);
  }

  function drag(p: Point, start: Point) {
    const now = performance.now();
    const prev = last.current ?? { time: started.current, sample: {
      ...local(start, tray.bounds), vx: 0, vy: 0, speed: 0,
    } };
    last.current = { sample: shake(prev.sample, local(p, tray.bounds), now-prev.time), time: now };
    if (request.current !== undefined) return;

    // Keep integrating between pointer events, even when the player pauses.
    let previous = prev.sample;
    let time = now - 16;
    let die = readyDie(face ?? 5);
    function tick() {
      if (!last.current) return;
      const current = last.current.sample;
      const size = dieSize(width, height);
      const stamp = performance.now();
      if (!tray.reduced) die = rattle(die,
        (current.x - previous.x)/size, (current.y - previous.y)/size, (stamp-time)/1000);
      previous = current;
      time = stamp;
      held.current = { center: cupCenter(width, height, current), die };
      tray.lift(held.current);
      request.current = requestAnimationFrame(tick);
    }
    tick();
  }

  return <View style={styles.controls}>
    <View style={styles.result} accessible accessibilityLiveRegion="polite"
      accessibilityLabel={rolling ? 'Rolling' : face ? `Rolled ${face}` : 'No roll yet'}>
      <Text style={styles.number}>{rolling ? '···' : face ?? '–'}</Text>
    </View>
    <CardDragGesture enabled={enabled} onTap={tap} onPointerTap={tap}
      onContact={(down, start) => {
        if (!down) return;
        started.current = performance.now();
        contact.current = start && local(start, tray.bounds);
      }}
      onDrag={drag} onEnd={point => point ? release() : cancel()}>
      <Pressable accessibilityRole="button" accessibilityLabel="Roll dice" disabled={!enabled}
        accessibilityHint="Tap to roll or shake the cup and release. Faster shakes tumble longer."
        onPress={tap} style={[styles.button, tray.holding && styles.hidden]}>
        <View style={{ marginTop: 12 }}>
          <AnimatedDie face={face ?? 5} rolling={rolling && !tray.reduced} size={30} />
        </View>
        <Cover />
      </Pressable>
    </CardDragGesture>
    <View style={styles.actions}>
      <Pressable accessibilityRole="button" accessibilityLabel="Roll" accessibilityHint="Roll once without animation"
        disabled={!enabled || tray.holding} onPress={() => onRoll('instant')}
        style={({ pressed }) => [styles.quick, (!enabled || tray.holding || pressed) && styles.dim]}>
        <Text style={styles.quickLabel}>Roll</Text>
      </Pressable>
      <Pressable accessibilityRole="switch" accessibilityLabel="Auto roll" accessibilityState={{ checked: auto }}
        onPress={() => setAuto(value => !value)} style={[styles.auto, auto && styles.autoOn]}>
        <Text style={styles.autoLabel}>Auto</Text>
        <View style={[styles.track, auto && styles.trackOn]}><View style={styles.thumb} /></View>
      </Pressable>
    </View>
  </View>;
}

function Shaker({ held, size }: { held: Held; size: number }) {
  const { center, die } = held;
  return <View testID="dice-cup-held" style={{ position: 'absolute', width: cupWidth*size, height: cupHeight*size,
    left: center.x - cupWidth*size/2, top: center.y - cupHeight*size/2 }}>
    <View style={{ position: 'absolute', left: (cupWidth/2 + die.x - .5)*size,
      top: (cupHeight/2 + cupOffset + die.y - .5)*size }}>
      <Cube axes={die.axes} values={die.values} size={size} />
    </View>
    <Cover />
  </View>;
}

function Flight({ toss, face }: { toss: Toss; face: number }) {
  const [index, setIndex] = useState(0);
  const values = toss.values;
  const { cue } = useGameFeedback();
  useEffect(() => {
    const start = performance.now();
    let last = 0, lastSound = 0, request: number;
    function tick() {
      const elapsed = performance.now() - start;
      const next = Math.min(toss.frames.length - 1, Math.floor(elapsed * HZ / 1000));
      while (last < next) {
        if (toss.frames[++last].impact > 6 && elapsed - lastSound > 135) {
          cue('piece');
          lastSound = elapsed;
        }
      }
      setIndex(next);
      if (next < toss.frames.length - 1) request = requestAnimationFrame(tick);
    }
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [toss, cue]);
  const pose = toss.frames[index];
  const scale = 1 + Math.min(.18, pose.height / toss.size * .16);
  const done = index === toss.frames.length-1;
  const size = toss.size;
  const lift = index / (HZ * .16);
  const origin = toss.cup ?? toss.frames[0];
  return <View style={{ position: 'absolute', left: `${pose.x/toss.width*100}%`,
    top: `${pose.y/toss.height*100}%`, marginLeft: -size/2, marginTop: -size/2 }}
    accessible accessibilityLiveRegion="polite" accessibilityLabel={done ? `Dice shows ${face}` : 'Dice rolling'}>
    <View style={{ position: 'absolute', top: size*.25 + pose.height*.26, width: size, height: size*.84,
      borderRadius: size/2, backgroundColor: '#0a0826', opacity: .37/scale }} />
    <View style={{ transform: [{ scale }] }}>
      <Cube size={size} values={values} axes={pose.axes} />
    </View>
    {!toss.reduced && lift < 1 && <View style={{ position: 'absolute', width: size*cupWidth, height: size*cupHeight,
      left: origin.x - pose.x - size*(cupWidth-1)/2, top: origin.y - pose.y - size*((cupHeight-1)/2 + lift),
      opacity: 1-lift, transform: [{ rotate: (lift * .36)+'rad' }] }}>
      <Cover />
    </View>}
  </View>;
}

export function DiceTray({ children, toss, face }: { children: ReactNode; toss?: Toss; face?: number }) {
  const host = useRef<ComponentRef<typeof View>>(null);
  const [bounds, setBounds] = useState<Tray>({ width: 320, height: 400, left: 0, top: 0 });
  const [held, lift] = useState<Held>();
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => listener.remove();
  }, []);
  const holding = !!held;
  const control = useMemo(() => ({ bounds, reduced, lift, holding }), [bounds, reduced, holding]);
  return <TrayContext.Provider value={control}>
    <View ref={host} collapsable={false} style={styles.host} onLayout={() =>
      host.current?.measureInWindow((left,top,width,height) => {
        if (width && height) setBounds({ width, height, left, top });
      })}>
      {children}
      {(held || toss) && <View style={styles.tray} pointerEvents={held ? 'none' : 'auto'} testID="dice-tray">
        <View style={styles.wall}><View style={styles.lip} /></View>
        {held && <Shaker held={held} size={dieSize(bounds.width, bounds.height)} />}
        {toss && face && <Flight toss={toss} face={face} />}
      </View>}
    </View>
  </TrayContext.Provider>;
}

const styles = StyleSheet.create({
  host: { flex: 1 },
  hidden: { opacity: 0 },
  tray: { ...StyleSheet.absoluteFill, backgroundColor: '#100e36a8', zIndex: 20, overflow: 'hidden' },
  wall: { ...StyleSheet.absoluteFill, borderWidth: 6, borderColor: '#935225', borderRadius: 22 },
  lip: { flex: 1, borderRadius: 16, borderColor: '#ffce72', borderWidth: 2 },
  controls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16 },
  button: { width: 70, height: 90, alignItems: 'center', justifyContent: 'center' },
  result: { width: 54, height: 54, backgroundColor: '#241d53', borderRadius: 27,
    borderColor: '#ffce72', borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 27, fontWeight: '900', color: '#fff1ac' },
  actions: { gap: 5 },
  quick: { minHeight: 44, backgroundColor: '#ffce72', borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { color: '#241d53', fontSize: 16, fontWeight: '900' },
  dim: { opacity: .5 },
  auto: { width: 64, minHeight: 46, gap: 3, paddingVertical: 4, backgroundColor: '#30276d',
    borderColor: '#8379cd', borderWidth: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  autoOn: { borderColor: '#ffce72' },
  autoLabel: { color: '#fff', fontWeight: '800', fontSize: 13 },
  track: { width: 34, height: 17, padding: 2, borderRadius: 9, backgroundColor: '#70689c' },
  trackOn: { backgroundColor: '#efa021', alignItems: 'flex-end' },
  thumb: { width: 13, height: 13, borderRadius: 7, backgroundColor: '#fff' },
});
