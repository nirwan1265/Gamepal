import type { Game } from '@/src/data/games';

export interface Party {
  id: number;
  slug: string;
  capacity: number;
  members: string[];
}

export function partySizes(game: Game): number[] {
  if (game.slug === 'football') return [14];
  if (game.slug === 'volleyball') return [4, 6];
  if (game.slug === 'table-tennis') return [2];
  if (game.slug === 'carrom') return [2, 4];
  const [min, max] = game.players.split('–').map(Number);
  return Array.from({length: (max || min) - min + 1}, (_, i) => i + min);
}

export function acceptInvite(party: Party, member: string): Party {
  if (party.members.includes(member) || party.members.length >= party.capacity) return party;
  return { ...party, members: [...party.members, member] };
}

export function invitedFirst<T extends {id: string}>(order: T[], guests?: string) {
  const invited = new Set((guests || '').split(','));
  const first = Array.from(invited).flatMap(id => order.filter(person => person.id === id));
  return [...first, ...order.filter(person => !invited.has(person.id))];
}
