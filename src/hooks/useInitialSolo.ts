import { useLocalSearchParams } from 'expo-router';

export function useInitialSolo() {
  return useLocalSearchParams<{ mode?: string }>().mode !== 'local';
}
