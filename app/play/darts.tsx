import { useWayBack } from '@/src/world/wayBack';
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { score, type Point } from '@/src/games/darts/board';
import { begin, computer, land, rules, type Mode, type Skill } from '@/src/games/darts/engine';
import {
  launch,
  darts,
  impact,
  capture,
  type Flight,
  type Gesture,
  type Swipe,
} from '@/src/games/darts/flight';
import { Button, Panel, brass, ui } from '@/src/rosie/controls';
import { Face, Throws, Surround } from '@/src/rosie/Dartboard';
import { Pad } from '@/src/rosie/Pad';

const idle: Swipe = { start: 0, dx: 0, dy: 180, ms: 360 };
const stats = ['power', 'sensitivity', 'stability', 'aim'] as const;
const modes: Mode[] = ['sprint', 'classic'];
const levels: Skill[] = ['Easy', 'Medium', 'Hard'];
type Stage = 'setup' | 'play' | 'pause' | 'help' | 'done';
type Motion = { flight: Flight; elapsed: number };
const colors = ['#ffca64', '#64dbe9', '#ff668a', '#ad91ff'];

export default function Darts() {
  const focused = useIsFocused(),
    { cue } = useGameFeedback();
  const { board } = useLocalSearchParams<{ board: string }>();
  const number = /^[1-6]$/.test(board) ? board : '1';
  const [size, resize] = useState({ w: 0, h: 0 });
  const [stage, show] = useState<Stage>('setup'),
    [mode, chooseMode] = useState<Mode>('sprint'),
    [seats, chooseSeats] = useState(1),
    [skill, chooseSkill] = useState<Skill>('Medium'),
    [kit, chooseKit] = useState(0);
  const [game, setGame] = useState(() => begin('sprint', 2));
  const [swipe, setSwipe] = useState<Swipe>(idle),
    [aiming, aim] = useState(false),
    [clock, time] = useState(0);
  const [motion, animate] = useState<Motion>(),
    [stuck, stick] = useState<Flight[]>([]);
  const [result, report] = useState<ReturnType<typeof land>>();
  const gesture = useRef<Gesture | null>(null),
    flight = useRef<Motion | null>(null),
    seed = useRef(0);
  const live = focused && stage === 'play',
    bot = seats === 1 && game.turn === 1;
  const statsNow = darts[kit],
    current = rules[mode];
  const name = (i: number) => (seats === 1 ? (i === 0 ? 'You' : 'Computer') : 'Player ' + (i + 1));
  const { goBack: leave, place } = useWayBack('/rosie', 'Rosie');
  const portrait = size.w < size.h * 1.15;
  const compact = size.h < 475 || size.w < 800;
  const side = portrait ? 0 : Math.max(123, Math.min(262, size.w * 0.226));
  const diameter = Math.max(1, Math.min(size.w - side * 2 - 8, size.h - (portrait ? 216 : 8)));
  const scale = diameter / 460;
  const ready = live && !bot && !motion;
  const holding = ready ? launch(swipe, statsNow, clock) : undefined;
  const guiding = aiming && swipe.dy >= 32 && !!holding;
  const guide = guiding ? score(impact(holding)) : undefined;
  const displayed = result?.visit ?? game.visit;
  const total = displayed.reduce((v, h) => v + h.points, 0);
  const scores = result?.next.scores ?? game.scores;
  const act = (s: Stage) => {
    gesture.current = null;
    aim(false);
    show(s);
  };
  function start() {
    flight.current = null;
    animate(undefined);
    seed.current = Date.now() >>> 0;
    setGame(begin(mode, Math.max(seats, 2)));
    stick([]);
    report(undefined);
    setSwipe(idle);
    act('play');
  }
  function throwDart(f: Flight) {
    if (flight.current) return;
    const next = { flight: f, elapsed: 0 };
    flight.current = next;
    animate({ ...next });
    gesture.current = null;
    aim(false);
    cue('card');
  }
  function touch(p: Point, phase: 'start' | 'move' | 'cancel' | 'end') {
    if (!ready || flight.current) return;
    const q = { x: p.x / scale, y: p.y / scale },
      now = performance.now();
    if (phase === 'start') {
      gesture.current = { anchor: q, since: now, start: swipe.start, swiping: false };
      aim(true);
      setSwipe({ ...idle, start: swipe.start, dy: 0 });
      return;
    }
    if (!gesture.current) return;
    const next = capture(gesture.current, q, now);
    if (phase === 'move') {
      setSwipe(next);
      return;
    }
    gesture.current = null;
    aim(false);
    setSwipe({ ...idle, start: next.start });
    if (phase === 'end' && next.dy >= 32)
      throwDart(launch(next, statsNow, clock, seed.current + game.thrown));
  }
  useEffect(() => {
    if (!live) {
      gesture.current = null;
      aim(false);
      return;
    }
    if (!motion && bot) {
      const id = setTimeout(() => throwDart(computer(game, skill, seed.current + game.thrown)), 740);
      return () => clearTimeout(id);
    }
    let id = 0,
      prev = 0,
      lastTick = 0;
    function tick(ms: number) {
      const shot = flight.current;
      if (!shot) {
        if (ms - lastTick >= 32) {
          time(ms / 1000);
          const g = gesture.current;
          if (g?.swiping) setSwipe((v) => ({ ...v, ms: Math.max(1, ms - g.since) }));
          lastTick = ms;
        }
      } else {
        const dt = prev ? Math.min(60, ms - prev) : 0;
        const duration = shot.flight.duration * 1000;
        const before = shot.elapsed;
        shot.elapsed += dt;
        if (before < duration) {
          animate({ ...shot });
          if (shot.elapsed >= duration) {
            const outcome = land(game, impact(shot.flight));
            report(outcome);
            cue(outcome.hit.points ? 'piece' : 'chip');
          }
        }
        if (shot.elapsed >= duration + (result?.bust ? 1550 : game.visit.length === 2 ? 1120 : 620)) {
          const outcome = result ?? land(game, impact(shot.flight));
          const { next } = outcome;
          flight.current = null;
          animate(undefined);
          report(undefined);
          stick((prev) => (next.visit.length ? [...prev, shot.flight] : []));
          setGame(next);
          if (next.turn !== game.turn) setSwipe(idle);
          if (next.winners.length) {
            show('done');
            cue('horn');
          }
          return;
        }
      }
      prev = ms;
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [live, bot, game, skill, !!motion, result, cue]);
  const left = scores[game.turn];
  const hint =
    mode === 'classic' && left <= 40 && left % 2 === 0
      ? 'Finish on D' + left / 2
      : mode === 'classic' && left === 50
        ? 'Finish on bull'
        : 'Slide sideways, then swipe up and release';
  const info = result
    ? result.bust
      ? 'Bust · Visit undone'
      : result.hit.points
        ? result.hit.label + '  +' + result.hit.points
        : 'Miss'
    : motion
      ? 'In flight'
      : bot
        ? 'Taking aim'
        : guide
          ? guide.label + (guide.points ? ' · ' + guide.points : '')
          : aiming
            ? 'Swipe up'
            : hint;
  const setup = stage === 'setup';
  const boardSize = setup ? Math.min(diameter, size.w * 0.43) : diameter;
  const face = (
    <View style={{ width: boardSize, height: boardSize }}>
      <Face size={boardSize} />
      {!setup && (
        <Throws
          size={diameter}
          held={holding}
          preview={guiding}
          moving={motion && !result ? { flight: motion.flight, t: motion.elapsed / 1000 } : undefined}
          stuck={result && motion ? [...stuck, motion.flight] : stuck}
          color={bot ? colors[1] : statsNow.color}
        />
      )}
    </View>
  );
  const scoreboard = (
    <View pointerEvents="none" style={[s.scores, portrait && s.horizontal]}>
      {scores.map((v, i) => (
        <View key={i} style={[s.seat, portrait && { flex: 1 }, i === game.turn && s.active]}>
          <Text numberOfLines={1} style={[ui.bold, { fontSize: compact ? 13 : 16 }]}>
            {i === game.turn ? '▸ ' : ''}
            {name(i)}
          </Text>
          <Text style={[ui.title, { color: colors[i], fontSize: compact || portrait ? 23 : 36 }]}>{v}</Text>
        </View>
      ))}
    </View>
  );
  const visit = (
    <View pointerEvents="none" style={s.visit}>
      <Text style={ui.eyebrow}>VISIT · {result?.bust ? 0 : total}</Text>
      <View style={s.horizontal}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[s.slot, displayed[i] && s.filled]}>
            <Text style={[ui.bold, { fontSize: compact ? 13 : 16 }]}>{displayed[i]?.points ?? '–'}</Text>
          </View>
        ))}
      </View>
    </View>
  );
  return (
    <SafeAreaView style={ui.screen}>
      <Surround setup={setup} />
      <View
        style={{ flex: 1 }}
        onLayout={(e) => {
          const { width: w, height: h } = e.nativeEvent.layout;
          resize({ w, h });
        }}
      >
        {size.w > 0 &&
          (setup ? (
            <View
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' }}
            >
              {!portrait && face}
              <View
                style={[
                  s.setup,
                  { width: portrait ? Math.min(495, size.w - 14) : Math.min(size.w * 0.54, 495) },
                ]}
              >
                <ScrollView
                  style={{ flexGrow: 0, flexShrink: 1 }}
                  contentContainerStyle={{
                    alignItems: 'center',
                    gap: compact ? 6 : 12,
                    padding: compact ? 9 : 20,
                  }}
                >
                  <Text style={ui.eyebrow}>ROSIE / BOARD 0{number}</Text>
                  <Text style={[ui.title, { fontSize: compact ? 27 : 42 }]}>Darts</Text>
                  <View style={ui.row}>
                    {modes.map((m) => (
                      <Button
                        key={m}
                        title={rules[m].title}
                        active={mode === m}
                        onPress={() => chooseMode(m)}
                      />
                    ))}
                  </View>
                  <Text style={ui.text}>{current.description}</Text>
                  <Text style={ui.eyebrow}>COMPUTER OR LOCAL PLAYERS</Text>
                  <View style={ui.row}>
                    {[1, 2, 3, 4].map((n) => (
                      <Button
                        key={n}
                        title={n === 1 ? 'Computer' : String(n)}
                        label={n === 1 ? 'Computer' : n + ' local players'}
                        active={seats === n}
                        onPress={() => chooseSeats(n)}
                      />
                    ))}
                  </View>
                  {seats === 1 ? (
                    <View style={ui.row}>
                      {levels.map((l) => (
                        <Button key={l} title={l} active={skill === l} onPress={() => chooseSkill(l)} />
                      ))}
                    </View>
                  ) : (
                    <Text style={ui.text}>{seats} players · Take turns on this device</Text>
                  )}
                  <View style={s.divider} />
                  <Text style={ui.eyebrow}>CHOOSE YOUR DART</Text>
                  <View style={ui.row}>
                    {darts.map((d, i) => (
                      <Button key={i} active={kit === i} title={d.name} onPress={() => chooseKit(i)} />
                    ))}
                  </View>
                  <View style={s.meters}>
                    {stats.map((k) => (
                      <View key={k} style={{ width: '46%', gap: 3 }}>
                        <Text style={[ui.text, { textTransform: 'capitalize' }]}>
                          {k} {statsNow[k]}
                        </Text>
                        <View style={s.bar}>
                          <View
                            style={{
                              height: 5,
                              width: (statsNow[k] + '%') as `${number}%`,
                              backgroundColor: statsNow.color,
                            }}
                          />
                        </View>
                      </View>
                    ))}
                  </View>
                  <Text style={ui.text}>
                    Slide left or right, then swipe up. Release when the ring is on your target.
                  </Text>
                </ScrollView>
                <View style={[ui.row, { padding: 8, borderTopWidth: 1, borderColor: '#59412e' }]}>
                  <Button title={`‹ ${place}`} onPress={leave} />
                  <Button title="Play darts" active onPress={start} />
                </View>
              </View>
            </View>
          ) : (
            <>
              <View style={s.center} pointerEvents="none">
                {face}
              </View>
              <Pad
                width={size.w}
                height={size.h}
                disabled={!ready}
                label="Slide sideways and swipe up to throw"
                onPoint={touch}
              >
                {null}
              </Pad>
              <View
                pointerEvents="box-none"
                style={[
                  s.rail,
                  portrait
                    ? { top: 4, left: 5, right: 5, height: 94 }
                    : { left: 4, top: 5, bottom: 5, width: side },
                ]}
              >
                <View style={s.horizontal}>
                  <Button title="Ⅱ" label="Pause darts" onPress={() => act('pause')} />
                  <Text style={[ui.eyebrow, { fontSize: compact ? 11 : 14, letterSpacing: 1 }]}>
                    ROSIE{!compact ? '  /  0' + number : ''}
                  </Text>
                  {portrait && <Button title="?" label="How to play" onPress={() => act('help')} />}
                </View>
                {scoreboard}
                {!portrait && (
                  <Text style={[ui.bold, { fontSize: compact ? 13 : 15 }]}>
                    {current.title} · {mode === 'sprint' ? 'Round ' + game.round + '/3' : 'Double out'}
                  </Text>
                )}
              </View>
              <View
                pointerEvents="box-none"
                style={[
                  s.rail,
                  portrait
                    ? { bottom: 2, left: 5, right: 5, height: 100 }
                    : { right: 4, top: 5, bottom: 5, width: side },
                ]}
              >
                {!portrait && (
                  <View style={s.horizontal}>
                    <Text style={[ui.eyebrow, { fontSize: compact ? 11 : 14 }]}>
                      {bot ? 'CPU' : statsNow.name.toUpperCase()}
                    </Text>
                    <Button title="?" label="How to play" onPress={() => act('help')} />
                  </View>
                )}
                {visit}
                <View pointerEvents="none" style={s.status}>
                  <Text
                    accessibilityLiveRegion="polite"
                    style={[ui.bold, { fontSize: compact ? 14 : 17, color: brass }]}
                  >
                    {info}
                  </Text>
                </View>
              </View>
            </>
          ))}
        {(stage === 'pause' || stage === 'help') && (
          <Panel>
            <Text style={ui.eyebrow}>ROSIE / DARTS</Text>
            <Text style={ui.title}>{stage === 'pause' ? 'Paused' : 'How to play'}</Text>
            <Text style={ui.bold}>{current.title} · Three throws per visit</Text>
            <Text style={ui.text}>
              {current.description}{' '}
              {mode === 'classic'
                ? 'Going below zero, leaving one, or finishing on a single or triple is a bust.'
                : ''}
            </Text>
            <Text style={ui.text}>
              Slide sideways to line up. Swipe up to lift the dart. A longer, quicker swipe lands higher.
              Watch the ring and lift your finger to throw. Slide back down before releasing to cancel.
            </Text>
            <Text style={ui.text}>
              The outer band doubles the number. The inner band triples it. The outer bull scores 25 and the
              centre scores 50.
            </Text>
            <Text style={ui.text}>
              Power flattens the arc. Sensitivity reduces the swipe needed. Stability steadies your hand and
              flight. Aim tightens the spread.
            </Text>
            <View style={ui.row}>
              <Button title="Leave" onPress={leave} />
              <Button title="New game" onPress={() => act('setup')} />
              <Button title="Resume" active onPress={() => act('play')} />
            </View>
          </Panel>
        )}
        {stage === 'done' && (
          <Panel>
            <Text style={ui.eyebrow}>ROSIE / {current.title.toUpperCase()}</Text>
            <Text style={ui.title}>
              {game.winners.map(name).join(' & ')}{' '}
              {game.winners.length > 1 ? 'tie' : name(game.winners[0]) === 'You' ? 'win' : 'wins'}
            </Text>
            {game.scores.map((v, i) => (
              <Text style={ui.bold} key={i}>
                {name(i)} · {v}
                {mode === 'classic' ? ' left' : ''}
              </Text>
            ))}
            <View style={ui.row}>
              <Button title={`Back to ${place}`} onPress={leave} />
              <Button title="Change setup" onPress={() => act('setup')} />
              <Button title="Replay" active onPress={start} />
            </View>
          </Panel>
        )}
      </View>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  setup: {
    flexGrow: 0,
    backgroundColor: '#15191af7',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#966b43',
    maxHeight: '98%',
  },
  divider: { height: 1, backgroundColor: '#69503a', width: '88%' },
  meters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', width: '96%', gap: 9 },
  bar: { height: 5, borderRadius: 4, overflow: 'hidden', backgroundColor: '#403839' },
  rail: { position: 'absolute', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  horizontal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  scores: { gap: 6, width: '96%', maxWidth: 420 },
  seat: {
    backgroundColor: '#14141bed',
    borderWidth: 1,
    borderColor: '#785338',
    borderRadius: 14,
    padding: 5,
    alignItems: 'center',
  },
  active: { backgroundColor: '#0c3c33', borderColor: brass },
  status: {
    minHeight: 48,
    justifyContent: 'center',
    padding: 6,
    backgroundColor: '#171417e8',
    borderRadius: 12,
  },
  visit: { gap: 6, backgroundColor: '#151519eb', borderRadius: 14, padding: 7 },
  slot: { width: 31, height: 32, backgroundColor: '#302829', borderRadius: 8, justifyContent: 'center' },
  filled: { backgroundColor: '#165044' },
});
