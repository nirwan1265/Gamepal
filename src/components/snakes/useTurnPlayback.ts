import { useMatchHidden } from '@/src/hooks/matchClock';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import type { RollStyle } from '../dice/DiceTray';
import type { Toss } from '@/src/components/dice/physics';
import { DICE_BEATS } from '@/src/components/AnimatedDie';
import { resolveTurn, type Game, type Turn } from '@/src/games/snakes/engine';
import { HEAD_MOVE_MS, jumpPath, squareCenter, type Point } from '@/src/games/snakes/paths';

type Move = { seat: number; path: Point[] };
type Frame = {
  positions: number[];
  headStep: number;
  face?: number;
  note: string;
  rolling: boolean;
  toss?: Toss;
  landing?: number;
  motion?: { moves: Move[]; progress: Animated.Value };
};
type Playback = { instant: boolean; toss?: Toss; before: Game; die: number; turn: Turn; manual: boolean };

const STEP_MS = 135;

export function useTurnPlayback(
  onSettled: (before: Game, after: Game) => void,
  follow: (point: Point) => void,
) {
  const { cue } = useGameFeedback();
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [frame, setFrame] = useState<Frame | null>(null);
  const active = useRef<Playback | null>(null);
  const lastStarted = useRef<Game | null>(null);
  const resume = useRef<(() => void) | null>(null);

  const roll = useCallback((before: Game, manual = false, style: RollStyle = 'computer') => {
    if (active.current || lastStarted.current === before || before.winner !== undefined) return;
    const die = 1 + Math.floor(Math.random() * 6);
    const accepted = { instant: style === 'instant', toss: typeof style === 'function' ? style(die) : undefined,
      before, die, turn: resolveTurn(before, die), manual };
    if (accepted.toss || accepted.instant) setFrame({
      positions: before.positions, headStep: before.headStep, note: before.message,
      rolling: false, face: die, toss: accepted.toss,
    });
    cue('dice');
    active.current = accepted;
    lastStarted.current = before;
    setPlayback(accepted);
  }, [cue]);

  const moveToken = useCallback(() => resume.current?.(), []);

  const finish = useCallback((accepted: Playback) => {
    if (active.current !== accepted) return;
    active.current = null;
    resume.current = null;
    onSettled(accepted.before, accepted.turn.next);
    setFrame(null);
    setPlayback(null);
  }, [onSettled]);

  // Skipping the visuals on navigation still settles the already accepted roll.
  useFocusEffect(useCallback(() => () => {
    if (active.current) finish(active.current);
  }, [finish]));

  const background = useMatchHidden();
  useFocusEffect(useCallback(() => {
    if (!playback || active.current !== playback) return;
    const accepted = playback;
    if (background && !accepted.manual) { finish(accepted); return; }
    const { before, die, turn } = accepted;
    const seat = before.current;
    const name = before.names[seat];
    const size = before.board.finish;
    let cancelled = false;
    let stop: (() => void) | undefined;
    let current: Frame = {
      positions: before.positions,
      headStep: before.headStep,
      face: accepted.instant ? die : before.die,
      rolling: false,
      note: before.message,
    };

    function show(changes: Partial<Frame>) {
      current = { ...current, ...changes };
      setFrame(current);
    }

    function pause(ms: number) {
      return new Promise<boolean>(resolve => {
        const timer = setTimeout(() => resolve(!cancelled), ms);
        stop = () => { clearTimeout(timer); resolve(false); };
      });
    }

    function move(moves: Move[], duration: number, easing = Easing.linear) {
      const progress = new Animated.Value(0);
      show({ motion: { moves, progress } });
      const followed = moves.find(m => m.seat === seat) ?? moves[0];
      follow(followed.path[followed.path.length - 1]);
      const animation = Animated.timing(progress, {
        toValue: 1,
        duration,
        easing,
        useNativeDriver: Platform.OS !== 'web',
      });
      stop = () => animation.stop();
      return new Promise<boolean>(resolve => {
        animation.start(({ finished }) => resolve(finished && !cancelled));
      });
    }

    async function play() {
      // Show the throw on release even on Hard. Resolve head movement and
      // bites before advancing the token, as prescribed by the turn trace.
      if (accepted.toss) {
        if (!await pause(accepted.toss.duration)) return;
        show({ face: die });
      }
      follow(squareCenter(before.positions[seat], size));
      if (turn.next.headStep !== before.headStep) {
        show({ headStep: turn.next.headStep, note: 'Snake heads are moving…' });
        if (!await pause(HEAD_MOVE_MS)) return;
      }

      if (turn.bites.length) {
        const moves = turn.bites.map(({ seat, from, snake }) => ({ seat, path: jumpPath(snake, from, size) }));
        const note = turn.bites.map(bite => `${before.names[bite.seat]} got bitten: ${bite.from} → ${bite.snake.to}.`).join(' ');
        show({ note });
        if (!await move(moves, 550)) return;
        const positions = [...current.positions];
        for (const bite of turn.bites) positions[bite.seat] = bite.snake.to;
        show({ positions, motion: undefined });
        if (!await pause(120)) return;
      }

      if (!accepted.toss && !accepted.instant) for (const [i, beat] of DICE_BEATS.entries()) {
        show({ face: (die + i) % 6 + 1, rolling: true, note: `${name} rolling…` });
        if (!await pause(beat)) return;
      }
      show({ face: die, rolling: false, note: `${name} rolled ${die}.` });
      if (!await pause(140)) return;

      if (turn.landing === turn.start) {
        show({ note: `${name} rolled ${die}. Needs an exact roll.` });
        if (!await pause(320)) return;
      } else if (accepted.manual) {
        const chosen = await new Promise<boolean>(resolve => {
          resume.current = () => {
            resume.current = null;
            resolve(!cancelled);
          };
          stop = () => { resume.current = null; resolve(false); };
          show({ landing: turn.landing, note: `Rolled ${die}. Drag your token to square ${turn.landing}.` });
        });
        if (!chosen) return;
        show({ landing: undefined });
      }
      for (let square = turn.start + 1; square <= turn.landing; square++) {
        const path = [squareCenter(square - 1, size), squareCenter(square, size)];
        if (!await move([{ seat, path }], STEP_MS, Easing.inOut(Easing.quad))) return;
        const positions = [...current.positions];
        positions[seat] = square;
        show({ positions, motion: undefined });
      }

      if (turn.jump) {
        const ladder = turn.jump.to > turn.landing;
        show({ note: `${ladder ? 'Climbing the ladder' : 'Sliding down the snake'} from ${turn.landing} to ${turn.jump.to}…` });
        if (!await pause(110)) return;
        if (!await move([{ seat, path: jumpPath(turn.jump, turn.landing, size) }], 680)) return;
      }
      if (!cancelled) finish(accepted);
    }

    void play();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [background, playback, finish, follow]));

  return { frame, playing: playback !== null, roll, moveToken };
}

export type { Frame };
