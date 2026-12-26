import { addFish } from '../lounge/fishing';
import { upgrade, type Skill } from './training';
import { useSaveStore } from '@/src/account/AccountProvider';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { creditStars, initialProgress, localDay, recordGame, restoreProgress, type Completion, type Progress, type Result } from './progress';

const key = 'gamepal.progress.v1';
const ProgressContext = createContext({ data: initialProgress, walk: (_m:number)=>{}, collect: (_id:number)=>{}, feature: (_id:number)=>{}, friendship: (_name:string)=>{}, credit: (_total: number) => {}, train: (_skill: Skill) => {}, ready: false, saveFailed: false });
const RecordContext = createContext((_event: Completion) => {});

export function ProgressProvider({ children }: { children: ReactNode }) {
  const storage = useSaveStore();
  const [data, setData] = useState<Progress>();
  const [saveFailed, setSaveFailed] = useState(false);
  const writes = useRef(Promise.resolve());
  const pending = useRef<Completion[] | null>([]);
  const original = useRef<Progress | undefined>(undefined);

  useEffect(() => {
    let active = true;
    let upgraded = false;
    storage.getItem(key).then(value => {
      const parsed = value ? JSON.parse(value) : null;
      const saved = restoreProgress(parsed, localDay());
      upgraded = saved !== initialProgress && saved !== parsed;
      return saved;
    }).catch(() => {
      if (active) setSaveFailed(true);
      return initialProgress;
    }).then(saved => {
      if (!active) return;
      original.current = upgraded ? undefined : saved;
      const started=saved.started || saved.day || localDay();
      setData((pending.current ?? []).reduce(recordGame, saved.started?saved:{...saved,started,estimatedStart:!!saved.day}));
      pending.current = null;
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!data || data === original.current || saveFailed) return;
    writes.current = writes.current.then(() => storage.setItem(key, JSON.stringify(data)))
      .catch(() => setSaveFailed(true));
  }, [data, saveFailed]);

  const ready = !!data;
  const record = useCallback((event: Completion) => {
    if (pending.current) pending.current.push(event);
    else setData(old => recordGame(old ?? initialProgress, event));
  }, []);

  const walk=useCallback((m:number)=>{
    if(m>0&&Number.isFinite(m))setData(old=>old && {...old,metres:(old.metres??0)+m});
  },[]);
  const collect=(id:number)=>setData(old=>old && {...old,spearBook:addFish(old.spearBook,id)});
  const feature=(id:number)=>setData(old=>old && {...old,featuredFish:id});
  const friendship=(name:string)=>setData(old=>{
    if(!old)return old;
    const ids=old.villageFriends??[];
    return {...old,villageFriends:ids.includes(name)?ids.filter(n=>n!==name):[...ids,name]};
  });

  const credit = useCallback((total: number) => {
    setData(old => old && creditStars(old, total));
  }, []);
  const train = (key: Skill) => {
    if (!ready || saveFailed) return;
    setData(old => {
      if (!old) return old;
      const training = upgrade(old.training, key);
      return training === old.training ? old : { ...old, training };
    });
  };
  return <RecordContext.Provider value={record}>
    <ProgressContext.Provider value={{ data: data ?? initialProgress, walk, collect, feature, friendship, credit, train, ready, saveFailed }}>
      {children}
    </ProgressContext.Provider>
  </RecordContext.Provider>;
}

export const useProgress = () => useContext(ProgressContext);

// Keep the latch on the game screen, so reopening the result overlay never adds a play.
export function useCompletedGame(slug: string, solo: boolean, result?: Result) {
  const record = useContext(RecordContext);
  const recorded = useRef(false);
  useEffect(() => {
    if (!result) recorded.current = false;
    else if (!recorded.current) {
      recorded.current = true;
      record({ ...result, slug, solo, day: localDay() });
    }
  }, [result, record, slug, solo]);
}
