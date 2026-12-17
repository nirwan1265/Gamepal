import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useWidePlay } from './PlayColumns';

export function FeltChoices({ title, children }: { title?: string; children: ReactNode }) {
  const { short } = useWidePlay();

  return <View style={[styles.panel, short && styles.shortPanel]}>
    {title && <Text accessibilityLiveRegion="polite" style={styles.title}>{title}</Text>}
    <View style={styles.actions}>{children}</View>
  </View>;
}

const styles = StyleSheet.create({
  panel: { alignSelf: 'center', maxWidth: '100%', alignItems: 'center', gap: 4, padding: 5,
    borderRadius: 10, borderWidth: 1, borderColor: '#78A792', backgroundColor: '#173C31' },
  shortPanel: { maxWidth: 278 },
  title: { color: '#FFF4D5', textAlign: 'center', fontSize: 13, fontWeight: '800' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 4 },
});
