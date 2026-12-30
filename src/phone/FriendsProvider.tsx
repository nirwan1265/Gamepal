// Keeps the friends' state for the whole app: the current errand, who called and who was
// helped. It pays the coins when an errand is finished, wherever that happens.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useSaveStore } from "../account/AccountProvider";
import { useProgress } from "../arcade/ProgressProvider";
import { useWallet } from "../arcade/WalletProvider";
import {
  accept,
  decline,
  finish,
  giveUp,
  initialFriends,
  miss,
  playedIt,
  readFriends,
  settle,
  visited,
  type Errand,
  type FriendName,
  type FriendsState,
} from "./friends";

const key = "gamepal.friends.v1";
type Friends = {
  state: FriendsState;
  ready: boolean;
  /** The errand just paid for, until the player has seen the thank-you. */
  thanks?: Errand;
  clearThanks: () => void;
  accept: (errand: Errand) => void;
  decline: (who: FriendName) => void;
  miss: (who: FriendName) => void;
  giveUp: () => void;
  /** The player reached the friend waiting for them. */
  meet: () => void;
  /** The player walked into an indoor world. */
  enter: (place: string) => void;
  setQuiet: (quiet: boolean) => void;
  seeMissed: () => void;
};
const nothing = () => {};
const FriendsContext = createContext<Friends>({
  state: initialFriends,
  ready: false,
  clearThanks: nothing,
  accept: nothing,
  decline: nothing,
  miss: nothing,
  giveUp: nothing,
  meet: nothing,
  enter: nothing,
  setQuiet: nothing,
  seeMissed: nothing,
});
export const useFriends = () => useContext(FriendsContext);

export function FriendsProvider({ children }: { children: ReactNode }) {
  const store = useSaveStore();
  const { data } = useProgress();
  const { earn, ready: walletReady, busy } = useWallet();
  const [state, setState] = useState<FriendsState>();
  const [thanks, setThanks] = useState<Errand>();
  const saved = useRef<FriendsState | undefined>(undefined);
  useEffect(() => {
    let live = true;
    setState(undefined);
    store
      .getItem(key)
      .catch(() => null)
      .then((raw) => {
        if (!live) return;
        saved.current = readFriends(raw);
        setState(saved.current);
      });
    return () => {
      live = false;
    };
  }, [store]);
  useEffect(() => {
    if (!state || state === saved.current) return;
    saved.current = state;
    store.setItem(key, JSON.stringify(state)).catch(() => {});
  }, [state, store]);
  const change = useCallback((f: (s: FriendsState) => FriendsState) => setState((s) => s && f(s)), []);

  // A finished game counts from any screen.
  const errand = state?.errand;
  useEffect(() => {
    if (playedIt(errand, data.stats)) change(finish);
  }, [errand, data.stats, change]);

  // Pay once, and only clear the errand after the wallet has saved the coins. If another
  // purchase is being saved, `busy` brings us back here when it is done.
  const paying = useRef(false);
  const paid = useRef<Errand | undefined>(undefined);
  useEffect(() => {
    if (!errand?.owed || !walletReady || busy || paying.current || paid.current === errand) return;
    paying.current = true;
    earn(errand.reward).then((ok) => {
      paying.current = false;
      if (!ok) return;
      paid.current = errand;
      setThanks(errand);
      change((s) => settle(s, Date.now()));
    });
  }, [errand, walletReady, busy, earn, change]);

  const value: Friends = {
    state: state ?? initialFriends,
    ready: !!state,
    thanks,
    clearThanks: useCallback(() => setThanks(undefined), []),
    accept: (e) => change((s) => accept(s, e, data.stats)),
    decline: (who) => change((s) => decline(s, who, Date.now())),
    miss: (who) => change((s) => miss(s, who, Date.now())),
    giveUp: () => change((s) => giveUp(s, Date.now())),
    meet: () => change((s) => (s.errand?.kind === "meet" ? finish(s) : s)),
    enter: useCallback((place) => change((s) => (visited(s.errand, place) ? finish(s) : s)), [change]),
    setQuiet: (quiet) => change((s) => ({ ...s, quiet })),
    seeMissed: useCallback(() => change((s) => (s.missed.length ? { ...s, missed: [] } : s)), [change]),
  };
  return <FriendsContext.Provider value={value}>{children}</FriendsContext.Provider>;
}
