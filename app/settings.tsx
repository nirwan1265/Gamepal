import { useLocalSearchParams } from 'expo-router';
import GameSettings from '@/src/components/GameSettings';
import { games } from '@/src/data/games';

export default function Settings() {
  const { game } = useLocalSearchParams<{ game?: string }>();
  return <GameSettings kind={games.find(item => item.slug === game)?.kind} />;
}
