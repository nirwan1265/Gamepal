import { useLoungeCast } from '@/src/lounge/useLoungeMatch';
import { runMatchClock } from '@/src/hooks/matchClock';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { tableCast } from '@/src/character/tableCast';
import { useJoystick } from '@/src/hooks/useJoystick';
import { useCompletedGame, useProgress } from '@/src/arcade/ProgressProvider';
import { Lettering, Raised } from '@/src/arcade/Arcade';
import { reward } from '@/src/arcade/training';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useGameMenu } from '@/src/components/useGameMenu';
import { GamePad } from '@/src/components/sports/GamePad';
import { Table, Rally, geometry, frame } from '@/src/components/table-tennis/Table';
import { press, start, step, travel, rules, type Shot, type Match } from '@/src/games/table-tennis/engine';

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
    ? 'Tap the table to serve'
    : g.phase === 'ready'
      ? 'Watch the serve'
      : incoming
        ? g.queued
          ? g.queued + ' · Ready'
          : swing
            ? 'Tap now · Drive'
            : 'Watch the bounce ring'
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
  const opponent = tableCast.indexOf(useLoungeCast(-1)[0]);
  const name = tableCast[opponent].label;
  const touch = useRef({ x: 0, y: 0 });
  const [board, show] = useState(() => snapshot(g));
  const [swapped] = useJoystick();
  const [focused, focus] = useState(false);
  const stick = useRef([0, 0]);
  const steer = useCallback((x: number, z: number) => {
    stick.current = [x, z];
  }, []);
  const held = useRef(new Set<string>()).current;
  const ended = board.phase === 'over',
    point = board.phase === 'point';
  const menu = useGameMenu(!ended);
  const paused = !focused || menu.paused || ended;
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
    if (paused) return;
    const key = (e: KeyboardEvent) => {
      const shot = keys[e.code];
      if (
        (!shot && !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) ||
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
    let acc = 0,
      idle = false,
      hits = g.rally,
      bounces = g.bounces,
      prev = g.point;
    const tick = (elapsed: number, away: boolean) => {
      if (away) { held.clear(); stick.current = [0, 0]; }
      acc += elapsed;
      while (acc >= rules.step) {
        step(
          g,
          away ? 0 : down('Right') - down('Left') || stick.current[0],
          away ? 0 : down('Down') - down('Up') || stick.current[1],
        );
        acc -= rules.step;
      }
      if (!away && g.point !== null && prev !== g.point) cue('chip');
      else if (!away && (g.rally > hits || g.bounces !== bounces)) cue('piece');
      hits = g.rally;
      bounces = g.bounces;
      prev = g.point;
      const resting = g.phase === 'ready' && !g.server && !held.size && !stick.current[0] && !stick.current[1];
      if (!resting || !idle) show(snapshot(g));
      idle = resting;
    };
    const stopClock = runMatchClock(tick);
    return () => {
      stopClock();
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
      <Rally f={board.visual} l={layout} opponent={opponent} />
      <View accessible accessibilityRole="button" accessibilityLabel="Serve or return with a drive"
        onAccessibilityTap={() => { if (!paused) press(g, 'Drive'); }}
        style={StyleSheet.absoluteFill}
        onStartShouldSetResponder={() => !paused && !point}
        onResponderGrant={({ nativeEvent: e }) => { touch.current = { x: e.pageX, y: e.pageY }; }}
        onResponderRelease={({ nativeEvent: e }) => {
          if (paused) return;
          const dx = e.pageX - touch.current.x, dy = e.pageY - touch.current.y;
          const side = Math.abs(dx) >= 24 && Math.abs(dx) > Math.abs(dy);
          press(g, side ? (dx < 0 ? 'Left' : 'Right') : dy < -32 ? 'Smash' : 'Drive');
        }} />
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
              <Text style={[s.team, { backgroundColor: '#d02454' }]}>{name}{board.server ? ' ●' : ''}</Text>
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
              {ended ? (board.won ? 'You win!' : name + ' wins') : board.won ? 'Your point!' : name + ' scores'}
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
                <Raised label={'Back to ' + menu.place} color="#a42c42" style={{ paddingHorizontal: 14 }} onPress={menu.leave}>
                  <Lettering size={18}>{'Back to ' + menu.place}</Lettering>
                </Raised>
              </>
            )}
          </View>
        </View>
      )}
      {menu.dialog(
        <View style={{ gap: 10 }}>
          <Text style={s.help}>
            1. Tap the table to serve. Your blue paddle follows the incoming ball. Use the stick when you want to place it yourself.
          </Text>
          <Text style={s.help}>
            2. Watch the ring on your half. As the ball bounces, tap for a steady Drive.
          </Text>
          <Text style={s.help}>
            3. Swipe left or right to bend the return, or swipe up for a faster Smash. Aim away from the opponent. First to five wins.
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
  score: { position: 'absolute', left: 54, top: 5, alignItems: 'center' },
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
