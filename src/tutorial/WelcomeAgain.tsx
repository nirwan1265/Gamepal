// The settings row that plays the welcome tutorial again.
import { useRouter } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { useTutorial } from './TutorialProvider';

export function WelcomeAgain({ style, text }: { style: object; text: object }) {
  const router = useRouter();
  const { start } = useTutorial();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Play the welcome tutorial again"
      style={style}
      onPress={() => {
        start('welcome');
        router.dismissTo('/lounge');
      }}
    >
      <Text style={text}>Play the welcome tutorial again</Text>
    </Pressable>
  );
}
