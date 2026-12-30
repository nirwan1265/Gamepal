import { runMatchClock } from '@/src/hooks/matchClock';
import { useLoungeCast, useLoungeCount } from '@/src/lounge/useLoungeMatch';
import { Component, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { defaults, drawCup, nextRound, type Options, type Cup } from '@/src/games/volleyball/modes';
import { Setup, Bracket } from '@/src/components/volleyball/Setup';
import { RunSpeed } from '@/src/components/volleyball/RunSpeed';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useJoystick } from '@/src/hooks/useJoystick';
import { useFocusEffect } from 'expo-router';
import { spikeOrder, type Spike } from '@/src/games/volleyball/spikes';
import { useWallet } from '@/src/arcade/WalletProvider';
import { reward } from '@/src/arcade/training';
import { useProgress, useCompletedGame } from '@/src/arcade/ProgressProvider';
import { useSaveStore } from '@/src/account/AccountProvider';
import { characterKey, readLook, type Look } from '@/src/character/catalog';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useGameMenu } from '@/src/components/useGameMenu';
import { Controls, status, type BoardStatus } from '@/src/components/volleyball/Controls';
import { Net, panorama, Valley } from '@/src/components/volleyball/Court';
import { createScene } from '@/src/components/volleyball/render';
import { bindings } from '@/src/games/volleyball/input';
import {
  beginSpike,
  releaseSpike,
  releaseSet,
  rallySpeed,
  aimServe,
  court,
  press,
  start,
  step,
  type Action,
  type TeamSize,
} from '@/src/games/volleyball/engine';

const speedKey = 'gamepal.volleyball.runSpeed.v1';

function Score({ board: b, compact, opponent }: { board: BoardStatus; compact: boolean; opponent: string }) {
  return (
    <View pointerEvents="none" style={s.scoreWrap}>
      {b.drill ? (
        <Text style={[s.team, { backgroundColor: '#141642', fontSize: 16 }]}>
          {b.drill} practice · {b.success} / {b.reps}
        </Text>
      ) : (
        <View
          style={s.score}
          accessibilityLiveRegion="polite"
          accessible
          accessibilityLabel={`Blue ${b.blue}, ${opponent} ${b.red}`}
        >
          <Text style={[s.team, { backgroundColor: '#1564de', fontSize: compact ? 15 : 20 }]}>
            {!b.server ? '● ' : ''}BLUE
          </Text>
          <Text style={[s.tally, { fontSize: compact ? 22 : 28 }]}>
            {b.blue} – {b.red}
          </Text>
          <Text style={[s.team, { backgroundColor: '#df254c', fontSize: compact ? 15 : 20 }]}>
            {opponent.toUpperCase()}
            {b.server ? ' ●' : ''}
          </Text>
        </View>
      )}
      {b.seconds !== null && <Text style={s.set}>{Math.floor(b.seconds / 60)}:{String(b.seconds % 60).padStart(2,'0')}</Text>}
      {b.seconds === null && !b.drill && b.phase !== 'live' && <Text style={s.set}>FIRST TO {b.points}</Text>}
    </View>
  );
}

// Expo GL throws on mount in browsers with hardware acceleration disabled.
class CourtBoundary extends Component<{ onFailure: () => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function Volleyball() {
  const [options, configure] = useState<Options>(defaults);
  const [size, resize] = useState<TeamSize>(useLoungeCount(6, 6) === 4 ? 2 : 3);
  const [cup, setCup] = useState<Cup>();
  const [playing, play] = useState(false);
  const reset = () => {
    setCup(undefined);
    play(false);
  };
  if (playing)
    return (
      <MatchScreen
        options={options}
        size={size}
        cup={cup}
        setup={reset}
        advance={() => {
          if (cup) setCup(nextRound(cup, true));
          play(false);
        }}
      />
    );
  if (cup) return <Bracket cup={cup} back={reset} start={() => play(true)} />;
  return (
    <Lobby
      options={options}
      setOptions={configure}
      size={size}
      setSize={resize}
      play={() => {
        if (options.format === 'Tournament') setCup(drawCup(options.teams, Date.now()));
        else play(true);
      }}
    />
  );
}
function Lobby(props: Omit<import('react').ComponentProps<typeof Setup>, 'tools'>) {
  const menu = useGameMenu(false);
  return <Setup {...props} tools={menu.tools} />;
}
function MatchScreen({
  options,
  size,
  cup,
  setup,
  advance,
}: {
  options: Options;
  size: TeamSize;
  cup?: Cup;
  setup: () => void;
  advance: () => void;
}) {
  const opponent = cup?.field[1] ?? 'Red';
  const drill = options.format === 'Training';
  const [reduced, reduce] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled()
      .then(reduce)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', reduce);
    return () => sub.remove();
  }, []);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const w = width - insets.left - insets.right,
    h = height - insets.top - insets.bottom;
  const layout = useMemo(
    () => panorama(width, height, Math.max(insets.left, insets.right), insets.bottom),
    [width, height, insets.left, insets.right, insets.bottom],
  );
  const storage = useSaveStore();
  const [runSpeed, setRunSpeed] = useState(100);
  const [speedError, setSpeedError] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(speedKey)
      .then((raw) => {
        const value = Number(raw);
        if (active && value >= 70 && value <= 150) setRunSpeed(value);
      })
      .catch(() => {
        if (active) setSpeedError(true);
      });
    return () => {
      active = false;
    };
  }, []);
  const [look, setLook] = useState<Look>();
  const [gl, setGL] = useState<ExpoWebGLRenderingContext>();
  const [error, setError] = useState(false);
  const [swapped] = useJoystick();
  const {
    data: { training },
    ready,
    saveFailed,
  } = useProgress();
  const cast = useLoungeCast(0);
  const [game] = useState(() => start(Date.now(), training.ratings, size, options));
  const { gear, wear, ready: walletReady, failed: walletFailed } = useWallet();
  const [board, update] = useState(() => status(game));
  useEffect(() => {
    game.spike = gear.spike;
    update(status(game));
  }, [game, gear.spike]);
  const chooseSpike = (power: Spike) => {
    game.spike = power;
    update(status(game));
    if (power !== gear.spike) void wear({ spike: power });
  };
  const chooseRef = useRef(chooseSpike);
  useEffect(() => {
    chooseRef.current = chooseSpike;
  });
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const { cue } = useGameFeedback();
  const menu = useGameMenu(board.phase !== 'over' && !error);
  useEffect(() => {
    if (ready) game.ratings = training.ratings;
  }, [ready, training.ratings, game]);
  const paused = (!walletReady && !walletFailed) || !ready || error || menu.paused || !focused;
  const analog = useRef(0);
  const keyboard = useRef(0);
  const vertical = useRef(0),
    keysZ = useRef(0);
  const depth = useCallback(() => keysZ.current || vertical.current, []);
  const endSet = useCallback((cancel: boolean) => releaseSet(game, cancel), [game]);
  const release = useCallback((cancel: boolean) => releaseSpike(game, cancel), [game]);
  const move = useCallback(() => keyboard.current || analog.current, []);
  const steer = useCallback((axis: number, z: number) => {
    vertical.current = z;
    analog.current = axis;
  }, []);
  const scene = useRef<ReturnType<typeof createScene> | null>(null);
  const ended = board.phase === 'over';
  useCompletedGame('volleyball', true, ended && !drill ? { won: board.point === 0 } : undefined);
  useEffect(() => {
    let active = true;
    storage
      .getItem(characterKey)
      .catch(() => null)
      .then((raw) => {
        if (active) setLook(readLook(raw));
      });
    return () => {
      active = false;
    };
  }, [storage]);
  const action = useCallback(
    (id: Action) => {
      if (!paused && scene.current) {
        if (id === 'spike') beginSpike(game);
        else press(game, id, move(), depth());
      }
    },
    [game, paused, move, depth],
  );
  useEffect(() => {
    keyboard.current = keysZ.current = 0;
    if (paused) {
      release(true);
      endSet(true);
    }
    if (paused || ended || Platform.OS !== 'web') return;
    const held = new Set<string>();
    const key = (e: KeyboardEvent) => {
      const name = bindings[e.code];
      const down = e.type === 'keydown';
      if (down && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && /^Digit[0-9]$/.test(e.code)) {
        chooseRef.current(spikeOrder[(Number(e.code.slice(-1)) + 9) % 10]);
        return;
      }
      if (!name || (down && (e.metaKey || e.ctrlKey || e.altKey))) return;
      e.preventDefault();
      if (e.repeat) return;
      if (name === 'left' || name === 'right' || name === 'up' || name === 'down') {
        if (down) {
          held.add(e.code);
          aimServe(
            game,
            name === 'left' ? -0.24 : name === 'right' ? 0.24 : 0,
            name === 'up' ? -0.2 : name === 'down' ? 0.2 : 0,
          );
        } else held.delete(e.code);
        keyboard.current = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'));
        keysZ.current = Number(held.has('ArrowDown')) - Number(held.has('ArrowUp'));
      } else if (down) action(name);
      else if (name === 'spike') release(false);
      else if (name === 'pass') endSet(false);
    };
    const blur = () => {
      held.clear();
      keyboard.current = keysZ.current = 0;
      release(true);
      endSet(true);
    };
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', key);
      window.removeEventListener('blur', blur);
    };
  }, [paused, action, game, release, endSet, ended]);
  useEffect(() => {
    if (!gl || !look) return;
    try {
      scene.current = createScene(gl, look, game.size, cast);
    } catch {
      setError(true);
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, [gl, look, game.size]);
  useEffect(() => {
    const canvas = scene.current;
    if (!canvas || paused || ended) return;
    let acc = 0,
      contacts = game.contacts,
      previous = '',
      point = game.point;
    const tick = (elapsed: number, away: boolean) => {
      // Keep real-time windows for serves, dives and timed powers.
      if (away) vertical.current = analog.current = keyboard.current = keysZ.current = 0;
      const impact = game.impact;
      const age = impact ? game.time - impact.time : 1;
      const slow =
        !reduced &&
        impact?.perfect &&
        age < 0.085 &&
        game.hit === 'Spike' &&
        !game.pending &&
        game.shot !== 'Tornado';
      const pace = slow ? 0.48 : rallySpeed(game);
      acc += elapsed * pace;
      while (acc >= court.step) {
        step(game, away ? 0 : move(), away ? 0 : depth(), runSpeed, pace);
        acc -= court.step;
      }
      if (contacts !== game.contacts) {
        contacts = game.contacts;
        if (!away) cue(game.hit === 'Spike' ? 'spike' : 'piece');
      }
      if (point !== game.point) {
        point = game.point;
        vertical.current = analog.current = keyboard.current = keysZ.current = 0;
        if (!away && point !== null) cue('chip');
      }
      const next = status(game);
      const key = JSON.stringify(next);
      if (previous !== key) {
        update(next);
        previous = key;
      }
      if (!away) canvas.draw(game, layout, reduced);
    };
    return runMatchClock(tick);
  }, [game, look, gl, paused, layout, cue, ended, move, depth, runSpeed, reduced]);

  return (
    <View style={s.page}>
      <View style={s.surface}>
        <Valley layout={layout} venue={options.venue} />
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <CourtBoundary onFailure={() => setError(true)}>
            <GLView style={StyleSheet.absoluteFill} onContextCreate={setGL} />
          </CourtBoundary>
        </View>
        <Net layout={layout} flex={reduced ? 0 : board.flex} />
        {board.call && (
          <View
            pointerEvents="none"
            style={[
              s.call,
              {
                left: width / 2 + board.call.x * layout.unit * (1 + (0.15 * board.call.z) / 3) - 31,
                top: Math.max(
                  48,
                  layout.ground +
                    (board.call.z * (board.call.z < 0 ? layout.back : layout.front)) / 3 -
                    2.17 * layout.unit -
                    30,
                ),
              },
            ]}
          >
            <Text style={s.callText}>{board.call.text}</Text>
          </View>
        )}
        <SafeAreaView style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <View style={{ flex: 1 }} pointerEvents="box-none">
            <View pointerEvents="none" style={[s.meter, { top: w < 615 ? 59 : 10, left: w < 615 ? 6 : 64 }]}>
              <View style={[s.fill, { width: `${board.energy}%` }]} />
              <Text style={s.energy}>
                {board.energy === 100
                  ? '100% Ready'
                  : `${board.energy}% · ${Math.ceil(((100 - board.energy) * court.rechargeSeconds) / 100)}s`}
              </Text>
            </View>
            {drill && (
              <Pressable style={[s.drills, { right: 60 }]} accessibilityRole="button" onPress={setup}>
                <Text style={s.energy}>Drills</Text>
              </Pressable>
            )}
            <Score opponent={opponent} board={board} compact={h < 445 || w < 500 || board.phase === 'live'} />
            <View style={s.buttons} pointerEvents="box-none">
              {menu.tools}
            </View>
            {!ended && !error && gl && look && (
              <Controls
                board={board}
                swapped={swapped}
                w={w}
                h={h}
                onAction={action}
                onRelease={release}
                onSetRelease={endSet}
                onChoose={chooseSpike}
                onPreview={(spike) => {
                  if (game.aiming) game.aiming.preview = spike;
                }}
                onMove={steer}
                paused={paused}
              />
            )}
          </View>
        </SafeAreaView>
        {(board.phase === 'point' || ended) && (
          <View style={[s.feedback, ended && s.over]} pointerEvents={ended ? 'auto' : 'none'}>
            <View style={s.result}>
              <Text style={s.title}>
                {drill
                  ? board.point === 0
                    ? 'Nice!'
                    : 'Try again'
                  : ended
                    ? board.point === 0
                      ? cup?.field.length === 2
                        ? 'Champions!'
                        : 'You win!'
                      : opponent + ' wins'
                    : game.last > 0 && board.point === (game.last < game.size ? 0 : 1)
                      ? cast[game.last].label + ' scores!'
                      : (board.point === 0 ? 'Blue' : opponent) + ' scores!'}
              </Text>
              {ended && (
                <>
                  <Text style={s.tally}>
                    {board.blue} – {board.red}
                  </Text>
                  <Text style={s.resultText}>
                    {saveFailed
                      ? 'Progress temporary'
                      : '+' + reward(board.point === 0) + ' ★  ·  ' + training.stars + ' total'}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
                    <Pressable accessibilityRole="button" style={s.restart} onPress={setup}>
                      <Text style={s.restartText}>Setup</Text>
                    </Pressable>
                    {cup ? (
                      board.point === 0 &&
                      cup.field.length > 2 && (
                        <Pressable accessibilityRole="button" style={s.restart} onPress={advance}>
                          <Text style={s.restartText}>Next round</Text>
                        </Pressable>
                      )
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        style={s.restart}
                        onPress={() => {
                          Object.assign(game, start(Date.now(), training.ratings, game.size, options), {
                            spike: game.spike,
                          });
                          vertical.current = analog.current = keyboard.current = keysZ.current = 0;
                          update(status(game));
                        }}
                      >
                        <Text style={s.restartText}>Play again</Text>
                      </Pressable>
                    )}
                    <Pressable accessibilityRole="button" style={s.restart} onPress={menu.leave}>
                      <Text style={s.restartText}>Back to {menu.place}</Text>
                    </Pressable>
                  </View>
                </>
              )}
            </View>
          </View>
        )}
        {error && (
          <View style={s.feedback}>
            <Text style={s.resultText}>
              3D graphics unavailable. Enable hardware acceleration and reopen Volleyball.
            </Text>
          </View>
        )}
      </View>
      {menu.dialog(
        <View style={s.settings}>
          <RunSpeed
            value={runSpeed}
            change={(value) => {
              setRunSpeed(value);
              setSpeedError(false);
              void AsyncStorage.setItem(speedKey, String(value)).catch(() => setSpeedError(true));
            }}
          />
          {speedError && <Text accessibilityRole="alert">Couldn’t save running speed on this device.</Text>}
          <Text style={s.explain}>
            Move on the {swapped ? 'left' : 'right'} · Actions on the {swapped ? 'right' : 'left'}
          </Text>
          <Text style={s.explain}>
            Drag in any direction to aim or run. Tap Float to serve or Jump then Spike near the top of the toss.
          </Text>
          <Text style={s.explain}>
            Use the yellow ring to judge where the ball will land. Tap Set for a quick arc or hold as the pass
            comes in for up to one second for full height. Jump at the net to block. Dive for low balls.
          </Text>
          <Text style={s.explain}>
            {game.spike} spike · Hold Spike and drag to a power to equip it. You can choose before serving.
          </Text>
          <Text style={s.explain}>
            Jump first. Tap Spike at contact or hold to aim and release at contact. Hit above your shoulders to
            use a charged power. Each special spike takes 20 seconds to recharge. A late swing hits the net. Aim
            Thunder’s real bolt for 1.5 seconds after contact. Shadow chooses its own landing spot.
          </Text>
          {Platform.OS === 'web' && (
            <Text style={s.explain}>
              Arrows move and aim · W jump · A dive · S bump / set · D spike · 1–9 and 0 select power
            </Text>
          )}
        </View>,
      )}
    </View>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#171940' },
  surface: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#188ceb',
    userSelect: 'none',
    ...{ touchAction: 'none' },
  },
  call: {
    position: 'absolute',
    width: 62,
    alignItems: 'center',
    backgroundColor: '#fff6cf',
    borderColor: '#152467',
    borderWidth: 2,
    borderRadius: 14,
    borderBottomRightRadius: 2,
    paddingVertical: 3,
  },
  callText: { fontFamily: 'Lilita', color: '#182467', fontSize: 15 },
  meter: {
    position: 'absolute',
    width: 100,
    height: 27,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#fff7b7',
    overflow: 'hidden',
    backgroundColor: '#161643',
    justifyContent: 'center',
  },
  fill: { position: 'absolute', height: '100%', backgroundColor: '#a65806' },
  energy: { fontFamily: 'Lilita', color: '#fffbd6', textAlign: 'center', fontSize: 14 },
  drills: {
    position: 'absolute',
    top: 4,
    minWidth: 57,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: '#1d2159',
    justifyContent: 'center',
  },
  buttons: {
    position: 'absolute',
    top: 5,
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scoreWrap: { position: 'absolute', top: 6, alignItems: 'center', alignSelf: 'center' },
  score: {
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#141642',
    borderWidth: 3,
    borderColor: '#141642',
    boxShadow: '0px 3px 0px #18236555',
  },
  team: { fontFamily: 'Lilita', color: '#fff', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14 },
  tally: { fontFamily: 'Lilita', fontSize: 31, color: '#fff', marginHorizontal: 13 },
  set: {
    fontSize: 11,
    paddingHorizontal: 13,
    paddingBottom: 4,
    fontWeight: '900',
    color: '#fff197',
    backgroundColor: '#141642',
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },
  feedback: { position: 'absolute', top: '25%', width: '100%', alignItems: 'center', justifyContent: 'center' },
  over: { top: 56, bottom: 0, backgroundColor: '#0b0f446b' },
  result: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 26,
    backgroundColor: '#18194ef5',
    borderRadius: 21,
    borderWidth: 3,
    borderColor: '#ffe186',
    gap: 8,
  },
  title: { fontFamily: 'Lilita', fontSize: 33, color: '#ffe066' },
  restart: {
    paddingHorizontal: 25,
    paddingVertical: 11,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: '#ffcb42',
  },
  restartText: { fontFamily: 'Lilita', fontSize: 23, color: '#282053' },
  resultText: { color: '#fff', fontSize: 17, padding: 20, backgroundColor: '#231b57' },
  settings: { backgroundColor: '#fff', borderRadius: 16, padding: 15, gap: 8 },
  explain: { fontSize: 16, color: '#2c3160', fontWeight: '600' },
});
