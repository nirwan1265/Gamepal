import { Component, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
  aimServe,
  court,
  press,
  start,
  step,
  type Action,
} from '@/src/games/volleyball/engine';

const controlKey = 'gamepal.volleyball.swap.v1';
const team = ['Blue', 'Red'];
function Score({ board: b, compact }: { board: BoardStatus; compact: boolean }) {
  return (
    <View pointerEvents="none" style={s.scoreWrap}>
      <View
        style={s.score}
        accessibilityLiveRegion="polite"
        accessible
        accessibilityLabel={`Blue ${b.blue}, Red ${b.red}`}
      >
        <Text style={[s.team, { backgroundColor: '#1564de', fontSize: compact ? 15 : 20 }]}>
          {!b.server ? '● ' : ''}BLUE
        </Text>
        <Text style={[s.tally, { fontSize: compact ? 22 : 28 }]}>
          {b.blue} – {b.red}
        </Text>
        <Text style={[s.team, { backgroundColor: '#df254c', fontSize: compact ? 15 : 20 }]}>
          RED{b.server ? ' ●' : ''}
        </Text>
      </View>
      {b.phase !== 'live' && <Text style={s.set}>FIRST TO {court.points}</Text>}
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
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const w = width - insets.left - insets.right,
    h = height - insets.top - insets.bottom;
  const layout = useMemo(
    () => panorama(width, height, Math.max(insets.left, insets.right), insets.bottom),
    [width, height, insets.left, insets.right, insets.bottom],
  );
  const storage = useSaveStore();
  const [look, setLook] = useState<Look>();
  const [gl, setGL] = useState<ExpoWebGLRenderingContext>();
  const [error, setError] = useState(false);
  const [swapped, setSwapped] = useState(false);
  const {
    data: { training },
    ready,
    saveFailed,
  } = useProgress();
  const [game, setGame] = useState(() => start(Date.now(), training.ratings, 3));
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
  const [foreground, setForeground] = useState(true);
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
  const paused = (!walletReady && !walletFailed) || !ready || error || menu.paused || !focused || !foreground;
  const analog = useRef(0);
  const keyboard = useRef(0);
  const vertical = useRef(0),
    keysZ = useRef(0);
  const depth = useCallback(() => keysZ.current || vertical.current, []);
  const release = useCallback((cancel: boolean) => releaseSpike(game, cancel), [game]);
  const move = useCallback(() => keyboard.current || analog.current, []);
  const steer = useCallback((axis: number, z: number) => {
    vertical.current = z;
    analog.current = axis;
  }, []);
  const scene = useRef<ReturnType<typeof createScene> | null>(null);
  const ended = board.phase === 'over';
  useCompletedGame('volleyball', true, ended ? { won: board.point === 0 } : undefined);
  useEffect(() => {
    let active = true;
    storage
      .getItem(characterKey)
      .catch(() => null)
      .then((raw) => {
        if (active) setLook(readLook(raw));
      });
    AsyncStorage.getItem(controlKey)
      .then((saved) => {
        if (active) setSwapped(saved === 'yes');
      })
      .catch(() => {});
    const sub = AppState.addEventListener('change', (next) => setForeground(next === 'active'));
    return () => {
      active = false;
      sub.remove();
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
    if (paused) release(true);
    if (paused || ended || Platform.OS !== 'web') return;
    const held = new Set<string>();
    const key = (e: KeyboardEvent) => {
      const name = bindings[e.code];
      const down = e.type === 'keydown';
      if (down && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && /^Digit[1-8]$/.test(e.code)) {
        chooseRef.current(spikeOrder[Number(e.code.slice(-1)) - 1]);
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
    };
    const blur = () => {
      held.clear();
      keyboard.current = keysZ.current = 0;
      release(true);
    };
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', key);
      window.removeEventListener('blur', blur);
    };
  }, [paused, action, game, release, ended]);
  useEffect(() => {
    if (!gl || !look) return;
    try {
      scene.current = createScene(gl, look, game.size);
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
    let frame = 0,
      last = 0,
      acc = 0,
      contacts = game.contacts,
      previous = '',
      point = game.point;
    const tick = (now: number) => {
      if (last) acc += Math.min(0.1, (now - last) / 1000);
      last = now;
      while (acc >= court.step) {
        step(game, move(), depth());
        acc -= court.step;
      }
      if (contacts !== game.contacts) {
        contacts = game.contacts;
        cue('piece');
      }
      if (point !== game.point) {
        point = game.point;
        vertical.current = analog.current = keyboard.current = keysZ.current = 0;
        if (point !== null) cue('chip');
      }
      const next = status(game);
      const key = JSON.stringify(next);
      if (previous !== key) {
        update(next);
        previous = key;
      }
      canvas.draw(game, layout);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [game, look, gl, paused, layout, cue, ended, move, depth]);

  return (
    <View style={s.page}>
      <View style={s.surface}>
        <Valley layout={layout} />
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <CourtBoundary onFailure={() => setError(true)}>
            <GLView style={StyleSheet.absoluteFill} onContextCreate={setGL} />
          </CourtBoundary>
        </View>
        <Net layout={layout} />
        <SafeAreaView style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <View style={{ flex: 1 }} pointerEvents="box-none">
            <Score board={board} compact={h < 445 || w < 500 || board.phase === 'live'} />
            {board.serving && !board.blue && !board.red && (
              <View style={[s.formats, w >= 690 ? { top: 5, right: 62 } : { top: 59 }]}>
                {([3, 2] as const).map((size) => (
                  <Pressable
                    key={size}
                    accessibilityRole="radio"
                    accessibilityLabel={size + 'v' + size}
                    aria-checked={game.size === size}
                    style={[s.format, game.size === size && s.selected]}
                    onPress={() => {
                      if (game.phase !== 'serve' || game.contacts || game.size === size) return;
                      const next = start(game.seed, game.ratings, size);
                      next.spike = game.spike;
                      next.aim = game.aim;
                      next.aimZ = game.aimZ;
                      setGame(next);
                      update(status(next));
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: 'Lilita',
                        color: game.size === size ? '#171940' : '#fff',
                        fontSize: 16,
                      }}
                    >
                      {game.size === size ? '✓ ' : ''}
                      {size}v{size}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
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
                {ended ? (board.point === 0 ? 'You win!' : 'Red wins') : team[board.point!] + ' scores!'}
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
                  <Pressable
                    accessibilityRole="button"
                    style={s.restart}
                    onPress={() => {
                      Object.assign(game, start(Date.now(), training.ratings, game.size), {
                        spike: game.spike,
                      });
                      vertical.current = analog.current = keyboard.current = keysZ.current = 0;
                      update(status(game));
                    }}
                  >
                    <Text style={s.restartText}>Play again</Text>
                  </Pressable>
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
          <View style={s.row}>
            <Text style={s.settingTitle}>Swap volleyball controls</Text>
            <Switch
              accessibilityLabel="Swap volleyball controls"
              value={swapped}
              onValueChange={(v) => {
                setSwapped(v);
                void AsyncStorage.setItem(controlKey, v ? 'yes' : 'no').catch(() => {});
              }}
            />
          </View>
          <Text style={s.explain}>
            Move on the {swapped ? 'left' : 'right'} · Actions on the {swapped ? 'right' : 'left'}
          </Text>
          <Text style={s.explain}>
            Drag in any direction to aim or run. Tap Float to serve or Jump then Spike near the top of the toss.
          </Text>
          <Text style={s.explain}>
            Follow the yellow mark. Bump or Set as the ball drops. Jump at the net to block. Dive for low balls.
          </Text>
          <Text style={s.explain}>
            {game.spike} spike · Hold Spike and drag to a power to equip it. You can choose before serving.
          </Text>
          <Text style={s.explain}>
            Tap Spike to use your equipped power. Hold Spike and steer the dots with the stick, then release
            before the ball falls. For Thunder, steer for 1.5 seconds after contact.
          </Text>
          {Platform.OS === 'web' && (
            <Text style={s.explain}>
              Arrows move and aim · W jump · A dive · S bump / set · D spike · 1–8 select power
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
  formats: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    borderRadius: 22,
    backgroundColor: '#141642',
  },
  format: { minHeight: 44, width: 76, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  selected: { backgroundColor: '#ffce49' },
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
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  settingTitle: { fontSize: 18, fontWeight: '900', color: '#191442', flex: 1 },
  explain: { fontSize: 16, color: '#2c3160', fontWeight: '600' },
});
