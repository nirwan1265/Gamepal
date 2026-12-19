import { ScrollView, Text } from 'react-native';
import { SignIn } from '@/src/account/SignIn';
import { ui } from '@/src/account/Controls';

export default function DeleteAccount() {
  return (
    <ScrollView
      style={{ backgroundColor: '#191439' }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 18, gap: 12, alignSelf: 'center', width: '100%', maxWidth: 600 }}
    >
      <Text style={ui.title}>Delete your Gamepal account</Text>
      <Text style={ui.text}>
        Choose Delete account and confirm to erase your test login, profile, progress, play wallet,
        friendships and matches from this local server. Your separate guest save stays on your device.
      </Text>
      <SignIn deleting />
    </ScrollView>
  );
}
