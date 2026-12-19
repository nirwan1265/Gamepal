import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { signOut, type User } from 'firebase/auth';
import { accountApi, auth, loadSave } from './client';
import { saveKeys, type Save, type Snapshot } from './model';

type Status = 'Guest' | 'Saved' | 'Saving' | 'Offline' | 'Conflict' | 'Local error';
type Cache = Save & { dirty?: boolean };
type Store = Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;
type Session = {
  user: User;
  store: Store;
  id: string;
  sync: () => Promise<void>;
  close: () => Promise<void>;
  force: () => Promise<void>;
};
const Account = createContext<{
  session?: Session;
  status: Status;
  attach: (user: User) => Promise<void>;
  logout: () => Promise<void>;
  remove: (user: User) => Promise<void>;
  restore: () => Promise<void>;
  problem: string;
} | null>(null);
const storageKey = (user: User) => 'gamepal.demo.v1.' + user.uid;
export const useAccount = () => useContext(Account)!;
export function useSaveStore(): Store {
  return useAccount().session?.store ?? AsyncStorage;
}

// One serialized local snapshot per user. A save from another device must never be silently overwritten.
function makeSession(user: User, initial: Cache, report: (status: Status) => void): Session {
  let save = initial;
  let closed = false;
  let writes = Promise.resolve();
  let syncing: Promise<void> | undefined;
  const persist = async (next: Cache) => {
    await AsyncStorage.setItem(storageKey(user), JSON.stringify(next));
    save = next;
  };
  const enqueue = (op: () => Promise<void>) => {
    const task = writes.then(op);
    writes = task.catch(() => report('Local error'));
    return task;
  };
  const sync = (): Promise<void> => {
    if (syncing) return syncing;
    if (!save.dirty || closed) return Promise.resolve();
    const sent = save;
    report('Saving');
    syncing = accountApi<{ revision: number }>(user, {
      action: 'save',
      id: sent.id,
      revision: sent.revision,
      data: sent.data,
    })
      .then(({ revision }) =>
        enqueue(async () => {
          const dirty = save !== sent;
          await persist({ ...save, revision, dirty });
          report(dirty ? 'Saving' : 'Saved');
        }),
      )
      .catch((e) => report(e.message === 'conflict' ? 'Conflict' : 'Offline'))
      .finally(() => {
        syncing = undefined;
      });
    return syncing;
  };
  return {
    user,
    id: save.id,
    sync,
    store: {
      async getItem(key) {
        await writes;
        return save.data[key] ?? null;
      },
      async setItem(key, value) {
        if (closed || !saveKeys.includes(key)) throw Error('Inactive player');
        await enqueue(async () => persist({ ...save, data: { ...save.data, [key]: value }, dirty: true }));
        void sync();
      },
    },
    async close() {
      await writes;
      await syncing;
      await sync();
      closed = true;
      await writes;
      await syncing;
      await writes;
    },
    async force() {
      await syncing;
      const latest = await loadSave(user);
      await enqueue(() => persist({ ...save, revision: latest.revision, dirty: true }));
      await sync();
    },
  };
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>();
  const [status, setStatus] = useState<Status>('Guest');
  const [problem, setProblem] = useState('');
  const [ready, setReady] = useState(!auth);
  const generation = useRef(0);
  const attempts = useRef(0);
  const [epoch, setEpoch] = useState(0);
  const attach = useCallback(async (user: User, restore = false) => {
    const ticket = ++attempts.current;
    const raw = await AsyncStorage.getItem(storageKey(user));
    const cache: Cache | undefined = raw ? JSON.parse(raw) : undefined;
    let next: Cache;
    let state: Status = 'Saved';
    try {
      const entries = await AsyncStorage.multiGet(saveKeys);
      const data: Snapshot = {};
      for (const [key, value] of entries) if (value !== null) data[key] = value;
      const remote = restore ? await loadSave(user) : await accountApi<Save>(user, { action: 'open', data });
      next = remote;
      if (!restore && cache?.dirty && cache.id === remote.id) {
        next = cache;
        state = cache.revision === remote.revision ? 'Saving' : 'Conflict';
      }
    } catch (e) {
      if (restore || !cache || !(e instanceof TypeError || (e instanceof Error && e.name === 'AbortError')))
        throw e;
      next = cache;
      state = 'Offline';
    }
    if (ticket !== attempts.current || user.uid !== auth?.currentUser?.uid) return;
    await AsyncStorage.setItem(storageKey(user), JSON.stringify(next));
    if (ticket !== attempts.current || user.uid !== auth?.currentUser?.uid) return;
    generation.current = ticket;
    const active = makeSession(user, next, (s) => {
      if (generation.current === ticket) setStatus(s);
    });
    setSession(active);
    setStatus(state);
    setProblem('');
    setEpoch(ticket);
  }, []);
  useEffect(() => {
    if (!auth) return;
    let live = true;
    auth
      .authStateReady()
      .then(async () => {
        const user = auth?.currentUser;
        if (
          live &&
          user &&
          (user.emailVerified || user.providerData.some((p) => p.providerId !== 'password'))
        )
          await attach(user);
      })
      .catch(() => setProblem('Could not load your account. Guest progress is separate.'))
      .finally(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, [attach]);
  useEffect(() => {
    if (!session || status === 'Conflict') return;
    const timer = setInterval(() => void session.sync(), 5000);
    return () => clearInterval(timer);
  }, [session, status]);
  async function logout() {
    await session?.close();
    if (auth) await signOut(auth);
    generation.current = ++attempts.current;
    setEpoch(generation.current);
    setSession(undefined);
    setStatus('Guest');
    setProblem('');
  }
  async function remove(user: User) {
    await accountApi(user, { action: 'delete' });
    await logout();
    await AsyncStorage.removeItem(storageKey(user));
  }
  async function restore() {
    if (!session) return;
    await attach(session.user, true);
  }
  return (
    <Account.Provider value={{ session, status, attach, logout, remove, restore, problem }}>
      {ready && <Fragment key={epoch}>{children}</Fragment>}
    </Account.Provider>
  );
}
