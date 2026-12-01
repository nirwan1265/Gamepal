import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { games } from '@/src/data/games';

const art: Partial<Record<string, number>> = {
  marriage: require('../assets/catalog/marriage.jpg'),
  flash: require('../assets/catalog/flash.jpg'),
  kitti: require('../assets/catalog/kitti.jpg'),
  'call-break': require('../assets/catalog/call-break.jpg'),
  joker: require('../assets/catalog/joker.jpg'),
  'in-between': require('../assets/catalog/in-between.jpg'),
  dhumbal: require('../assets/catalog/dhumbal.jpg'),
  jutpatti: require('../assets/catalog/jutpatti.jpg'),
  baghchal: require('../assets/catalog/baghchal.jpg'),
  ludo: require('../assets/catalog/ludo.jpg'),
  carrom: require('../assets/catalog/carrom.jpg'),
  'snakes-and-ladders': require('../assets/catalog/snakes-and-ladders.jpg'),
  chess: require('../assets/catalog/chess.jpg'),
  'twenty-nine': require('../assets/catalog/twenty-nine.jpg'),
};

export default function HomeScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<'All' | 'Card' | 'Board'>('All');
  const { width, fontScale } = useWindowDimensions();
  const contentWidth = Math.min(width, 1100);
  const columns = fontScale > 1.35 || contentWidth < 370 ? 1 : contentWidth >= 930 ? 4 : contentWidth >= 680 ? 3 : 2;
  const tileWidth = (contentWidth - 32 - (columns - 1) * 12) / columns;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          <View style={styles.heroInner}>
            <View style={styles.heroTop}>
              <Text accessibilityRole="header" style={styles.title}>Gamepal</Text>
              <Pressable accessibilityRole="button" onPress={() => router.push('/settings')} style={styles.settings}>
                <Text style={styles.settingsText}>Settings</Text>
              </Pressable>
            </View>
            <Text style={styles.subtitle}>Nepali games and tabletop classics</Text>
            <View style={styles.shortcuts}>
              {(['All', 'Card', 'Board'] as const).map(kind => (
                <Pressable key={kind} accessibilityRole="button" accessibilityState={{ selected: filter === kind }}
                  onPress={() => setFilter(kind)} style={[styles.shortcut, filter === kind && styles.shortcutSelected]}>
                  <Text style={[styles.settingsText, filter === kind && styles.shortcutSelectedText]}>{kind} games</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
        <View style={styles.catalog}>
          {(['Card', 'Board'] as const).filter(kind => filter === 'All' || kind === filter).map(kind => (
            <View key={kind} style={styles.section}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>{kind} games</Text>
              <View style={styles.grid}>
                {games.filter(game => game.kind === kind).map(game => (
                  <View key={game.slug} style={[styles.tile, { width: tileWidth }]}>
                    <Pressable accessibilityRole="button" accessibilityLabel={`How to play ${game.name}`}
                      onPress={() => router.push(`/game/${game.slug}`)} style={({ pressed }) => pressed && styles.pressed}>
                      <Image source={art[game.slug]} resizeMode="cover" style={[styles.art, { height: tileWidth - 2 }]} />
                      <View style={styles.info}>
                        <Text style={styles.nepali}>{game.nepaliName}</Text>
                        <Text style={styles.name}>{game.name}</Text>
                        <Text style={styles.players}>{game.players} players <Text style={styles.rule}>· Rules ›</Text></Text>
                      </View>
                    </Pressable>
                    <View style={styles.modes}>
                      {(['solo', 'local'] as const).map(mode => (
                        <Pressable key={mode} accessibilityRole="button" accessibilityLabel={`Play ${game.name} ${mode}`}
                          onPress={() => router.push({ pathname: `/play/${game.slug}`, params: { mode } })}
                          style={({ pressed }) => [styles.mode, mode === 'solo' ? styles.solo : styles.local, pressed && styles.pressed]}>
                          <Text style={[styles.modeText, mode === 'solo' && styles.soloText]}>{mode === 'solo' ? 'Solo' : 'Local'}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#17261F' },
  scroll: { flexGrow: 1, backgroundColor: '#F4ECDD' },
  hero: { backgroundColor: '#17261F', borderBottomWidth: 3, borderBottomColor: '#C79B49' },
  heroInner: { width: '100%', maxWidth: 1100, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 23 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { color: '#FFF8EA', fontSize: 42, fontWeight: '900', flexShrink: 1 },
  subtitle: { color: '#D6E1D9', fontSize: 15, marginTop: 4 },
  settings: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, backgroundColor: '#293D34', borderRadius: 10 },
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  shortcut: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#526858' },
  shortcutSelected: { backgroundColor: '#E6C57F', borderColor: '#E6C57F' },
  shortcutSelectedText: { color: '#18261F' },
  settingsText: { color: '#FFF8EA', fontWeight: '700' },
  catalog: { maxWidth: 1100, width: '100%', alignSelf: 'center', paddingHorizontal: 16, paddingTop: 22, paddingBottom: 32, gap: 28 },
  section: { gap: 12 },
  sectionTitle: { color: '#17261F', fontSize: 24, fontWeight: '900' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { backgroundColor: '#FFFBF3', borderRadius: 12, borderWidth: 1, borderColor: '#DCCDB6', overflow: 'hidden', justifyContent: 'space-between' },
  art: { width: '100%', backgroundColor: '#263C33' },
  info: { paddingHorizontal: 10, paddingTop: 9, gap: 2 },
  nepali: { color: '#785025', fontSize: 13, fontWeight: '700' },
  name: { color: '#17261F', fontSize: 18, fontWeight: '900' },
  players: { color: '#4B5D53', fontSize: 12, marginTop: 3 },
  rule: { color: '#235E4A', fontWeight: '800' },
  modes: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8 },
  mode: { minHeight: 44, minWidth: 44, flexGrow: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 7, paddingHorizontal: 7 },
  solo: { backgroundColor: '#245C49' },
  local: { backgroundColor: '#EAE1CE' },
  modeText: { color: '#253832', fontWeight: '800', fontSize: 13 },
  soloText: { color: '#FFF8EA' },
  pressed: { opacity: 0.7 },
});
