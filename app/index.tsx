import { useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { games } from '@/src/data/games';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>NEPAL'S TABLE, IN YOUR POCKET</Text>
        <Text style={styles.title}>Gamepal</Text>
        <Text style={styles.subtitle}>Traditional card and board games, gathered in one place.</Text>
      </View>

      <FlatList
        data={games}
        keyExtractor={(game) => game.slug}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<Text style={styles.sectionTitle}>Choose a game</Text>}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/game/${item.slug}`)} style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
              <View style={[styles.badge, item.kind === 'Card' ? styles.cardBadge : styles.boardBadge]}>
                <Text style={styles.badgeText}>{item.kind}</Text>
              </View>
              <View style={styles.cardCopy}>
                <Text style={styles.gameName}>{item.name}</Text>
                <Text style={styles.nepaliName}>{item.nepaliName}</Text>
                <Text style={styles.meta}>{item.players} · {item.duration}</Text>
                <Text style={styles.summary} numberOfLines={2}>{item.summary}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#17261F' },
  hero: { backgroundColor: '#17261F', paddingHorizontal: 24, paddingTop: 20, paddingBottom: 30 },
  eyebrow: { color: '#D5A94E', fontSize: 11, fontWeight: '800', letterSpacing: 1.6 },
  title: { color: '#FFF8EA', fontSize: 48, lineHeight: 54, fontWeight: '900', marginTop: 6 },
  subtitle: { color: '#C8D3CC', fontSize: 16, lineHeight: 23, maxWidth: 330, marginTop: 6 },
  list: { backgroundColor: '#F4ECDD', padding: 18, paddingBottom: 40 },
  sectionTitle: { color: '#17261F', fontSize: 22, fontWeight: '800', marginBottom: 14 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFBF3', borderRadius: 18, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E3D7C2' },
  cardPressed: { opacity: 0.72, transform: [{ scale: 0.99 }] },
  badge: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cardBadge: { backgroundColor: '#A93831' },
  boardBadge: { backgroundColor: '#246B57' },
  badgeText: { color: '#FFF', fontSize: 10, fontWeight: '800' },
  cardCopy: { flex: 1, marginLeft: 14 },
  gameName: { color: '#17261F', fontSize: 18, fontWeight: '800' },
  nepaliName: { color: '#875D2A', fontSize: 13, marginTop: 1 },
  meta: { color: '#68736D', fontSize: 12, fontWeight: '600', marginTop: 5 },
  summary: { color: '#425047', fontSize: 13, lineHeight: 18, marginTop: 5 },
  chevron: { color: '#A93831', fontSize: 32, marginLeft: 8 },
});
