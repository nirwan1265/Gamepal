// Keeps the tutorial for the whole app: which step is on, and when it has been done.
import { usePathname } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSaveStore } from '../account/AccountProvider';
import { saveKeys } from '../account/model';
import { useWallet } from '../arcade/WalletProvider';
import { giftCoins, stepsOf, type LessonId, type Step } from './lessons';
import { arrive, begin, end, next, readTutorial, screenOf, stepNow, type Tutorial } from './state';

export const tutorialKey = 'gamepal.tutorial.v1';
type Coach = {
  /** True while a tutorial is going on, on any screen: friends do not call then. */
  active: boolean;
  /** The step to show here, if it belongs to this screen. */
  step?: Step;
  progress: { at: number; of: number };
  /** Something happened. Cheap to call every frame. */
  did: (what: string, amount?: number) => void;
  /** False for a move the present step does not want. */
  allows: (move: string) => boolean;
  start: (lesson: LessonId) => void;
  skip: () => void;
};
const TutorialContext = createContext<Coach>({
  active: false,
  progress: { at: 0, of: 1 },
  did: () => {},
  allows: () => true,
  start: () => {},
  skip: () => {},
});
export const useTutorial = () => useContext(TutorialContext);

export function TutorialProvider({ children }: { children: ReactNode }) {
  const store = useSaveStore();
  const screen = screenOf(usePathname());
  const { earn, ready: walletReady } = useWallet();
  const [state, setState] = useState<Tutorial>();
  const saved = useRef<Tutorial | undefined>(undefined);
  useEffect(() => {
    let live = true;
    setState(undefined);
    Promise.all([tutorialKey, ...saveKeys.filter((k) => k !== tutorialKey)].map((k) => store.getItem(k).catch(() => null))).then(([raw, ...rest]) => {
      if (live) setState(readTutorial(raw, rest.some(Boolean)));
    });
    return () => {
      live = false;
    };
  }, [store]);
  useEffect(() => {
    if (!state || state === saved.current) return;
    saved.current = state;
    store.setItem(tutorialKey, JSON.stringify(state)).catch(() => {});
  }, [state, store]);
  const change = useCallback((f: (t: Tutorial) => Tutorial) => setState((t) => t && f(t)), []);

  useEffect(() => change((t) => arrive(t, screen)), [screen, change, state?.now?.step]);

  const step = stepNow(state);
  // The latest step, and how much of it is done, for calls from a frame loop.
  const doing = useRef<{ step?: Step; sum: number; shown: boolean }>({ sum: 0, shown: false });
  if (doing.current.step !== step) doing.current = { step, sum: 0, shown: false };
  doing.current.shown = step?.on === screen;

  const did = useCallback(
    (what: string, amount = 1) => {
      const d = doing.current;
      if (!d.step || !d.shown || d.step.need !== what) return;
      d.sum += amount;
      if (d.sum < (d.step.amount ?? 1)) return;
      const finished = d.step;
      d.sum = -Infinity;
      change((t) => (stepNow(t) === finished ? next(t) : t));
    },
    [change],
  );
  const allows = useCallback((move: string) => {
    const { step, shown } = doing.current;
    return !shown || !step?.only || step.only.includes(move);
  }, []);
  const start = useCallback((lesson: LessonId) => change((t) => begin(t, lesson)), [change]);
  const skip = useCallback(() => change(end), [change]);

  // The gift, once, when the welcome is finished rather than skipped.
  const giving = useRef(false);
  const finishing = step?.id === 'gift';
  const take = useCallback(
    async (what: string, amount?: number) => {
      if (what === 'next' && finishing && state && !state.gift) {
        if (giving.current || !walletReady) return;
        giving.current = true;
        const paid = await earn(giftCoins);
        giving.current = false;
        if (!paid) return;
        change((t) => ({ ...end(t), gift: true }));
        return;
      }
      did(what, amount);
    },
    [finishing, state, walletReady, earn, did, change],
  );

  const shown = step?.on === screen ? step : undefined;
  const at = state?.now?.step ?? 0,
    of = state?.now ? stepsOf(state.now.lesson).length : 1;
  const value = useMemo<Coach>(
    () => ({ active: !!step, step: shown, progress: { at, of }, did: finishing ? take : did, allows, start, skip }),
    [step, shown, at, of, finishing, take, did, allows, start, skip],
  );
  return <TutorialContext.Provider value={value}>{children}</TutorialContext.Provider>;
}
