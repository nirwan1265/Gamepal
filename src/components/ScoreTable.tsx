import { StyleSheet, Text, View } from 'react-native';

type ScoreCell = { value: string | number; change?: number };

type ScoreRow = {
  id: string | number;
  name: string;
  status?: string;
  highlighted?: boolean;
  cells: ScoreCell[];
};

export function ScoreTable({ title, columns, rows }: {
  title: string;
  columns: string[];
  rows: ScoreRow[];
}) {
  return <View style={styles.section}>
    <Text accessibilityRole="header" style={styles.title}>{title}</Text>
    <View style={styles.table}>
      <View style={[styles.summary, styles.header]}>
        <Text style={[styles.cell, styles.headerCell, styles.name]}>Player</Text>
        {columns.map(label => <Text key={label} style={[styles.cell, styles.headerCell]}>{label}</Text>)}
      </View>
      {rows.map(row => <View key={row.id} style={styles.row}>
        <View style={[styles.summary, row.highlighted && styles.highlighted]}>
          <View style={styles.name}>
            <Text style={styles.player}>{row.name}</Text>
            {row.status && <Text style={styles.status}>{row.status}</Text>}
          </View>
          {row.cells.map(({ value, change }, index) => (
            <Text key={index} style={[styles.cell, change ? change > 0 ? styles.gain : styles.loss : undefined]}>
              {value}
            </Text>
          ))}
        </View>
      </View>)}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  section: { alignSelf: 'stretch', marginTop: 14, gap: 7 },
  title: { color: '#17261F', backgroundColor: '#F4E5C7', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 10, fontSize: 16, fontWeight: '900', alignSelf: 'flex-start' },
  table: { borderRadius: 13, overflow: 'hidden', backgroundColor: '#FFF8EA' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 10, paddingHorizontal: 9 },
  header: { backgroundColor: '#D5A94E' },
  headerCell: { fontSize: 11 },
  row: { borderTopWidth: 1, borderTopColor: '#E3D7C2' },
  highlighted: { backgroundColor: '#FAEDCE' },
  name: { flex: 1.55, minWidth: 0, textAlign: 'left' },
  cell: { flex: 1, minWidth: 0, color: '#17261F', fontSize: 12, fontWeight: '800', textAlign: 'right' },
  player: { color: '#17261F', fontSize: 13, fontWeight: '900' },
  status: { color: '#685F50', fontSize: 11, marginTop: 2 },
  gain: { color: '#246B57' },
  loss: { color: '#A93831' },
});
