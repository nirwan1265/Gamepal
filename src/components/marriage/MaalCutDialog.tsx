import { useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { MaalCut, Round } from '@/src/games/marriage/engine';
import { PlayingCard, suitSymbols } from '../PlayingCard';
import { TableAction } from '../TableAction';
import { useGameFeedback } from '../GameFeedback';

export function MaalCutDialog({ deck, onFinish }: { deck: MaalCut; onFinish: (result: Round) => void }) {
  const [result, setResult] = useState<Round>();
  const locked = useRef(false);
  const { cue } = useGameFeedback();
  function pick(index: number) {
    if (locked.current) return;
    locked.current = true;
    setResult(deck.choose(index));
    cue('card');
  }
  const card = result?.maalCard;
  return <Modal supportedOrientations={['landscape']} transparent visible animationType="fade" onRequestClose={() => { if (result) onFinish(result); }}>
    <SafeAreaView style={styles.shade}>
      <View accessibilityViewIsModal style={styles.panel}>
        {result && card ? <>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>
            Tiplu · {card.rank}{suitSymbols[card.suit]}
          </Text>
          <PlayingCard card={card} previewSize="Large" />
          <TableAction rail emphasized label="Continue" onPress={() => onFinish(result)} />
        </> : <>
          <Text accessibilityRole="header" style={styles.title}>Cut the maal</Text>
          <Text style={styles.hint}>Pick one of {deck.count} cards to set the Tiplu</Text>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.deck} persistentScrollbar>
            {Array.from({ length: deck.count }, (_, index) =>
              <PlayingCard key={index} faceDown dense previewSize="Medium"
                label={`Cut card ${index + 1} of ${deck.count}`} onPress={() => pick(index)} />)}
          </ScrollView>
        </>}
      </View>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  shade: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 12, backgroundColor: '#0C0926C9' },
  panel: { width: '100%', maxWidth: 780, maxHeight: '100%', alignItems: 'center', gap: 8,
    backgroundColor: '#221850', borderColor: '#EFC468', borderWidth: 2, borderRadius: 22, padding: 12 },
  title: { fontFamily: 'Lilita', fontSize: 26, color: '#FFDC62', textAlign: 'center' },
  hint: { fontSize: 16, fontWeight: '700', color: 'white', textAlign: 'center' },
  scroll: { width: '100%', flexShrink: 1, backgroundColor: '#120E36', borderRadius: 14 },
  deck: { padding: 9, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
});
