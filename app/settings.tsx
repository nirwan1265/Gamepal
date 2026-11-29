import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useGameFeedback } from '@/src/components/GameFeedback';

export default function SettingsScreen() {
  const { sound, vibration, ready, setPreference, cue } = useGameFeedback();

  return <ScrollView contentContainerStyle={styles.page}>
    <Text accessibilityRole="header" style={styles.title}>Game feedback</Text>
    <View style={styles.panel}>
      <View style={styles.row}>
        <View style={styles.text}>
          <Text style={styles.label}>Sound</Text>
          <Text style={styles.detail}>Card flicks, chip clinks, dice rolls, and board moves.</Text>
        </View>
        <Switch accessibilityLabel="Sound" disabled={!ready} value={sound} onValueChange={value => setPreference('sound', value)} />
      </View>
      <View style={styles.row}>
        <View style={styles.text}>
          <Text style={styles.label}>Vibration</Text>
          <Text style={styles.detail}>Short taps on devices with haptic feedback.</Text>
        </View>
        <Switch accessibilityLabel="Vibration" disabled={!ready} value={vibration} onValueChange={value => setPreference('vibration', value)} />
      </View>
    </View>
    <Pressable accessibilityRole="button" disabled={!sound && !vibration} onPress={() => cue('dice')}
      style={[styles.preview, !sound && !vibration && styles.disabled]}>
      <Text style={styles.previewText}>Try a dice roll</Text>
    </Pressable>
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 40, gap: 16 },
  title: { color: '#17261F', fontSize: 30, fontWeight: '900' },
  panel: { paddingHorizontal: 14, borderWidth: 1, borderColor: '#DCCDB6', backgroundColor: '#FFFBF3', borderRadius: 14 },
  row: { minHeight: 75, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
  text: { flex: 1, gap: 4 },
  label: { color: '#17261F', fontSize: 17, fontWeight: '800' },
  detail: { color: '#4B5D53', fontSize: 14 },
  preview: { minHeight: 48, backgroundColor: '#245C49', borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  previewText: { color: '#FFF8EA', fontWeight: '800' },
  disabled: { opacity: 0.45 },
});
