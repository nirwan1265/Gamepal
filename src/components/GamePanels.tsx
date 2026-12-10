import { useContext, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CompactCardControls } from './PlayColumns';
import { TableSeatAvatar } from './TableSeatAvatar';

export function TurnPanel({ player, seat, instruction, children }: {
  player: string;
  seat?: number;
  instruction?: string;
  children?: ReactNode;
}) {
  const compact = useContext(CompactCardControls);
  return <View style={[styles.turn, compact && styles.compactTurn]}>
    <View style={styles.turnHeading}>
      {seat !== undefined && <TableSeatAvatar seat={seat} compact />}
      <Text accessibilityRole="header" style={[styles.player, compact && styles.compactPlayer]}>{player}</Text>
    </View>
    {instruction && <Text accessibilityLiveRegion="polite" style={[styles.instruction, compact && styles.compactInstruction]}>{instruction}</Text>}
    {children}
  </View>;
}

export function ResultPanel({ title, detail, score, children }: {
  title: string;
  detail: string;
  score?: string;
  children?: ReactNode;
}) {
  return <View style={styles.result}>
    <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>{title}</Text>
    <Text style={styles.detail}>{detail}</Text>
    {score && <Text style={styles.score}>{score}</Text>}
    {children}
  </View>;
}

export function ResultDetails({ label, children }: { label: string; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);

  return <View style={styles.details}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded }} onPress={() => setExpanded(current => !current)} style={styles.toggle}>
      <Text style={styles.toggleText}>{label}</Text>
      <Text style={styles.toggleText}>{expanded ? '−' : '+'}</Text>
    </Pressable>
    {expanded && children}
  </View>;
}

const styles = StyleSheet.create({
  turn: { backgroundColor: '#FFF8EA', borderRadius: 14, borderWidth: 1, borderColor: '#DCCFB9', padding: 12, gap: 6 },
  turnHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  player: { color: '#17261F', fontSize: 20, fontWeight: '900', flexShrink: 1 },
  instruction: { color: '#3F5548', fontSize: 14, lineHeight: 20, fontWeight: '600' },
  compactTurn: { padding: 7, gap: 4, borderRadius: 10 },
  compactPlayer: { fontSize: 17 },
  compactInstruction: { fontSize: 14, lineHeight: 19 },
  result: { alignSelf: 'stretch', backgroundColor: '#243E32', borderColor: '#C49955', borderWidth: 1, borderRadius: 16, padding: 18, alignItems: 'center', gap: 8 },
  title: { color: '#FFF8EA', fontSize: 29, textAlign: 'center', fontWeight: '900' },
  detail: { color: '#E0E9E1', fontSize: 15, lineHeight: 21, textAlign: 'center' },
  score: { color: '#FFE19C', fontSize: 20, fontWeight: '900', textAlign: 'center' },
  details: { alignSelf: 'stretch', gap: 8 },
  toggle: { minHeight: 46, marginTop: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#F3E7CC', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  toggleText: { color: '#263B32', fontSize: 14, fontWeight: '800' },
});
