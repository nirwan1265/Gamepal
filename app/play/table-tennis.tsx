import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, StyleSheet, Switch, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCompletedGame, useProgress } from '@/src/arcade/ProgressProvider';
import { Lettering, Raised } from '@/src/arcade/Arcade';
import { reward } from '@/src/arcade/training';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useGameMenu } from '@/src/components/useGameMenu';
import { GamePad } from '@/src/components/sports/GamePad';
import { Table, Rally, geometry, frame } from '@/src/components/table-tennis/Table';
import { press, start, step, travel, rules, type Shot, type Match } from '@/src/games/table-tennis/engine';

const swaps = 'gamepal.tennis.swap.v1';
const shots: Shot[] = ['Smash', 'Left', 'Right', 'Drive'];
const keys: Record<string, Shot> = {
  KeyW: 'Smash',
  KeyA: 'Left',
  KeyS: 'Drive',
  KeyD: 'Right',
  KeyI: 'Smash',
  KeyJ: 'Left',
  KeyL: 'Right',
  KeyK: 'Drive',
  Space: 'Drive',
};
function snapshot(g: Match) {
  const incoming = g.phase === 'flight' && g.hitter === 1;
  const swing = incoming && travel(g) > 0.63;
  const ready = g.phase === 'ready' && g.server === 0;
  const hint = ready
    ? 'Tap a shot to serve'
    : g.phase === 'ready'
      ? 'Red serves'
      : incoming
        ? g.queued
          ? g.queued + ' · Ready'
          : swing
            ? g.players[0].stroke + ' now!'
            : g.to < g.players[0].x - 0.3
              ? '‹ Move left'
              : g.to > g.players[0].x + 0.3
                ? 'Move right ›'
                : 'Get ready'
        : g.shot === 'Left' || g.shot === 'Right'
          ? g.shot + ' spin'
          : g.shot;
  return {
    visual: frame(g),
    hint,
    ready,
    swing,
    incoming,
    phase: g.phase,
    blue: g.score[0],
    red: g.score[1],
    server: g.server,
    won: g.point === 0,
    reason: g.reason,
    best: g.best,
    rally: g.rally,
  };
}
export default function TableTennis() {
  const { width, height } = useWindowDimensions(),
    insets = useSafeAreaInsets();
  const layout = useMemo(() => geometry(width, height), [width, height]);
  const [g] = useState(() => start(Date.now()));
  const [board, show] = useState(() => snapshot(g));
  const [swapped, swap] = useState(false),
    [focused, focus] = useState(false),
    [foreground, active] = useState(true);
  const stick = useRef([0, 0]);
  const steer = useCallback((x: number, z: number) => {
    stick.current = [x, z];
  }, []);
  const held = useRef(new Set<string>()).current;
  const ended = board.phase === 'over',
    point = board.phase === 'point';
  const menu = useGameMenu(!ended);
  const paused = !foreground || !focused || menu.paused || ended;
  const { cue } = useGameFeedback();
  const {
    data: { training },
    saveFailed,
  } = useProgress();
  useCompletedGame('table-tennis', true, ended ? { won: board.won } : undefined);
  useFocusEffect(
    useCallback(() => {
      focus(true);
      return () => focus(false);
    }, []),
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => active(s === 'active'));
    AsyncStorage.getItem(swaps)
      .then((v) => swap(v === 'yes'))
      .catch(() => {});
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (paused) return;
    const key = (e: KeyboardEvent) => {
      const shot = keys[e.code];
      if (
        (!shot &&
          !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(
            e.code,
          )) ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      e.preventDefault();
      if (e.type === 'keyup') held.delete(e.code);
      else if (!e.repeat) {
        if (shot) press(g, shot);
        else held.add(e.code);
      }
    };
    const clear = () => held.clear();
    if (Platform.OS === 'web') {
      window.addEventListener('keydown', key);
      window.addEventListener('keyup', key);
      window.addEventListener('blur', clear);
    }
    const down = (dir: string) => Number(held.has('Arrow' + dir));
    let last = 0,
      acc = 0,
      raf = 0,
      idle = false,
      hits = g.rally,
      bounces = g.bounces,
      prev = g.point;
    const tick = (now: number) => {
      if (last) acc += Math.min(0.1, (now - last) / 1000);
      last = now;
      while (acc >= rules.step) {
        step(
          g,
          down('Right') - down('Left') || stick.current[0],
          down('Down') - down('Up') || stick.current[1],
        );
        acc -= rules.step;
      }
      if (g.point !== null && prev !== g.point) cue('chip');
      else if (g.rally > hits || g.bounces !== bounces) cue('piece');
      hits = g.rally;
      bounces = g.bounces;
      prev = g.point;
      const resting = g.phase === 'ready' && !g.server && !held.size && !stick.current[0] && !stick.current[1];
      if (!resting || !idle) show(snapshot(g));
      idle = resting;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clear();
      if (Platform.OS === 'web') {
        window.removeEventListener('keydown', key);
        window.removeEventListener('keyup', key);
        window.removeEventListener('blur', clear);
      }
    };
  }, [g, paused, held, cue]);
  return (
    <View style={{ flex: 1, backgroundColor: '#110e30' }}>
      <Table l={layout} />
      <Rally f={board.visual} l={layout} />
      <SafeAreaView pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        <View pointerEvents="box-none" style={{ flex: 1 }}>
          <View pointerEvents="box-none" style={s.tools}>
            {menu.tools}
          </View>
          <View pointerEvents="none" style={s.score}>
            <View style={s.strip}>
              <Text style={[s.team, { backgroundColor: '#1060da' }]}>{!board.server ? '● ' : ''}YOU</Text>
              <Text accessibilityLiveRegion="polite" style={s.points}>
                {board.blue} – {board.red}
              </Text>
              <Text style={[s.team, { backgroundColor: '#d02454' }]}>RED{board.server ? ' ●' : ''}</Text>
            </View>
            <Text style={s.badge}>{board.rally ? 'RALLY  ' + board.rally : 'FIRST TO ' + rules.points}</Text>
          </View>
          {!ended && (
            <GamePad
              swapped={swapped}
              w={width - insets.left - insets.right}
              h={height - insets.top - insets.bottom}
              onMove={steer}
              paused={paused}
              frozen={point}
              hint={point ? '' : board.hint}
              actions={shots.map((shot) => ({
                label: shot,
                press: () => press(g, shot),
                disabled: !board.ready && !board.incoming,
                highlight: board.swing && shot === 'Drive',
              }))}
            />
          )}
        </View>
      </SafeAreaView>
      {(point || ended) && (
        <View pointerEvents={ended ? 'auto' : 'none'} style={s.result}>
          <View style={s.card}>
            <Lettering size={27} color="#ffde52">
              {ended ? (board.won ? 'You win!' : 'Red wins') : board.won ? 'Your point!' : 'Red scores'}
            </Lettering>
            <Text style={s.note}>
              {ended ? board.blue + ' – ' + board.red + '   ·   Best rally ' + board.best : board.reason}
            </Text>
            {ended && (
              <>
                <Text style={s.note}>
                  {saveFailed
                    ? 'Progress temporary'
                    : '+' + reward(board.won) + ' ★  ·  ' + training.stars + ' total'}
                </Text>
                <Raised
                  label="Play again"
                  color="#1564df"
                  style={{ width: 170 }}
                  onPress={() => {
                    Object.assign(g, start(Date.now()));
                    show(snapshot(g));
                  }}
                >
                  <Lettering size={21}>Play again</Lettering>
                </Raised>
              </>
            )}
          </View>
        </View>
      )}
      {menu.dialog(
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={s.help}>Swap table tennis controls</Text>
            <Switch
              accessibilityLabel="Swap table tennis controls"
              value={swapped}
              onValueChange={(v) => {
                swap(v);
                void AsyncStorage.setItem(swaps, v ? 'yes' : 'no').catch(() => {});
              }}
            />
          </View>
          <Text style={s.help}>
            Move your blue paddle sideways. Push up for a short return or down for a deeper bounce. Your grip
            switches automatically.
          </Text>
          <Text style={s.help}>
            Tap any shot to serve. Swing as the ball bounces on your half. Left and Right add sidespin. Smash is
            fast, Drive is safer.
          </Text>
          {Platform.OS === 'web' && (
            <Text style={s.help}>Arrows move and aim · W smash · A / D spin · S drive</Text>
          )}
        </View>,
      )}
    </View>
  );
}
const s = StyleSheet.create({
  tools: {
    position: 'absolute',
    top: 6,
    left: 7,
    right: 7,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  score: { alignSelf: 'center', alignItems: 'center', marginTop: 5 },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 4,
    backgroundColor: '#131335',
    borderRadius: 24,
    borderColor: '#716acf',
    borderWidth: 1.5,
  },
  team: {
    borderRadius: 15,
    paddingHorizontal: 12,
    paddingVertical: 3,
    fontFamily: 'Lilita',
    color: 'white',
    fontSize: 15,
  },
  points: { fontFamily: 'Lilita', fontSize: 22, color: 'white' },
  badge: {
    backgroundColor: '#141537',
    paddingHorizontal: 10,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    fontFamily: 'Lilita',
    color: '#ffec9a',
    fontSize: 13,
  },
  result: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  card: {
    alignItems: 'center',
    padding: 17,
    gap: 8,
    backgroundColor: '#1c164aee',
    borderColor: '#a592f4',
    borderWidth: 2,
    borderRadius: 22,
  },
  note: { color: '#fff', fontFamily: 'Lilita', fontSize: 19 },
  help: { fontSize: 16, fontWeight: '600', color: '#27194f' },
});
