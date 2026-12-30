import { runMatchClock } from '@/src/hooks/matchClock';
import { FrenzyField } from '@/src/components/football/Frenzy';
import { useItem } from '@/src/games/football/engine';
import { available, readPowers, type Item } from '@/src/games/football/frenzy';
import { useLoungeCast } from '@/src/lounge/useLoungeMatch';
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { levels, type Level } from '@/src/games/opponentPowers';
import { formations, type Formation } from '@/src/games/football/formations';
import { ActionGear } from '@/src/components/football/ActionGear';
import { PowerButton, PowerPicker } from '@/src/components/football/PowerButton';
import { ShotMeter } from '@/src/components/football/ShotMeter';
import { TacticSwitch } from '@/src/components/football/TacticSwitch';
import { FormationPicker } from '@/src/components/football/FormationPicker';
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
import { bibs, shotOrder, type Shot } from '@/src/games/football/shots';
import { entranceDuration } from '@/src/components/football/entrance';
import { follow, layout, magnification, openingCamera } from '@/src/components/football/camera';
import { scene } from '@/src/components/football/render';
import {
  attacking,
  bindings,
  press,
  release,
  start,
  setFormation,
  setTactic,
  setHoldTime,
  passPower,
  shotDirection,
  step,
  clearInput,
  power,
  rules,
  type Match,
  type Action,
} from '@/src/games/football/engine';

import { canFinish } from '@/src/games/football/aerial';

const powerKey = 'gamepal.football.powers.v1';
const powerKeys: Record<string, number> = { KeyQ: 0, KeyW: 1, KeyE: 2 };
const levelKey = 'gamepal.football.difficulty.v1';
const formationKey = 'gamepal.football.formation.v1';
const guide = [
  'You wear yellow. Attack right. Move with the stick or arrows. The yellow arrow follows the player you control.',
  'Tap Power to equip your choices. Swipe left (Q) for defense, up (W) for pass or right (E) for shot. Swipe down to cancel.',
  'Defense and pass recharge in 25 seconds. Special shots share a 30-second timer. You can equip a boost in either attacking slot.',
  'Three boxes appear every five seconds. A shield protects a player for five seconds after a hit. Keepers are protected.',
  'Use the left edge icons. Shield defends, sliders balance the team and double arrows push forward.',
  'Drag a little to jog. Push to the rim to sprint, or hold Shift with the arrows. Ease off before turning.',
  'Tap Pass (S) or Lob (A) to find a teammate. Follow shots in for rebounds off the keeper’s gloves.',
  'Hold Pass or Lob for a through ball. Tap during a pass to play the next ball first time, after the double-tap window.',
  'Double-tap Pass or Lob for a one-two. Hold the second press for a longer return run.',
  'Aim toward your keeper and pass back. Move with the ball, then pass or lob. Your keeper sprints back automatically.',
  'Keep running as you hold Shoot (D). Release near red for a powerful curl. The last quarter takes just 0.1 seconds before the meter resets at one second.',
  'While holding, steer left or right to bend. Add up to loft or down to keep it low. Drag from Shoot or press 1–8 for powers.',
  'Switch (S), tap Tackle (D) for a short poke or Slide (A) feet first for more reach.',
  'Fouls in your box give away a penalty. Elsewhere the other team gets a free kick.',
  'Turn around the ball with the stick or arrows. Near goal, wait for the wall before passing, lobbing or shooting.',
  'For a throw-in, aim with the stick or arrows. Pass (S) throws short, Lob (A) throws high. Hold to reach farther.',
  'Defending a high corner? Let your marker track the runner. Tap Tackle (D) as the cross drops and aim up or down to clear.',
  'On corners, aim up or down for a runner. Tap Lob for a high cross or hold for a lower one. Aim right to lead or left to play behind.',
  'Tap Shoot anytime during a cross to hit it first time. Ball height and position decide the finish.',
  'The offender runs to the dugout for 5 seconds of play, then 10 on repeat fouls.',
  'The 90-second game also ends at five goals. Longer games run to full time. Ties go to golden goal.',
];
function hud(g: Match, ball = { left: 0.5, top: 0.5 }, x = 0, z = 0) {
  const { side, height } = shotDirection(x, z);
  const percent = Math.round((g.charging ? g.charge : passPower(g)) * 100);
  const held = g.charging ? 'shoot' : g.passHold?.kind;
  const passHint = g.phase === 'throwIn' ? (held === 'lob' ? 'High throw' : 'Short throw') : g.exchange?.destination ? 'One-two' : held === 'lob' ? 'Lob' : 'Pass';
  const direction = side < 0 ? ' left' : side > 0 ? ' right' : '';
  const t = Math.ceil(g.remaining),
    attack = attacking(g),
    score = g.score;
  const time =
    g.phase === 'over'
      ? 'FT'
      : t
        ? Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')
        : 'Golden goal';
  function matchHint() {
    if (g.phase === 'kickoff') return g.kickoff === 0 ? 'Move or pass to kick off  ›' : 'Orange kicks off';
    if (g.charging) return height + direction + '  ·  ' + percent + '%';
    if (g.passHold) return passHint + '  ·  ' + percent + '%';
    if (g.phase === 'penalty') return attack ? 'Penalty · Aim and shoot' : 'Orange penalty';
    if (g.phase === 'throwIn') return attack ? 'Throw-in · Aim and pass or lob' : 'Orange throw-in';
    if (g.phase === 'corner') return attack ? 'Corner · Aim and lob or pass' : 'Orange corner';
    if (g.phase === 'freeKick' && g.message === 'Ball out · kick-in') return attack ? 'Your kick-in' : 'Orange kick-in';
    if (g.wall && g.delay) return 'Wall forming…';
    if (g.phase === 'freeKick') return attack ? 'Turn with stick · Pass, lob or shoot' : 'Orange free kick';
    if (g.owner === 0) return 'Keeper · Move, pass or lob';
    if (g.corner?.challenge && !attack && g.corner.challenge.id === g.selected)
      return g.corner.timed ? 'Heading clear' : g.flight && g.flight.duration * rules.headerFraction - g.flight.age <= rules.headerWindow ? 'Tap Tackle (D) to head clear' : 'Watch the cross';
    if (g.attempt) return g.attempt.kind;
    if (attack && canFinish(g)) return 'Shoot for a first-time finish';
    if (g.notice) return g.message;
    if (attack && g.frenzy.timers[0][2] > 0) return 'Special shot · ' + Math.ceil(g.frenzy.timers[0][2]) + 's';
    return attack ? g.equipped + ' shot' : 'Defend';
  }
  return {
    phase: g.net ? 'goal' as const : g.phase,
    forming: !!g.wall && g.delay > 0,
    attack,
    tactic: g.tactic,
    fadeTactics: ball.left < 0.14 && ball.top > 0.28,

    fadeLeft: (!!g.corner && !attack) || (ball.top > 0.55 && ball.left < 0.26),
    fadeRight: (!!g.corner && attack) || (ball.top > 0.55 && ball.left > 0.74),
    shot: power(g),
    usable: g.frenzy.slots[0].map(item => available(g, 0, item)),
    timers: g.frenzy.timers[0].map(Math.ceil),
    home: score[0],
    away: score[1],
    time,
    hint: matchHint(),
    charging: g.charging,
    held,
    percent,
    keeper: g.owner === 0 && g.phase !== 'freeKick',
    tackle: g.tackle > 0,
    penalties: g.players
      .filter((p) => p.bench)
      .map(
        (p) =>
          (p.side ? 'Orange' : 'You') +
          ' #' +
          ((p.id % rules.teamSize) + 1) +
          ' · ' +
          (p.bench === 'returning' ? 'Returning' : Math.ceil(p.out) + 's'),
      )
      .join('   '),
    tackling: g.players[g.selected].challengeTime > 0,
    sliding: g.players[g.selected].sliding,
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
  const camera = useRef(openingCamera());
  const cast = useLoungeCast(rules.striker);
  const [view] = useState(() => ({
    x: new Animated.Value(0),
    y: new Animated.Value(0),
    scale: new Animated.Value(1 / magnification),
  }));
  const store = useSaveStore(),
    { cue } = useGameFeedback();
  const { gear, wear, ready: loaded, failed } = useWallet();
  const {
    ready,
    saveFailed,
    data: { training },
  } = useProgress();
  const [look, setLook] = useState<Look>(),
    [gl, setGL] = useState<ExpoWebGLRenderingContext>();
  const [error, setError] = useState(false),
    [focused, focus] = useState(false);
  const [swapped] = useJoystick();
  const [game] = useState(() => start(Date.now(), 'Normal', training.ratings));
  const [picking, setPicking] = useState(false);
  const powersEdited = useRef(false);
  const [seconds, setSeconds] = useState<number>(game.remaining);
  const [level, selectLevel] = useState<Level>(game.difficulty);
  const levelEdited = useRef(false);
  const [formation, selectFormation] = useState<Formation>(game.formation);
  const [formationError, saveError] = useState(false);
  const formationEdited = useRef(false);
  function chooseFormation(name: Formation) {
    formationEdited.current = true;
    selectFormation(name);
    setFormation(game, name);
    saveError(false);
    void AsyncStorage.setItem(formationKey, name).catch(() => saveError(true));
  }
  const paintField = useRef<((frame: number) => void) | null>(null);
  const [board, update] = useState(() => hud(game));
  const entrance = useRef(0);
  const reducedMotion = useRef(false);
  useEffect(() => {
    const sync = (enabled: boolean) => {
      reducedMotion.current = enabled;
    };
    void AccessibilityInfo.isReduceMotionEnabled()
      .then(sync)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', sync);
    return () => sub.remove();
  }, []);
  const ended = board.phase === 'over',
    goal = board.phase === 'goal';
  const menu = useGameMenu(!ended && !error);
  const paused = picking || (!loaded && !failed) || !ready || error || !focused || menu.paused;
  useCompletedGame('football', true, ended ? { won: board.won, seconds } : undefined);
  useFocusEffect(
    useCallback(() => {
      focus(true);
      return () => focus(false);
    }, []),
  );
  useEffect(() => {
    let active = true;
    void Promise.all([
      store.getItem(characterKey).catch(() => null),
      AsyncStorage.getItem(levelKey).catch(() => null),
      AsyncStorage.getItem(formationKey).catch(() => null),
      AsyncStorage.getItem(powerKey).catch(() => null),
    ]).then(([raw, savedLevel, saved, savedPowers]) => {
      if (!active) return;
      if (!powersEdited.current) game.frenzy.slots[0] = readPowers(savedPowers);
      const difficulty = levels.find((v) => v === savedLevel);
      if (difficulty && !levelEdited.current) {
        game.difficulty = difficulty;
        selectLevel(difficulty);
      }
      const name = formations.find((f) => f === saved);
      if (name && !formationEdited.current) {
        setFormation(game, name);
        selectFormation(name);
      }
      setLook(readLook(raw));
    });
    return () => {
      active = false;
    };
  }, [store, game]);
  useEffect(() => {
    game.ratings = training.ratings;

    update(hud(game));
  }, [game, gear.shot, training.ratings]);
  const choose = (s: Shot) => {
    game.equipped = s;
    if (gear.shot !== s) void wear({ shot: s });
  };
  const select = useRef(choose),
    preview = useRef<Shot | undefined>(undefined);
  useEffect(() => {
    select.current = choose;
  });
  const holdStart = useRef(0);
  const input = useRef({ x: 0, z: 0, fast: false, keys: new Set<string>() }).current;
  const steer = useCallback(
    (x: number, z: number, sprint = false) => {
      input.fast = sprint;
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
  function equip(slot: number, item: Item) {
    powersEdited.current = true;
    game.frenzy.slots[0][slot] = item;
    update(hud(game));
    void AsyncStorage.setItem(powerKey, JSON.stringify(game.frenzy.slots[0])).catch(() => saveError(true));
  }
  const activate = useCallback((slot: number) => {
    if (paused || !gl || !look) return;
    if (!useItem(game, slot, 0, slot ? axis() : 0, slot ? depth() : 0)) {
      const remaining = Math.ceil(game.frenzy.timers[0][slot]);
      game.message = remaining ? game.frenzy.slots[0][slot] + ' · ' + remaining + 's'
        : game.phase !== 'play' ? 'Wait for live play'
        : game.owner < 0 ? 'Wait for possession'
        : game.players[game.owner].keeper ? 'Keeper protected'
        : !slot && game.players[game.owner].immune ? 'Player shielded'
        : !slot && attacking(game) ? 'Use while defending'
        : slot && !attacking(game) ? 'Use with the ball' : 'Power unavailable';
      game.notice = 0.9;
    }
  }, [game, paused, gl, look, axis, depth]);
  const reset = useCallback(() => {
    input.keys.clear();
    preview.current = undefined;
    steer(0, 0);
    clearInput(game);
  }, [game, input, steer]);
  const down = useCallback(
    (a: Action) => {
      if (paused || !gl || !look) return;
      if (game.charging || game.passHold) return;
      press(game, a, axis(), depth());
      if (game.charging || game.passHold) holdStart.current = performance.now();
    },
    [game, gl, look, paused, axis, depth],
  );
  const up = useCallback(
    (a: Action, cancel = false) => {
      if ((a === 'shoot' && game.charging) || a === game.passHold?.kind)
        setHoldTime(game, (performance.now() - holdStart.current) / 1000);
      release(game, a, depth(), cancel || paused, axis());
    },
    [game, depth, axis, paused],
  );
  useEffect(() => {
    if (paused || ended) reset();
    if (Platform.OS !== 'web' || paused || ended) return;
    function key(e: KeyboardEvent) {
      const held = e.type === 'keydown';
      if (held && (e.altKey || e.metaKey || e.ctrlKey || e.repeat)) return;
      if (e.code in powerKeys) {
        if (held) activate(powerKeys[e.code]);
        e.preventDefault();
        return;
      }
      if (held && /^Digit[1-8]$/.test(e.code)) {
        select.current(shotOrder[Number(e.code.slice(-1)) - 1]);
        return;
      }
      if (e.code.startsWith('Arrow') || bindings[e.code] === 'sprint') {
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
  }, [activate, paused, ended, down, up, input, reset, game, axis, depth]);
  const canvas = useRef<ReturnType<typeof scene> | null>(null);
  useEffect(() => {
    if (!gl || !look || (!loaded && !failed)) return;
    try {
      canvas.current = scene(gl, look, gear.kit, cast);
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
    let acc = 0,
      drawn = false,
      lastSprint = false,
      previous = '',
      event = game.event,
      goals = game.goals;
    const tick = (elapsed: number, away: boolean) => {
      if (away) reset();
      const held =
        game.charging || game.passHold ? (performance.now() - holdStart.current) / 1000 : undefined;
      game.sprint =
        (game.phase === 'play' || game.phase === 'kickoff') &&
        (input.fast || input.keys.has('ShiftLeft') || input.keys.has('ShiftRight'));
      acc += elapsed;
      while (acc >= rules.step) {
        step(game, away ? 0 : axis(), away ? 0 : depth(), held);
        acc -= rules.step;
      }
      if (event !== game.event) {
        event = game.event;
        if (!away) cue('piece');
      }
      if (goals !== game.goals) {
        goals = game.goals;
        reset();
        if (!away) cue('chip');
      }
      const ball = follow(camera.current, game, elapsed, reducedMotion.current, axis());
      if (!drawn || game.phase !== 'kickoff' || game.goals) {
        view.x.setValue(-camera.current.x * width);
        view.y.setValue((-camera.current.y * field.height) / magnification);
        view.scale.setValue(camera.current.zoom / magnification);
      }
      paintField.current?.(Math.floor(game.time * 30));
      const next = hud(game, ball, axis(), depth()),
        key = JSON.stringify(next);
      if (previous !== key) {
        previous = key;
        update(next);
      }
      // Playing immediately skips the run-out. Pausing keeps its current frame.
      const entering = entrance.current < entranceDuration;
      if (entering) {
        entrance.current =
          reducedMotion.current || game.phase !== 'kickoff' || game.sprint
            ? entranceDuration
            : Math.min(entranceDuration, entrance.current + elapsed);
      }
      if (entering || !drawn || game.phase !== 'kickoff' || game.goals || game.sprint !== lastSprint) {
        if (!away) draw.draw(game, field, axis(), depth(), preview.current, entrance.current, reducedMotion.current);
        drawn = true;
        lastSprint = game.sprint;
      }
      if (!game.charging) preview.current = undefined;
    };
    return runMatchClock(tick);
  }, [
    paused,
    ended,
    game,
    gl,
    look,
    gear.kit,
    field,
    width,
    view,
    axis,
    depth,
    cue,
    reset,
    loaded,
    failed,
    input,
  ]);
  const labels = board.attack
    ? (['Lob', 'Shoot', 'Pass'] as const)
    : (['Slide', 'Tackle', 'Switch'] as const);
  const small = w < 620;
  return (
    <View style={s.page}>
      <Animated.View
        pointerEvents="none"
        style={{
          width: field.width,
          height: field.height,
          flexShrink: 0,
          transform: [{ translateX: view.x }, { translateY: view.y }, { scale: view.scale }],
        }}
      >
        <Image
          source={require('../../assets/arcade/football-court.jpg')}
          resizeMode="stretch"
          style={{ width: field.width, height: field.height }}
        />
        <GraphicsBoundary fail={() => setError(true)}>
          <GLView msaaSamples={0} style={StyleSheet.absoluteFill} onContextCreate={setGL} />
        </GraphicsBoundary>
        {board.phase === 'play' && <FrenzyField paint={paintField} game={game} field={field} reduced={reducedMotion.current} />}
      </Animated.View>
      <SafeAreaView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <View style={{ flex: 1 }} pointerEvents="box-none">
          <View pointerEvents="none" style={s.score}>
            <Text style={[s.team, { backgroundColor: bibs.home.color }]}>
              {small ? 'YOU' : 'YOU  ›'} {board.home}
            </Text>
            <Text style={s.clock}>{board.time}</Text>
            <Text style={[s.team, { backgroundColor: bibs.away.color }]}>{board.away} ORANGE</Text>
          </View>
          {!goal && !ended && !error && (
            <View pointerEvents="none" style={s.status}>
              <Text style={s.aim}>{board.hint}</Text>
              {!!board.penalties && <Text style={s.penalties}>Dugout · {board.penalties}</Text>}
            </View>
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
              sprinting={board.dash}
              leftRail={
                <TacticSwitch
                  faded={board.fadeTactics}
                  value={board.tactic}
                  disabled={paused}
                  choose={(tactic) => {
                    setTactic(game, tactic);
                    update((current) => ({ ...current, tactic }));
                  }}
                />
              }
              onMove={steer}
              frozen={false}
              fadeLeft={board.fadeLeft && (!board.held || swapped)}
              fadeRight={board.fadeRight && (!board.held || !swapped)}
              hint=""
              actions={(['power', 'lob', 'shoot', 'pass'] as const).map((a, i) => {
                if (a === 'power') return {
                  label: 'Power',
                  face: <Text>⚡</Text>,
                  press: () => setPicking(true),
                  control: (size: number) => (
                    <PowerButton swapped={swapped} size={size} equipped={game.frenzy.slots[0]}
                      ready={board.usable} timers={board.timers} disabled={paused}
                      open={() => setPicking(true)} perform={activate} />
                  ),
                };
                const highlight = board.tackling && a === (board.sliding ? 'lob' : 'shoot');
                const face = (
                  <ActionGear
                    label={labels[i - 1]}
                    active={highlight}
                    percent={board.held === a ? board.percent : undefined}
                    reduced={reducedMotion.current}
                  />
                );
                return {
                  face,
                  value: board.held === a ? board.percent + '%' : undefined,
                  label: labels[i - 1],
                  press: () => down(a),
                  release: (cancel) => up(a, cancel),
                  disabled:
                    ((board.phase === 'corner' || board.phase === 'throwIn') && (!board.attack || (a !== 'pass' && a !== 'lob'))) ||
                    (board.phase === 'penalty' && (!board.attack || a !== 'shoot')) ||
                    (board.phase === 'freeKick' && (board.forming || !board.attack)) ||
                    ((a === 'lob' || a === 'shoot') && !board.attack && board.tackle),
                  highlight,
                  control:
                    a === 'shoot' && board.attack
                        ? (size, spacing, pad) => (
                            <>
                              {board.charging && (
                                <ShotMeter size={size} swapped={swapped} percent={board.percent} />
                              )}
                              <SpikeButton
                                face={face}
                                dragOnly
                                label="Shoot"
                                options={shotOrder}
                                size={size}
                                spacing={spacing}
                                pad={pad}
                                width={w}
                                swapped={swapped}
                                disabled={paused || board.forming || board.keeper || board.phase === 'throwIn' || board.phase === 'corner'}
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
                            </>
                          )
                        : undefined,
                };
              })}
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
                    : 'Orange wins'
                  : game.last >= 0 && game.last !== rules.striker && game.players[game.last]?.side !== game.kickoff
                    ? cast[game.last].label + ' scores!'
                  : game.kickoff === 1
                    ? 'GOAL!'
                    : 'Orange scores!'}
            </Text>
            {ended && (
              <>
                <Text style={s.scoreline}>
                  {board.home} – {board.away}
                </Text>
                <Text style={s.reward}>
                  {saveFailed ? 'Progress temporary' : '+' + reward(board.won) + ' ★'}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  style={s.replay}
                  onPress={() => {
                    reset();
                    entrance.current = 0;
                    camera.current = openingCamera();
                    const powers = game.frenzy.slots[0];
                    Object.assign(game, start(Date.now(), 'Normal', training.ratings, game.formation), {
                      opponentStyle: game.opponentStyle, difficulty: level, remaining: seconds, matchSeconds: seconds, tactic: game.tactic,
                    });
                    game.frenzy.slots[0] = powers;
                    update(hud(game));
                  }}
                >
                  <Text style={s.replayText}>Play again</Text>
                </Pressable>
                <Pressable accessibilityRole="button" style={s.replay} onPress={menu.leave}>
                  <Text style={s.replayText}>Back to {menu.place}</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      )}
      {picking && <PowerPicker equipped={game.frenzy.slots[0]} choose={equip} close={() => setPicking(false)} />}
      {menu.dialog(
        <View style={s.options}>
          <Text style={s.copy}>Match length</Text>
          <View style={{flexDirection:'row', gap:8}}>
            {[90,180,300,420].map(n => <Pressable key={n} accessibilityRole="radio" aria-checked={seconds===n}
              style={s.replay} onPress={() => {
                game.remaining = Math.max(0, n - (seconds - game.remaining)); game.matchSeconds = n; setSeconds(n); update(hud(game));
              }}><Text style={s.replayText}>{seconds===n?'✓ ':''}{n===90?'90 sec':n/60+' min'}</Text></Pressable>)}
          </View>
          <FormationPicker
            value={formation}
            choose={chooseFormation}
            level={level}
            setLevel={(v) => {
              levelEdited.current = true;
              game.difficulty = v;
              selectLevel(v);
              void AsyncStorage.setItem(levelKey, v).catch(() => saveError(true));
            }}
          />
          {formationError && <Text accessibilityRole="alert">Could not save match settings.</Text>}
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
  status: {
    position: 'absolute',
    top: 48,
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  penalties: {
    color: '#ffde74',
    backgroundColor: '#191844ed',
    fontFamily: 'Lilita',
    fontSize: 14,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 9,
  },
  aim: {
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
    color: '#100f34',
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
