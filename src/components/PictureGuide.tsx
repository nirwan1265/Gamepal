import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Lettering, Raised, s } from '../arcade/Arcade';
import { pictureGuides } from '../data/pictureGuides';
import type { Game } from '../data/games';

export function PictureGuide({ game, close }: { game: Game; close: () => void }) {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pictureWidth = Math.max(240, (height * 0.98 - insets.top - insets.bottom - 168) / 0.54);
  const wide = width > height && width > 590;
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const { image, steps } = pictureGuides[game.slug];
  const step = steps[index];
  const [x, y, w, h] = step.focus;
  const scale = zoom ? Math.min(3, 380 / w, 206 / h) : 1;
  const left = Math.max(400 - 400 * scale, Math.min(0, 200 - (x + w / 2) * scale));
  const top = Math.max(216 - 216 * scale, Math.min(0, 108 - (y + h / 2) * scale));
  const last = index === steps.length - 1;
  function move(next: number) {
    setZoom(false);
    setIndex(next);
  }
  return <Modal transparent visible supportedOrientations={['landscape', 'portrait']} onRequestClose={close}>
    <SafeAreaView style={styles.overlay}>
      <View style={styles.panel}>
        <View style={styles.row}>
          <Text style={styles.header}>{game.name.split(' / ')[0]} · Tutorial</Text>
          <Text style={styles.count}>{index + 1} / {steps.length}</Text>
          <Raised label="Close tutorial" color="#b62556" style={s.square} onPress={close}><Text style={s.icon}>×</Text></Raised>
        </View>
        <ScrollView key={index} contentContainerStyle={[styles.lesson, wide && styles.horizontal]}>
          <View style={wide ? { flex: 1.65, maxWidth: pictureWidth } : { width: '100%' }}>
            <Pressable accessibilityRole="button" accessibilityLabel={zoom ? 'Show whole screen' : 'Zoom in on highlighted area'}
              style={styles.screen} onPress={() => setZoom(!zoom)}>
              <Image source={image} resizeMode="stretch" style={{ position: 'absolute',
                width: `${100 * scale}%`, height: `${100 * scale}%`, left: `${left / 4}%`, top: `${top / 2.16}%` }} />
              <View style={[styles.highlight, { left: `${(left + x * scale) / 4}%`, top: `${(top + y * scale) / 2.16}%`,
                width: `${w * scale / 4}%`, height: `${h * scale / 2.16}%` }]} />
            </Pressable>
            <Text style={styles.zoom}>{zoom ? 'Tap picture to zoom out' : 'Tap picture for a closer look'}</Text>
          </View>
          <View style={[{ gap: 8 }, wide && { flex: 1, minWidth: Math.min(300, 210 * fontScale) }]}>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>{step.title}</Text>
            <Text style={styles.copy}>{step.instruction}</Text>
            {step.examples?.map((hand, i) => <View key={hand} style={styles.hand}>
              {step.ranks && <Text style={styles.count}>{step.ranks[i]}</Text>}
              {hand.split(' ').map((card, j) => <Text key={j} style={[styles.card, /[♥♦]/.test(card) && { color: '#b32031' }]}>{card}</Text>)}
            </View>)}
          </View>
        </ScrollView>
        <View style={styles.row}>
          <Raised label={index ? 'Previous step' : 'Exit tutorial'} color="#51418c" style={styles.button}
            onPress={() => index ? move(index - 1) : close()}><Lettering size={18}>{index ? '‹ Back' : 'Exit'}</Lettering></Raised>
          <View style={styles.track}><View style={[styles.fill, { width: `${100 * (index + 1) / steps.length}%` }]} /></View>
          <Raised label={last ? 'Done' : 'Next step'} color="#1266bf" style={styles.button}
            onPress={() => last ? close() : move(index + 1)}><Lettering size={18}>{last ? 'Done' : 'Next ›'}</Lettering></Raised>
        </View>
      </View>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#090622dc', alignItems: 'center', justifyContent: 'center' },
  panel: { width: '98%', maxWidth: 1080, maxHeight: '98%', borderRadius: 20, backgroundColor: '#211c50', padding: 10, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  header: { flex: 1, fontFamily: 'Lilita', color: 'white', fontSize: 21 },
  count: { color: '#afefff', fontWeight: '800' },
  lesson: { gap: 14, alignItems: 'center', padding: 4 },
  horizontal: { flexDirection: 'row' },
  screen: { width: '100%', aspectRatio: 400 / 216, overflow: 'hidden', borderRadius: 10 },
  highlight: { position: 'absolute', borderRadius: 7, borderWidth: 3, borderColor: '#ffdf44', boxShadow: '0 0 0 2px #281753, 0 0 0 1800px #08062455' },
  zoom: { textAlign: 'center', fontSize: 13, color: '#d5cdfd', marginTop: 4 },
  title: { color: '#ffdc60', fontFamily: 'Lilita', fontSize: 22 },
  copy: { color: 'white', fontSize: 16, lineHeight: 22 },
  hand: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  card: { padding: 5, borderRadius: 5, backgroundColor: '#fffaf1', color: '#192237', fontWeight: '900', fontSize: 17 },
  button: { paddingHorizontal: 18 },
  track: { flex: 1, height: 6, backgroundColor: '#554888', borderRadius: 4 },
  fill: { backgroundColor: '#ffdc60', height: 6, borderRadius: 4 },
});
