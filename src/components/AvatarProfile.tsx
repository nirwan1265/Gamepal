import { useSaveStore } from '@/src/account/AccountProvider';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { tableCast } from '@/src/character/tableCast';

const previousNames: Record<string, string> = { Dipesh: 'Gaurav', Srijana: 'Sudikshya', Suman: 'Subhash', Hari: 'Sujan', Prakriti: 'Ramita' };
export const avatars = tableCast;

type AvatarId = typeof avatars[number]['id'];
const storageKey = 'gamepal.avatars.seats.v1';
const AvatarContext = createContext<{
  avatarForSeat: (seat: number) => typeof avatars[number];
  equip: (seat: number, avatar: AvatarId) => void;
  ready: boolean;
} | null>(null);

export function AvatarProvider({ children }: { children: ReactNode }) {
  const storage = useSaveStore();
  const [equipped, setEquipped] = useState<Record<number, AvatarId>>({});
  const [ready, setReady] = useState(false);
  const current = useRef<Record<number, AvatarId>>({});
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    let mounted = true;
    storage.getItem(storageKey).then(value => {
      if (!mounted || !value) return;
      const parsed: unknown = JSON.parse(value);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
      const valid = Object.entries(parsed).map(([seat, id]) => [seat, previousNames[String(id)] ?? id]).filter(([seat, id]) =>
        /^\d+$/.test(seat) && avatars.some(avatar => avatar.id === id));
      current.current = Object.fromEntries(valid) as Record<number, AvatarId>;
      setEquipped(current.current);
    }).catch(() => {}).finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);

  const equip = useCallback((seat: number, avatar: AvatarId) => {
    if (!ready) return;
    const next = { ...current.current, [seat]: avatar };
    current.current = next;
    setEquipped(next);
    writes.current = writes.current.catch(() => {}).then(() => storage.setItem(storageKey, JSON.stringify(next)));
  }, [ready]);

  const avatarForSeat = useCallback((seat: number) =>
    avatars.find(avatar => avatar.id === equipped[seat]) ?? avatars[Math.max(0, seat - 1) % avatars.length], [equipped]);

  return <AvatarContext.Provider value={{ avatarForSeat, equip, ready }}>{children}</AvatarContext.Provider>;
}

export function useAvatars() {
  const context = useContext(AvatarContext);
  if (!context) throw new Error('AvatarProvider must wrap game routes.');
  return context;
}
