import { useWayBack } from '@/src/world/wayBack';
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Line, RadialGradient, Stop } from 'react-native-svg';
import { useGameFeedback } from '@/src/components/GameFeedback';
import {
  colours,
  distance,
  groupFor,
  legal,
  ink,
  place,
  pockets,
  rack,
  rules,
  settle,
  target,
  type Ball,
  type Point,
  type Frame,
  type Stroke,
} from '@/src/games/cue/frame';
import { angleTo, plan, positionWhite, preview, trace, type Skill } from '@/src/games/cue/aim';
import { grabCue } from '@/src/games/cue/pull';
import { Shot } from '@/src/games/cue/physics';
import { Cloth, viewW, viewH, type VisibleBall } from '@/src/rosie/Cloth';
import { Pad } from '@/src/rosie/Pad';
import { brass, Button, cream, dark, Panel, ui } from '@/src/rosie/controls';

const centre = { x: 0, y: 0 };
const clamp = (x: number) => Math.max(0, Math.min(1, x));
function Tip({ spin, size }: { spin: Point; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="-55 -55 110 110">
      <Defs>
        <RadialGradient id="white" cx="38%" cy="30%" rx="72%" ry="72%">
          <Stop stopColor="white" />
          <Stop offset=".67" stopColor="#f4eee1" />
          <Stop offset="1" stopColor="#9b8475" />
        </RadialGradient>
      </Defs>
      <Circle r={50} fill="url(#white)" />
      <Circle r={38} fill="none" stroke="#c1ae91" strokeDasharray="3 2" />
      <Line x1={-48} x2={48} stroke="#a69787" />
      <Line y1={-48} y2={48} stroke="#a69787" />
      <Circle cx={spin.x * 38} cy={spin.y * 38} r={8} fill="#c42d42" stroke="white" strokeWidth={1.7} />
    </Svg>
  );
}
function Remaining({ frame, seat }: { frame: Frame; seat: number }) {
  const group = groupFor(frame, seat);
  const reds = frame.balls.filter((b) => b.id >= 8).length;
  if (frame.game === 'snooker')
    return <Text style={s.remaining}>{seat === 0 ? reds + ' reds' : 'Shot ' + (frame.shots + 1)}</Text>;
  if (!group) return null;
  const left = frame.balls.filter((b) => (group === 'Solids' ? b.id > 0 && b.id < 8 : b.id > 8));
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {(left.length ? left : [{ id: 8 }]).map(({ id }) => (
        <View key={id} style={[s.counter, { backgroundColor: ink('pool', id) }]}>
          <Text style={s.counterText}>{id}</Text>
        </View>
      ))}
    </View>
  );
}
function initial(f: Frame) {
  const guide = plan(f, 'Hard');
  const b = trace(f, guide.angle).hit;
  const angle = f.shots && b ? angleTo(f.balls.find((q) => !q.id)!, b) : guide.angle;
  return { angle, power: f.shots ? 0.55 : 0.94, spin: centre };
}
type Menu = 'setup' | 'pause' | 'spin' | 'help';
export default function CueGame() {
  const { game: query, table } = useLocalSearchParams<{ game?: string; table?: string }>();
  const game = query === 'snooker' ? 'snooker' : 'pool';
  const title = rules[game].label,
    number = /^[1-5]$/.test(table ?? '') ? table : 1;
  const focused = useIsFocused(),
    { cue } = useGameFeedback();
  const [size, resize] = useState({ w: 740, h: 360 });
  const [f, setFrame] = useState(() => rack(game)),
    [stroke, setStroke] = useState<Stroke>(() => initial(f));
  const [solo, setSolo] = useState(true),
    [level, setLevel] = useState<Skill>('Medium');
  const [menu, setMenu] = useState<Menu | undefined>('setup'),
    [placing, setPlacing] = useState(false);
  const [busy, setBusy] = useState(false),
    [moving, update] = useState<VisibleBall[]>(),
    [draw, setDraw] = useState(0);
  const falling = useRef<{ b: Ball; start: number; hole: Point }[]>([]);
  const shot = useRef<Shot | undefined>(undefined),
    elapsed = useRef(0),
    locked = useRef(false);
  const slider = useRef(0);
  const previousPower = useRef(0);
  const [sliding, setSliding] = useState(false);
  const drag = useRef<ReturnType<typeof grabCue>>(undefined);
  const [pulling, setPulling] = useState(false);
  const ended = f.winner !== undefined,
    bot = solo && f.turn === 1 && !ended,
    enabled = !menu && !busy && !bot && !ended && focused;
  useEffect(() => {
    if (!enabled || placing) {
      drag.current = undefined;
      setPulling(false);
      setSliding(false);
    }
  }, [enabled, placing]);
  const active = focused && !menu && !ended;
  const name = (n: number) => (solo ? (n ? 'Computer' : 'You') : 'Player ' + (n + 1));
  const { goBack: leave } = useWayBack('/rosie', 'Rosie');
  function reset(next?: Menu) {
    const start = rack(game);
    shot.current = undefined;
    elapsed.current = 0;
    locked.current = false;
    update(undefined);
    setBusy(false);
    setPlacing(false);
    setDraw(0);
    setStroke(initial(start));
    setFrame(start);
    setMenu(next);
  }
  function launch(s: Stroke, released = false) {
    if (locked.current) return;
    locked.current = true;
    falling.current = [];
    shot.current = new Shot(f, s);
    elapsed.current = released ? 190 : 0;
    if (released) setDraw(1);
    setBusy(true);
  }
  useEffect(() => {
    if (!active || !bot || busy) return;
    const next = plan(f, level);
    setStroke(next);
    const timer = setTimeout(() => launch(next), 850);
    return () => clearTimeout(timer);
  }, [active, bot, busy, level, f]);
  useEffect(() => {
    if (!busy || !active) return;
    let handle = 0,
      last = 0;
    function tick(t: number) {
      const sim = shot.current;
      if (!sim) return;
      const dt = last ? Math.min(80, t - last) : 0;
      last = t;
      const before = elapsed.current;
      elapsed.current += dt;
      if (elapsed.current < 265) {
        setDraw(elapsed.current < 190 ? elapsed.current / 190 : 1 - (elapsed.current - 190) / 75);
      } else {
        if (before < 265) cue('piece');
        const pots = sim.result.potted.length,
          hit = sim.result.first,
          previous = sim.result.balls;
        const result = sim.advance((elapsed.current - Math.max(265, before)) / 1000);
        if (pots < result.potted.length) {
          cue('chip');
          for (const id of result.potted.slice(pots)) {
            const b = previous.find((q) => q.id === id)!;
            const hole = pockets.reduce((a, c) => (distance(b, a) < distance(b, c) ? a : c));
            falling.current.push({ b, start: t, hole });
          }
        } else if (!hit && result.first) cue('piece');
        falling.current = falling.current.filter((d) => t - d.start < 165);
        if (sim.done && !falling.current.length) {
          const settled = settle(f, result);
          const next =
            solo && settled.turn === 1 && settled.winner === undefined ? positionWhite(settled) : settled;
          shot.current = undefined;
          locked.current = false;
          setFrame(next);
          update(undefined);
          setDraw(0);
          setBusy(false);
          if (next.winner === undefined) setStroke(initial(next));
          return;
        }
        const drops = falling.current.map(({ b, hole, start }) => {
          const drop = (t - start) / 165;
          return { ...b, x: b.x + (hole.x - b.x) * drop, y: b.y + (hole.y - b.y) * drop, drop };
        });
        update([...result.balls.map((b) => ({ ...b })), ...drops]);
      }
      handle = requestAnimationFrame(tick);
    }
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [busy, active, f, cue, solo]);
  const scale = Math.max(0.01, Math.min((size.w - 146) / viewW, (size.h - 89) / viewH)),
    w = viewW * scale,
    h = viewH * scale;
  const cueBall = f.balls.find((b) => !b.id)!;
  const guide = ended || moving ? undefined : preview(f, stroke);
  const hit = guide?.hit;
  function point(p: Point, phase: 'start' | 'move' | 'cancel' | 'end') {
    if (phase === 'cancel') {
      if (drag.current) setStroke({ ...stroke, power: previousPower.current });
      drag.current = undefined;
      setPulling(false);
      return;
    }
    if (phase === 'start' && !placing) {
      drag.current = grabCue(
        p,
        { x: (cueBall.x + 50) * scale, y: (cueBall.y + 50) * scale },
        stroke.angle,
        scale,
      );
      if (drag.current) {
        previousPower.current = stroke.power;
        setPulling(true);
      }
    }
    if (drag.current) {
      const power = drag.current(p);
      const next = { ...stroke, power };
      if (phase === 'end') {
        drag.current = undefined;
        setPulling(false);
        if (power >= 0.035 && enabled && !placing) {
          setStroke(next);
          launch(next, true);
        } else setStroke({ ...stroke, power: previousPower.current });
      } else setStroke(next);
      return;
    }
    const q = { x: p.x / scale - 50, y: p.y / scale - 50 };
    if (placing) {
      setFrame(place(f, q));
      return;
    }
    if (Math.hypot(q.x - cueBall.x, q.y - cueBall.y) > 4)
      setStroke({ ...stroke, angle: angleTo(cueBall, q) });
  }
  function powerAt(p: Point, phase: 'start' | 'move' | 'cancel' | 'end') {
    if (phase === 'cancel' || placing) {
      setSliding(false);
      return;
    }
    if (phase === 'start') slider.current = p.y;
    const moved = Math.abs(p.y - slider.current) > 4;
    const next = { ...stroke, power: clamp(1 - p.y / height) };
    setStroke(next);
    setSliding(phase !== 'end' && moved);
    if (phase === 'end' && moved && next.power >= 0.035) launch(next, true);
  }
  function spinAt({ x, y }: Point) {
    const a = x - 72,
      b = y - 72,
      len = Math.max(50, Math.hypot(a, b));
    setStroke({ ...stroke, spin: { x: a / len, y: b / len } });
  }
  const height = Math.min(260, Math.max(56, size.h - 161));
  const status = ended
    ? 'Frame over'
    : busy
      ? 'In play'
      : bot
        ? 'Lining up'
        : placing
          ? game === 'snooker'
            ? 'Place in D'
            : f.shots
              ? 'Ball in hand'
              : 'Behind line'
          : target(f);
  const label = hit
    ? game === 'pool'
      ? '#' + hit.id
      : hit.id >= 8
        ? 'Red (1)'
        : colours[hit.id] + ' (' + hit.id + ')'
    : guide?.short
      ? 'Short'
      : 'Rail';
  const description =
    game === 'pool'
      ? 'Clear your group, then pocket the 8. The first clean pot after the break assigns groups. Hit your own ball first, then pot a ball or reach a rail. Fouls give ball in hand. An early or foul 8 loses, except on the break when it returns. No called pockets.'
      : 'Alternate reds (1) and colours (2–7). The first colour hit selects it. Colours return until clearance. After the last red and colour, clear yellow, green, brown, blue, pink and black. Fouls give 4–7 points. A scratch returns the white to the D. No free balls or miss calls.';
  return (
    <SafeAreaView style={ui.screen}>
      <View
        style={{ flex: 1, backgroundColor: '#15171d' }}
        onLayout={(e) => {
          const { width: w, height: h } = e.nativeEvent.layout;
          resize({ w, h });
        }}
      >
        <View style={s.hud}>
          <Button title="Ⅱ" label="Pause game" onPress={() => setMenu('pause')} />
          {[0, 1].map((i) => (
            <View key={i} style={[s.player, f.turn === i && s.active]}>
              <Text style={[ui.bold, { flexShrink: 1 }]} numberOfLines={1}>
                {(f.turn === i ? '▸ ' : '') + name(i)}
                {game === 'pool' && f.group ? ' · ' + groupFor(f, i) : ''}
              </Text>
              {size.w >= (game === 'pool' ? 782 : 560) && <Remaining frame={f} seat={i} />}
              <Text style={s.score}>{f.scores[i]}</Text>
            </View>
          ))}
          <Button title="?" label="How to play" onPress={() => setMenu('help')} />
        </View>
        <View style={s.body}>
          <View style={s.strip}>
            <View style={{ alignItems: 'center' }}>
              <Pad
                width={56}
                height={56}
                disabled={!enabled}
                onPoint={() => setMenu('spin')}
                label="Cue spin"
              >
                <Tip spin={stroke.spin} size={56} />
              </Pad>
              <Text style={s.small}>SPIN</Text>
            </View>
            <Button
              title={placing ? 'Aim' : 'Place'}
              label="Toggle cue ball placement"
              disabled={!enabled || !f.hand}
              active={placing}
              onPress={() => setPlacing(!placing)}
            />
          </View>
          <Pad
            width={w}
            height={h}
            onPoint={point}
            disabled={!enabled}
            label={placing ? 'Move cue ball' : 'Aim on felt or pull cue and release'}
          >
            <Cloth
              width={w}
              height={h}
              frame={f}
              balls={moving ?? f.balls}
              guide={guide}
              angle={stroke.angle}
              pull={
                busy
                  ? (1 - draw) * 6 + draw * (6 + stroke.power * 172)
                  : pulling || sliding
                    ? 6 + stroke.power * 172
                    : 6
              }
              show={!moving && !ended}
              placing={placing}
            />
          </Pad>
          <View style={s.strip}>
            <Text style={s.small}>{Math.round(stroke.power * 100)}%</Text>
            <Pad
              width={55}
              height={height}
              disabled={!enabled || placing}
              label="Drag power and release to strike"
              onPoint={powerAt}
            >
              <View style={s.track}>
                <View style={{ height: stroke.power * height, backgroundColor: brass }} />
              </View>
              <View style={[s.thumb, { top: (1 - stroke.power) * height - 3 }]} />
            </Pad>
            <Text style={s.small}>POWER</Text>
          </View>
        </View>
        <View style={s.bottom}>
          <Button
            title="−"
            label="Rotate counterclockwise"
            disabled={!enabled || placing}
            onPress={() =>
              setStroke({ ...stroke, angle: stroke.angle - (game === 'snooker' ? 0.00045 : 0.001) })
            }
          />
          <Button
            title="+"
            label="Rotate clockwise"
            disabled={!enabled || placing}
            onPress={() =>
              setStroke({ ...stroke, angle: stroke.angle + (game === 'snooker' ? 0.00045 : 0.001) })
            }
          />
          <View style={{ flex: 1 }}>
            <Text style={[ui.bold, { color: brass }]} numberOfLines={1}>
              {status}
              {enabled && !placing ? (hit && !legal(f, hit.id) ? '  ·  Foul on ' : '  ·  Aim ') + label : ''}
            </Text>
            <Text numberOfLines={1} style={ui.text}>
              {placing
                ? 'Tap a free spot, then choose Aim'
                : pulling || sliding
                  ? stroke.power >= 0.035
                    ? 'Release to strike'
                    : 'Pull back to add power'
                  : f.message}
            </Text>
          </View>
          <Button title="Shoot" active disabled={!enabled || placing} onPress={() => launch(stroke)} />
        </View>
        {menu === 'setup' && (
          <Panel>
            <Text style={ui.eyebrow}>ROSIE / TABLE {number}</Text>
            <Text style={ui.title}>{title}</Text>
            <View style={ui.row}>
              <Button title="Computer" active={solo} onPress={() => setSolo(true)} />
              <Button title="2 players" active={!solo} onPress={() => setSolo(false)} />
            </View>
            {solo ? (
              <View style={ui.row}>
                {(['Easy', 'Medium', 'Hard'] as const).map((k) => (
                  <Button key={k} title={k} active={level === k} onPress={() => setLevel(k)} />
                ))}
              </View>
            ) : (
              <Text style={ui.text}>Take turns on this device.</Text>
            )}
            <Text style={ui.text}>
              Aim on the felt. Pull the cue back and release to strike.{`\n`}Tap Spin to control the white
              after contact.
            </Text>
            <View style={ui.row}>
              <Button title="Leave" onPress={leave} />
              <Button title="Start frame" active onPress={() => reset()} />
            </View>
          </Panel>
        )}
        {menu === 'spin' && (
          <Panel>
            <Text style={ui.eyebrow}>CUE BALL / SPIN</Text>
            <Text style={ui.text}>
              Top for follow, bottom for draw. Raise the cue with side spin to curve the shot.
            </Text>
            <View style={ui.row}>
              <Pad width={144} height={144} label="Choose tip position" onPoint={spinAt}>
                <Tip size={144} spin={stroke.spin} />
              </Pad>
              <View style={{ gap: 8, alignItems: 'center' }}>
                <Text style={ui.eyebrow}>CUE ELEVATION</Text>
                <View style={ui.row}>
                  {[0, 6, 14].map((elevation) => (
                    <Button
                      key={elevation}
                      title={elevation + '°'}
                      label={'Cue elevation ' + elevation + ' degrees'}
                      active={(stroke.elevation ?? 0) === elevation}
                      onPress={() => setStroke({ ...stroke, elevation })}
                    />
                  ))}
                </View>
              </View>
            </View>
            <View style={ui.row}>
              <Button title="Centre" onPress={() => setStroke({ ...stroke, spin: centre, elevation: 0 })} />
              <Button title="Done" active onPress={() => setMenu(undefined)} />
            </View>
          </Panel>
        )}
        {(menu === 'pause' || menu === 'help') && (
          <Panel>
            <Text style={ui.eyebrow}>ROSIE / TABLE {number}</Text>
            <Text style={ui.title}>{menu === 'pause' ? 'Paused' : title + ' · House rules'}</Text>
            <Text style={ui.text}>{description}</Text>
            <Text style={ui.text}>
              Drag to aim. Use − and + for fine adjustments. Choose Place when available, tap the felt, then
              choose Aim. Pull the cue back and release to strike. Slide forward before releasing to cancel.
              Near a rail, release the power slider to shoot.
            </Text>
            <View style={ui.row}>
              <Button title="Leave" onPress={leave} />
              <Button title="New frame" onPress={() => reset('setup')} />
              <Button title="Resume" active onPress={() => setMenu(undefined)} />
            </View>
          </Panel>
        )}
        {ended && !menu && (
          <Panel>
            <Text style={ui.eyebrow}>{title.toUpperCase()} / RESULT</Text>
            <Text style={ui.title}>{solo && f.winner === 0 ? 'You win' : name(f.winner!) + ' wins'}</Text>
            <Text style={ui.bold}>{f.message}</Text>
            <Text style={ui.text}>
              {game === 'snooker' ? f.scores.join('  –  ') + ' points · ' : ''}
              {f.shots} shots
            </Text>
            <View style={ui.row}>
              <Button title="Leave" onPress={leave} />
              <Button title="Options" onPress={() => reset('setup')} />
              <Button title="Rematch" active onPress={() => reset()} />
            </View>
          </Panel>
        )}
      </View>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  counter: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#fff6dbb3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterText: {
    color: dark,
    fontSize: 10,
    fontWeight: '900',
    textAlign: 'center',
    backgroundColor: cream,
    width: 13,
    height: 13,
    borderRadius: 7,
    overflow: 'hidden',
    lineHeight: 13,
  },
  remaining: { color: cream, fontSize: 12 },
  hud: { flexDirection: 'row', gap: 5, alignItems: 'center', height: 44, paddingHorizontal: 5 },
  player: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#241f25',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#453638',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    alignItems: 'center',
    height: 39,
  },
  active: { backgroundColor: '#124735', borderColor: brass },
  score: { fontFamily: 'Lilita', fontSize: 22, color: brass },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' },
  strip: { width: 70, height: '100%', justifyContent: 'space-evenly', alignItems: 'center' },
  small: { fontWeight: '800', fontSize: 11, color: cream, letterSpacing: 1 },
  track: {
    height: '100%',
    width: 21,
    alignSelf: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderRadius: 9,
    backgroundColor: '#514042',
    borderColor: '#847262',
    borderWidth: 1,
  },
  thumb: {
    position: 'absolute',
    left: 7,
    width: 41,
    height: 7,
    borderRadius: 4,
    backgroundColor: cream,
    borderColor: dark,
    borderWidth: 1,
  },
  bottom: { height: 45, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 5 },
});
