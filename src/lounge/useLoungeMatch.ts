import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { shuffled } from '@/src/character/roster';
import { tableCast } from '@/src/character/tableCast';
import { invitedFirst } from './party';

export function useLoungeCount(fallback: number, maximum: number) {
  const seats = Number(useLocalSearchParams<{seats?: string}>().seats);
  return Number.isInteger(seats) && seats >= 2 && seats <= maximum ? seats : fallback;
}

export function useLoungeCast(playerIndex: number) {
  const { guests } = useLocalSearchParams<{guests?: string}>();
  const [cast] = useState(() => {
    const order = invitedFirst(shuffled(tableCast), guests);
    if (playerIndex >= 0) order.splice(playerIndex, 0, order.pop()!);
    return order;
  });
  return cast;
}
