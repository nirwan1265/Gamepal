import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AppState,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useJoystick } from '@/src/hooks/useJoystick';
import { useFocusEffect } from 'expo-router';
import { useWallet } from '@/src/arcade/WalletProvider';
import { reward } from '@/src/arcade/training';
import { useProgress, useCompletedGame } from '@/src/arcade/ProgressProvider';
import { useSaveStore } from '@/src/account/AccountProvider';
import { characterKey, readLook, type Look } from '@/src/character/catalog';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useGameMenu } from '@/src/components/useGameMenu';
import { GamePad } from '@/src/components/sports/GamePad';
import { SpikeButton } from '@/src/components/volleyball/SpikeButton';
import { kits, shotOrder, type Shot } from '@/src/games/football/shots';
import { scene, layout } from '@/src/components/football/render';
import {
  attacking,
  bindings,
  press,
  release,
  start,
  step,
  clearInput,
  power,
  rules,
  type Match,
  type Action,
} from '@/src/games/football/engine';

const guide = [
  'Attack right. Move with the stick or arrows. The yellow arrow follows the player you control.',
  'Hold Sprint (A) for a burst. Aim at a teammate and tap Pass (S) or Lob (W). A dotted ring marks the short pass.',
  'Tap Shoot (D) or hold, steer up or down and release. Drag to a power or press 1–8. Normal shots are always available.',
  'Defend with Switch (S), hold Press (W) to chase, or time a Tackle (D). Keepers play automatically.',
  'First to five or ahead after 90 seconds wins. Ties go to golden goal.',
];
function hud(g: Match) {
  const t = Math.ceil(g.remaining),
    attack = attacking(g),
    score = g.score;
  const time =
    g.phase === 'over' ? 'FT' : t ? Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') : 'Golden goal';
  const ready = g.phase === 'kickoff' && g.kickoff === 0;
  const hint = ready
    ? 'Move or pass to kick off  ›'
    : g.phase === 'kickoff'
      ? 'Red kicks off'
      : g.charging
        ? (g.cooldown > 0 ? 'Normal   ·   ' : 'Aim ↑ ↓   ·   ') + Math.round(g.charge * 100) + '%'
        : g.notice
          ? g.message
          : g.cooldown > 0
            ? g.equipped + '  ·  ' + Math.ceil(g.cooldown) + 's'
            : attack
              ? g.equipped + ' shot'
              : 'Defend';
  return {
    phase: g.phase,
    attack,
    shot: power(g),
    blue: score[0],
    red: score[1],
    time,
    hint,
    charging: g.charging,
    keeper: g.owner === 0,
    tackle: g.tackle > 0,
    press: g.pressure,
    dash: g.sprint && !g.exhausted,
    won: score[0] > score[1],
  };
}
class GraphicsBoundary extends Component<{ children: ReactNode; fail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export default function Football() {
  const { width, height } = useWindowDimensions(),
    insets = useSafeAreaInsets();
  const w = width - insets.left - insets.right,
    h = height - insets.top - insets.bottom;
  const field = useMemo(() => layout(width, height), [width, height]);
  const store = useSaveStore(),
    { cue } = useGameFeedback();
  const { gear, wear, ready: loaded, failed } = useWallet();
  const { ready, saveFailed } = useProgress();
  const [look, setLook] = useState<Look>(),
    [gl, setGL] = useState<ExpoWebGLRenderingContext>();
  const [error, setError] = useState(false),
    [focused, focus] = useState(false),
    [visible, show] = useState(true);
  const [swapped] = useJoystick();
  const [game] = useState(() => start(Date.now(), gear.shot));
  const [board, update] = useState(() => hud(game));
  const ended = board.phase === 'over',
    goal = board.phase === 'goal';
  const menu = useGameMenu(!ended && !error);
  const paused = (!loaded && !failed) || !ready || error || !focused || !visible || menu.paused;
  useCompletedGame('football', true, ended ? { won: board.won } : undefined);
  useFocusEffect(
    useCallback(() => {
      focus(true);
      return () => focus(false);
    }, []),
  );
  useEffect(() => {
    let active = true;
    store
      .getItem(characterKey)
      .catch(() => null)
      .then((raw) => {
        if (active) setLook(readLook(raw));
      });
    const sub = AppState.addEventListener('change', (s) => show(s === 'active'));
    return () => {
      active = false;
      sub.remove();
    };
  }, [store]);
  useEffect(() => {
    game.equipped = gear.shot;
    update(hud(game));
  }, [game, gear.shot]);
  const choose = (s: Shot) => {
    game.equipped = s;
    if (gear.shot !== s) void wear({ shot: s });
  };
  const select = useRef(choose),
    preview = useRef<Shot | undefined>(undefined);
  useEffect(() => {
    select.current = choose;
  });
  const input = useRef({ x: 0, z: 0, keys: new Set<string>() }).current;
  const steer = useCallback(
    (x: number, z: number) => {
      input.x = x;
      input.z = z;
    },
    [input],
  );
  const axis = useCallback(
    () => Number(input.keys.has('ArrowRight')) - Number(input.keys.has('ArrowLeft')) || input.x,
    [input],
  );
  const depth = useCallback(
    () => Number(input.keys.has('ArrowDown')) - Number(input.keys.has('ArrowUp')) || input.z,
    [input],
  );
  const reset = useCallback(() => {
    input.keys.clear();
    preview.current = undefined;
    steer(0, 0);
    clearInput(game);
  }, [game, input, steer]);
  const down = useCallback(
    (a: Action) => {
      if (!paused && gl && look) press(game, a, axis(), depth());
    },
    [game, gl, look, paused, axis, depth],
  );
  const up = useCallback(
    (a: Action, cancel = false) => release(game, a, depth(), cancel || paused),
    [game, depth, paused],
  );
  useEffect(() => {
    if (paused || ended) reset();
    if (Platform.OS !== 'web' || paused || ended) return;
    function key(e: KeyboardEvent) {
      const held = e.type === 'keydown';
      if (held && (e.altKey || e.metaKey || e.ctrlKey || e.repeat)) return;
      if (held && /^Digit[1-8]$/.test(e.code)) {
        select.current(shotOrder[Number(e.code.slice(-1)) - 1]);
        return;
      }
      if (e.code.startsWith('Arrow')) {
        if (held) input.keys.add(e.code);
        else input.keys.delete(e.code);
      } else if (bindings[e.code]) {
        if (held) down(bindings[e.code]);
        else up(bindings[e.code]);
      } else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);
    window.addEventListener('blur', reset);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', key);
      window.removeEventListener('blur', reset);
    };
  }, [paused, ended, down, up, input, reset]);
  const canvas = useRef<ReturnType<typeof scene> | null>(null);
  useEffect(() => {
    if (!gl || !look || (!loaded && !failed)) return;
    try {
      canvas.current = scene(gl, look, gear.kit);
    } catch {
      setError(true);
    }
    return () => {
      canvas.current?.dispose();
      canvas.current = null;
    };
  }, [gl, look, gear.kit, loaded, failed]);
  useEffect(() => {
    const draw = canvas.current;
    if (!draw || paused || ended) return;
    let last = 0,
      acc = 0,
      frame = 0,
      drawn = false,
      lastSprint = false,
      previous = '',
      event = game.event,
      goals = game.goals;
    const tick = (now: number) => {
      if (last) acc += Math.min(0.1, (now - last) / 1000) * (game.charging && game.charge < 1 ? 0.55 : 1);
      last = now;
      while (acc >= rules.step) {
        step(game, axis(), depth());
        acc -= rules.step;
      }
      if (event !== game.event) {
        event = game.event;
        cue('piece');
      }
      if (goals !== game.goals) {
        goals = game.goals;
        reset();
        cue('chip');
      }
      const next = hud(game),
        key = JSON.stringify(next);
      if (previous !== key) {
        previous = key;
        update(next);
      }
      // The opening formation is static. Skip drawing the team again while idle.
      if (!drawn || game.phase !== 'kickoff' || game.goals || game.sprint !== lastSprint) {
        draw.draw(game, field, axis(), depth(), preview.current);
        drawn = true;
        lastSprint = game.sprint;
      }
      if (!game.charging) preview.current = undefined;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paused, ended, game, gl, look, gear.kit, field, axis, depth, cue, reset, loaded, failed]);
  const labels = board.attack ? ['Lob', 'Sprint', 'Shoot', 'Pass'] : ['Press', 'Sprint', 'Tackle', 'Switch'];
  const small = w < 620;
  return (
    <View style={s.page}>
      <Image
        source={require('../../assets/arcade/football-court.jpg')}
        resizeMode="stretch"
        style={{ width: field.w, height: field.h }}
      />
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <GraphicsBoundary fail={() => setError(true)}>
          <GLView style={StyleSheet.absoluteFill} onContextCreate={setGL} />
        </GraphicsBoundary>
      </View>
      <SafeAreaView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <View style={{ flex: 1 }} pointerEvents="box-none">
          <View pointerEvents="none" style={s.score}>
            <Text style={[s.team, { backgroundColor: kits[gear.kit].shirt }]}>
              {small ? 'YOU' : 'YOU  ›'} {board.blue}
            </Text>
            <Text style={s.clock}>{board.time}</Text>
            <Text style={[s.team, { backgroundColor: '#cf2242' }]}>{board.red} RED</Text>
          </View>
          {board.charging && !ended && (
            <Text pointerEvents="none" style={s.aim}>
              {board.hint}
            </Text>
          )}
          <View style={s.tools} pointerEvents="box-none">
            {menu.tools}
          </View>
          {!ended && !goal && !error && gl && look && (
            <GamePad
              w={w}
              h={h}
              paused={paused}
              swapped={swapped}
              onMove={steer}
              frozen={false}
              hint={board.charging ? '' : board.hint}
              actions={(['lob', 'sprint', 'shoot', 'pass'] as const).map((a, i) => ({
                label: labels[i],
                press: () => down(a),
                release: (cancel) => up(a, cancel),
                disabled: a === 'shoot' && !board.attack && board.tackle,
                highlight: a === 'sprint' ? board.dash : a === 'lob' ? board.press : false,
                control:
                  a === 'shoot' && board.attack
                    ? (size, spacing, pad) => (
                        <SpikeButton
                          label="Shoot"
                          options={shotOrder}
                          size={size}
                          spacing={spacing}
                          pad={pad}
                          width={w}
                          swapped={swapped}
                          disabled={paused || board.keeper}
                          active={board.charging}
                          tossing={false}
                          equipped={board.shot}
                          press={() => down('shoot')}
                          release={(cancel) => up('shoot', cancel)}
                          choose={choose}
                          preview={(s) => {
                            preview.current = s;
                          }}
                        />
                      )
                    : undefined,
              }))}
            />
          )}
        </View>
      </SafeAreaView>
      {(goal || ended || error) && (
        <View style={[s.cover, ended && s.dim]} pointerEvents={ended ? 'box-none' : 'none'}>
          <View style={s.panel}>
            <Text style={s.heading}>
              {error
                ? '3D graphics unavailable'
                : ended
                  ? board.won
                    ? 'You win!'
                    : 'Red wins'
                  : game.kickoff === 1
                    ? 'GOAL!'
                    : 'Red scores!'}
            </Text>
            {ended && (
              <>
                <Text style={s.scoreline}>
                  {board.blue} – {board.red}
                </Text>
                <Text style={s.reward}>
                  {saveFailed ? 'Progress temporary' : '+' + reward(board.won) + ' ★'}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  style={s.replay}
                  onPress={() => {
                    reset();
                    Object.assign(game, start(Date.now(), game.equipped));
                    update(hud(game));
                  }}
                >
                  <Text style={s.replayText}>Play again</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      )}
      {menu.dialog(
        <View style={s.options}>
          {guide.map((txt) => (
            <Text key={txt} style={s.copy}>
              {txt}
            </Text>
          ))}
        </View>,
      )}
    </View>
  );
}
const s = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#0b1131',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    userSelect: 'none',
    ...{ touchAction: 'none' },
  },
  aim: {
    position: 'absolute',
    alignSelf: 'center',
    top: 48,
    color: '#fff6bd',
    fontFamily: 'Lilita',
    fontSize: 16,
    backgroundColor: '#100f34e0',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 3,
  },
  tools: {
    position: 'absolute',
    top: 6,
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  score: {
    position: 'absolute',
    top: 6,
    alignSelf: 'center',
    backgroundColor: '#100f34',
    borderRadius: 15,
    borderWidth: 3,
    borderColor: '#120f31',
    flexDirection: 'row',
    alignItems: 'center',
    boxShadow: '0px 3px 0px #0b143880',
  },
  team: {
    fontFamily: 'Lilita',
    fontSize: 18,
    color: 'white',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  clock: { fontFamily: 'Lilita', fontSize: 18, color: '#fff1ad', paddingHorizontal: 12 },
  cover: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  dim: { backgroundColor: '#09092d78', top: 57 },
  panel: {
    backgroundColor: '#131039f2',
    borderColor: '#ffcc40',
    borderRadius: 23,
    borderWidth: 3,
    paddingVertical: 12,
    paddingHorizontal: 28,
    alignItems: 'center',
    gap: 5,
  },
  heading: { fontFamily: 'Lilita', color: '#ffec76', fontSize: 36 },
  scoreline: { fontFamily: 'Lilita', color: 'white', fontSize: 34 },
  reward: { color: '#ffdf6a', fontSize: 20, fontWeight: '900' },
  replay: {
    minHeight: 46,
    paddingHorizontal: 25,
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: '#ffcf3a',
    marginTop: 6,
  },
  replayText: { fontFamily: 'Lilita', color: '#261952', fontSize: 22 },
  options: { padding: 16, borderRadius: 18, backgroundColor: 'white', gap: 10 },
  copy: { fontWeight: '500', fontSize: 16, color: '#291c4c' },
});
