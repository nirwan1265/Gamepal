import { useSaveStore } from '@/src/account/AccountProvider';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { ImageSourcePropType } from 'react-native';

export const avatars = [
  { id: 'topi', label: 'Dhaka topi', image: require('../../assets/avatars/comic/topi.png') },
  { id: 'cholo', label: 'Gunyu cholo', image: require('../../assets/avatars/comic/cholo.png') },
  { id: 'shawl', label: 'Patterned shawl', image: require('../../assets/avatars/comic/shawl.png') },
  { id: 'jacket', label: 'Mountain jacket', image: require('../../assets/avatars/comic/jacket.png') },
  { id: 'glasses', label: 'Brass glasses', image: require('../../assets/avatars/comic/glasses.png') },
  { id: 'sari', label: 'Green sari', image: require('../../assets/avatars/comic/sari.png') },
  { id: 'beanie', label: 'Blue beanie', image: require('../../assets/avatars/comic/beanie.png') },
  { id: 'ribbons', label: 'Red ribbons', image: require('../../assets/avatars/comic/ribbons.png') },
  { id: 'hoodie', label: 'Orange hoodie', image: require('../../assets/avatars/comic/hoodie.png') },
  { id: 'denim', label: 'Denim jacket', image: require('../../assets/avatars/comic/denim.png') },
  { id: 'tika', label: 'Red tika', image: require('../../assets/avatars/comic/tika.png') },
  { id: 'cap', label: 'Maroon cap', image: require('../../assets/avatars/comic/cap.png') },
] as const satisfies readonly { id: string; label: string; image: ImageSourcePropType }[];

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
      const valid = Object.entries(parsed).filter(([seat, id]) =>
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
    avatars.find(avatar => avatar.id === equipped[seat]) ?? avatars[seat % avatars.length], [equipped]);

  return <AvatarContext.Provider value={{ avatarForSeat, equip, ready }}>{children}</AvatarContext.Provider>;
}

export function useAvatars() {
  const context = useContext(AvatarContext);
  if (!context) throw new Error('AvatarProvider must wrap game routes.');
  return context;
}
