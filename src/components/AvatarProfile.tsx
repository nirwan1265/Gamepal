import { invitedFirst } from '@/src/lounge/party';
import { useSaveStore } from '@/src/account/AccountProvider';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useRoute } from 'expo-router';
import { seatOrder } from '@/src/character/roster';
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
  const route = useRoute();
  const local = (route.params as {mode?: string} | undefined)?.mode === 'local';
  const solo = route.name.startsWith('play/') && !local;
  const guests = (route.params as { guests?: string } | undefined)?.guests;
  const order = useMemo(() => invitedFirst(seatOrder(avatars, route.key), guests), [route.key, guests]);
  const avatarForSeat = useCallback((seat: number) =>
    solo && seat > 0 ? order[(seat - 1) % order.length] : context.avatarForSeat(seat),
    [solo, order, context.avatarForSeat]);
  return { ...context, avatarForSeat };
}
