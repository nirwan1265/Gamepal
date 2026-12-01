import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { games } from '@/src/data/games';

const playModes = {
  dhumbal: {route:'/play/dhumbal',title:'Play Dhumbal / Jhyap',copy:'Lower your hand and call at five points or less. Three rounds for 2–6 seats, solo against computers or local friends.'},
  jutpatti: {route:'/play/jutpatti',title:'Play Joot Paati / Jutpatti',copy:'Build three pairs with wild cards. A 2–6 seat table with solo computers or private local play.'},
  baghchal: { route: '/play/baghchal', title: 'Play Baghchal · solo or with a friend', copy: 'Choose Tigers or Goats against an Easy, Medium, or Hard computer, or share the board with a friend. Legal moves stay highlighted as you learn.' },
  chess: { route: '/play/chess', title: 'Play Chess · solo or with a friend', copy: 'Choose White or Black against an Easy, Medium, or Hard computer, or share the board with a friend. Tap or drag to a highlighted square.' },
  carrom: { route: '/play/carrom', title: 'Play Carrom · solo, singles or doubles', copy: 'Choose Easy, Medium or Hard computers and either colour, or play locally. Aim with a goti direction preview, then pull the striker to shoot.' },
  'snakes-and-ladders': { route: '/play/snakes-and-ladders', title: 'Race to 100, 250, 500, or 1,000', copy: 'Pick a random Easy, Medium, or Hard board and race computers or friends. Snake heads move on Hard.' },
  ludo: { route: '/play/ludo', title: 'Play Ludo solo or with 2–6 players', copy: 'Choose Easy, Medium or Hard computers, or local play. Race on a classic or six-arm board with protected stars.' },
  'in-between': { route: '/play/in-between', title: 'Play In Between', copy: 'Play solo against Easy, Medium, or Hard computers, or locally with friends. Bet against the pot over five rounds.' },
  marriage: { route: '/play/marriage', title: 'Play Marriage · solo or with friends', copy: 'Practice against Easy, Medium, or Hard computers, or play locally with 2–5 players.' },
  flash: { route: '/play/flash', title: 'Play Flash · solo or with friends', copy: 'Choose a boot and play blind or seen against Easy, Medium, or Hard computers, or share a local table.' },
  kitti: { route: '/play/kitti', title: 'Play Kitti · solo or with friends', copy: 'Build three ordered hands against Easy, Medium, or Hard computers, or play locally. Undecided pots carry into the next deal.' },
  'call-break': { route: '/play/call-break', title: 'Play a five-deal Call Break match', copy: 'Practice against Easy, Medium, or Hard computers, or play locally. Call tricks and score across five deals.' },
  'twenty-nine': { route: '/play/twenty-nine', title: 'Play 29 · solo or with friends', copy: 'Bid, pick a hidden trump, and collect points with the teammate across from you.' },
  joker: { route: '/play/joker', title: 'Avoid the final Joker', copy: 'Play solo against three computers or locally with friends. Discard rank pairs and avoid holding the final Joker.' },
} as const;

export default function GameScreen() {
  const { left, right, bottom } = useSafeAreaInsets();
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const game = games.find((candidate) => candidate.slug === slug);

  if (!game) {
    return <View style={styles.missing}><Text style={styles.title}>Game not found</Text></View>;
  }
  const playMode = playModes[game.slug as keyof typeof playModes];

  return (
    <ScrollView contentContainerStyle={[styles.page, {
      paddingLeft: 22 + left, paddingRight: 22 + right, paddingBottom: 50 + bottom,
    }]}>
      <Stack.Screen options={{ title: game.name }} />
      <Text style={styles.nepaliName}>{game.nepaliName}</Text>
      <Text style={styles.title}>{game.name}</Text>
      <Text style={styles.summary}>{game.summary}</Text>

      <View style={styles.facts}>
        <Fact label="Players" value={game.players} />
        <Fact label="Time" value={game.duration} />
        <Fact label="Type" value={game.kind} />
      </View>

      {game.needsValidation && (
        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>Community check needed</Text>
          <Text style={styles.noticeText}>{game.needsValidation}</Text>
        </View>
      )}

      <Section title="What you need" items={game.equipment} />
      <Section title="Goal" items={[game.goal]} />
      <Section title="How to play" items={game.rules} numbered />
      {game.houseRules.length > 0 && <Section title="Agree before playing" items={game.houseRules} />}

      {playMode ? (
        <View style={styles.playCard}>
          <Text style={styles.placeholderEyebrow}>PLAYABLE PROTOTYPE</Text>
          <Text style={styles.placeholderTitle}>{playMode.title}</Text>
          <Text style={styles.placeholderText}>{playMode.copy}</Text>
          <Pressable style={styles.playButton} onPress={() => router.push(playMode.route)}><Text style={styles.playButtonText}>Play {game.name.split(' / ')[0]}</Text></Pressable>
        </View>
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderEyebrow}>PLAY MODE</Text>
          <Text style={styles.placeholderTitle}>Coming in a later milestone</Text>
          <Text style={styles.placeholderText}>This game’s engine will follow in a later milestone.</Text>
        </View>
      )}
    </ScrollView>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return <View style={styles.fact}><Text style={styles.factLabel}>{label}</Text><Text style={styles.factValue}>{value}</Text></View>;
}

function Section({ title, items, numbered = false }: { title: string; items: string[]; numbered?: boolean }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {items.map((item, index) => (
        <View key={`${title}-${index}`} style={styles.ruleRow}>
          <Text style={styles.ruleMarker}>{numbered ? `${index + 1}.` : '•'}</Text>
          <Text style={styles.ruleText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 22, paddingBottom: 50, backgroundColor: '#F4ECDD' },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F4ECDD' },
  nepaliName: { color: '#A93831', fontSize: 15, fontWeight: '700' },
  title: { color: '#17261F', fontSize: 38, fontWeight: '900', marginTop: 3 },
  summary: { color: '#425047', fontSize: 17, lineHeight: 25, marginTop: 8 },
  facts: { flexDirection: 'row', gap: 8, marginTop: 22 },
  fact: { flex: 1, backgroundColor: '#FFF8EA', padding: 12, borderRadius: 14 },
  factLabel: { color: '#8A7460', fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  factValue: { color: '#17261F', fontSize: 13, fontWeight: '800', marginTop: 4 },
  notice: { backgroundColor: '#F4DCA6', borderRadius: 14, padding: 15, marginTop: 18, borderLeftWidth: 4, borderLeftColor: '#A93831' },
  noticeTitle: { color: '#603B16', fontSize: 14, fontWeight: '800' },
  noticeText: { color: '#603B16', fontSize: 13, lineHeight: 19, marginTop: 4 },
  section: { marginTop: 28 },
  sectionTitle: { color: '#17261F', fontSize: 21, fontWeight: '900', marginBottom: 10 },
  ruleRow: { flexDirection: 'row', marginBottom: 10 },
  ruleMarker: { width: 27, color: '#A93831', fontSize: 15, fontWeight: '800' },
  ruleText: { flex: 1, color: '#33443A', fontSize: 15, lineHeight: 22 },
  placeholder: { backgroundColor: '#17261F', borderRadius: 20, padding: 20, marginTop: 25 },
  playCard: { backgroundColor: '#246B57', borderRadius: 20, padding: 20, marginTop: 25 },
  placeholderEyebrow: { color: '#D5A94E', fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  placeholderTitle: { color: '#FFF8EA', fontSize: 20, fontWeight: '800', marginTop: 5 },
  placeholderText: { color: '#C8D3CC', fontSize: 14, lineHeight: 21, marginTop: 7 },
  playButton: { minHeight: 50, backgroundColor: '#D5A94E', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 17 },
  playButtonText: { color: '#17261F', fontSize: 15, fontWeight: '900' },
});
