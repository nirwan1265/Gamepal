import { DealerCharacter } from './DealerCharacter';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { tableBackgrounds, tableDesigns, useTableScenery, type TableDesign } from './TableScenery';

const choices = Object.keys(tableDesigns) as TableDesign[];
const gap = 10;

export function TableDesignPicker({ shop = false }: { shop?: boolean }) {
  const { design, selectDesign, dealer, theme, loading } = useTableScenery();
  const [width, setWidth] = useState(0);
  const columns = width >= 430 ? 3 : width >= 265 ? 2 : 1;
  const tileWidth = Math.floor((width - (columns - 1) * gap) / columns);

  return <View style={styles.section}>
    <Text accessibilityRole="header" style={[styles.heading, shop && styles.shopHeading]}>Card tables</Text>
    <Text style={[styles.hint, shop && styles.shopHint]}>Choose one for all nine card games.</Text>
    <View accessibilityRole="radiogroup" accessibilityLabel="Card tables" style={styles.grid}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {choices.map(key => {
        const selected = design === key;
        const { label, preview, seat } = tableDesigns[key];
        return <Pressable key={key} accessibilityRole="radio" accessibilityLabel={label + ' table'}
          aria-checked={selected} disabled={loading} onPress={() => selectDesign(key)}
          style={({ pressed }) => [styles.tile, { width: tileWidth || '100%', backgroundColor: seat },
            selected && styles.selected, pressed && styles.pressed]}>
          <View pointerEvents="none" aria-hidden style={styles.scene}>
            <Image source={tableBackgrounds[theme].image} resizeMode="cover" style={styles.backdrop} />
            <Image source={preview} resizeMode="stretch" style={styles.preview} />
            <View style={styles.dealer}><DealerCharacter host={dealer}/></View>
            {selected && <Text style={styles.check}>✓</Text>}
          </View>
          <Text style={[styles.name, selected && styles.selectedName]}>{label}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  section: { width: '100%', maxWidth: 870, gap: 4 },
  heading: { color: '#211A54', fontSize: 30, fontWeight: '900' },
  shopHeading: { color: '#ffdb63', fontFamily: 'Lilita', fontWeight: 'normal', fontSize: 22 },
  hint: { color: '#494369', fontSize: 15, fontWeight: '600' },
  shopHint: { color: '#f1efff' },
  grid: { marginTop: 6, flexDirection: 'row', flexWrap: 'wrap', gap },
  tile: { borderWidth: 3, borderRadius: 16, borderColor: '#7869AE', overflow: 'hidden', minHeight: 44 },
  selected: { borderColor: '#FFCE43', backgroundColor: '#FFCE43' },
  pressed: { transform: [{ scale: 0.97 }] },
  scene: { width: '100%', aspectRatio: 2, backgroundColor: '#110E2B' },
  backdrop: { ...StyleSheet.absoluteFill, width: '100%', height: '100%', opacity: 0.54 },
  preview: { position: 'absolute', width: '98%', height: '89%', left: '1%', bottom: 0 },
  dealer: { position: 'absolute', width: '22%', height: '30%', left: '39%', top: 0 },
  check: { position: 'absolute', top: 2, right: 2, backgroundColor: '#FFCE43', color: '#211A54',
    borderRadius: 14, overflow: 'hidden', textAlign: 'center', minWidth: 23, lineHeight: 23, fontWeight: '900' },
  name: { fontFamily: 'Lilita', fontSize: 17, color: 'white', textAlign: 'center', padding: 5 },
  selectedName: { color: '#211A54' },
});
