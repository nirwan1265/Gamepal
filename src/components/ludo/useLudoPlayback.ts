import { useMatchHidden } from '@/src/hooks/matchClock';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import type { RollStyle } from '../dice/DiceTray';
import type { Toss } from '@/src/components/dice/physics';
import { DICE_BEATS } from '@/src/components/AnimatedDie';
import { resolveMove, roll, type Ludo, type TokenMove } from '@/src/games/ludo/engine';

type Action = { before: Ludo } & (
  | { kind: 'roll'; instant: boolean; toss?: Toss; next: Ludo; face: number }
  | ({ kind: 'move' } & ReturnType<typeof resolveMove>)
);

export type LudoFrame = {
  note: string;
  rolling?: boolean;
  toss?: Toss;
  face?: number;
  placed?: TokenMove;
  motion?: { tokens: TokenMove[]; progress: Animated.Value };
};

export function useLudoPlayback(onSettled: (before: Ludo, after: Ludo) => void) {
  const { cue } = useGameFeedback();
  const [action, setAction] = useState<Action | null>(null);
  const [frame, setFrame] = useState<LudoFrame | null>(null);
  const [lastFace, setLastFace] = useState<number>();
  const active = useRef<Action | null>(null);
  const lastAccepted = useRef<Ludo | null>(null);

  const accept = useCallback((before: Ludo, token?: number, style: RollStyle = 'computer') => {
    if (active.current || lastAccepted.current === before || before.winner !== undefined) return;
    let next: Action;
    if (token === undefined) {
      const face = 1 + Math.floor(Math.random() * 6);
      const toss = typeof style === 'function' ? style(face) : undefined;
      next = { kind: 'roll', instant: style === 'instant', toss, before, face, next: roll(before, face) };
      if (toss) setFrame({ toss, face, note: before.message });
    } else {
      next = { kind: 'move', before, ...resolveMove(before, token) };
    }
    cue(next.kind === 'roll' ? 'dice' : 'piece');
    active.current = next;
    lastAccepted.current = before;
    setAction(next);
  }, [cue]);

  const settle = useCallback((accepted: Action) => {
    if (active.current !== accepted) return;
    active.current = null;
    if (accepted.kind === 'roll') setLastFace(accepted.face);
    onSettled(accepted.before, accepted.next);
    setFrame(null);
    setAction(null);
  }, [onSettled]);

  useFocusEffect(useCallback(() => () => {
    if (active.current) settle(active.current);
  }, [settle]));

  const background = useMatchHidden();
  useFocusEffect(useCallback(() => {
    if (!action || active.current !== action) return;
    const accepted = action;
    if (background) { settle(accepted); return; }
    let cancelled = false;
    let stop: (() => void) | undefined;
    let visible: LudoFrame = { note: accepted.before.message };
    const { name } = accepted.before.players[accepted.before.current];

    function show(changes: Partial<LudoFrame>) {
      visible = { ...visible, ...changes };
      setFrame(visible);
    }

    function pause(ms: number) {
      return new Promise<boolean>(resolve => {
        const timer = setTimeout(() => resolve(!cancelled), ms);
        stop = () => { clearTimeout(timer); resolve(false); };
      });
    }

    function animate(tokens: TokenMove[], duration: number) {
      const progress = new Animated.Value(0);
      const animation = Animated.timing(progress, {
        toValue: 1,
        duration,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      });
      show({ motion: { tokens, progress } });
      stop = () => animation.stop();
      return new Promise<boolean>(resolve => {
        animation.start(() => resolve(!cancelled));
      });
    }

    async function play() {
      if (accepted.kind === 'roll') {
        if (accepted.toss) {
          if (!await pause(accepted.toss.duration)) return;
        } else if (accepted.instant) {
          show({ face: accepted.face });
          if (!await pause(140)) return;
        } else for (const [i, ms] of DICE_BEATS.entries()) {
          show({ rolling: true, face: (accepted.face + i) % 6 + 1, note: `${name} rolling…` });
          if (!await pause(ms)) return;
        }
      } else {
        const { steps, captured } = accepted;
        show({ note: `Moving ${name === 'You' ? 'your' : `${name}’s`} token ${steps[0].token + 1}…` });
        for (const step of steps) {
          if (!await animate([step], step.from === -1 ? 260 : 145)) return;
          show({ placed: step, motion: undefined });
        }
        if (captured.length) {
          const label = captured.length === 1 ? 'token returns' : 'tokens return';
          show({ note: `Captured ${label} to base.` });
          if (!await pause(120) || !await animate(captured, 570)) return;
        }
      }
      if (!cancelled) settle(accepted);
    }

    void play();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [background, action, settle]));

  function resetDie() {
    setLastFace(undefined);
  }

  return { accept, frame, lastFace, playing: action !== null, resetDie };
}
