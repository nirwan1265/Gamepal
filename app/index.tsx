import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { art, rays, stadium } from '@/src/arcade/art';
import { Lettering, Popup, Raised, s } from '@/src/arcade/Arcade';
import { useProgress } from '@/src/arcade/ProgressProvider';
import { localDay, questsFor } from '@/src/arcade/progress';
import { games } from '@/src/data/games';

function Quests({ close }: { close: () => void }) {
  const { data, ready, saveFailed } = useProgress();
  const [day, setDay] = useState(localDay);
  useEffect(() => {
    const timer = setInterval(() => setDay(localDay()), 15000);
    return () => clearInterval(timer);
  }, []);
  const quests = questsFor(data, day);
  const done = quests.filter(q => q.count >= q.target).length;
  return <Popup title="Daily quests" close={close}>
    {!ready ? <Text style={s.copy}>Loading quests…</Text> : <>
      <View style={s.line}>
        <Image source={art.quests.image} style={styles.chest} />
        <View style={styles.grow}>
          <Text style={s.label}>{done === quests.length ? 'All quests complete!' : `${done} of ${quests.length} complete`}</Text>
          <Text style={s.copy}>Resets at midnight</Text>
        </View>
      </View>
      {quests.map(q => {
        const count = Math.min(q.count, q.target);
        return <View key={q.label} style={[s.box, s.line]}>
          <Image source={art[q.art].image} style={styles.questArt} />
          <View style={styles.grow}>
            <Text style={s.copy}>{q.label}</Text>
            <View accessibilityRole="progressbar" accessibilityLabel={q.label}
              accessibilityValue={{ now: count, min: 0, max: q.target }} style={styles.track}>
              <View style={[styles.bar, { width: `${100 * count / q.target}%` }]} />
            </View>
          </View>
          <Text style={s.label}>{count === q.target ? '✓' : `${count}/${q.target}`}</Text>
        </View>;
      })}
      {saveFailed && <Text style={s.copy}>Device storage unavailable. Progress is temporary.</Text>}
    </>}
  </Popup>;
}

export default function HomeScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<'All' | 'Card' | 'Board'>('All');
  const [quests, setQuests] = useState(false);
  const { width, height, fontScale } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const usable = Math.min(width - left - right, 1120);
  const compact = usable < 560 || fontScale > 1.12;
  const small = usable < 710;
  const gap = small ? 12 : 18;
  const columns = fontScale > 1.4 || usable < 318 ? 1 : usable >= 990 ? 4 : usable >= 660 ? 3 : 2;
  const tile = Math.floor((usable - (columns + 1) * gap) / columns);
  const vertical = tile < 200 || fontScale > 1.2;
  const size = vertical ? Math.min(108, tile * .56) : Math.min(tile * .45, height < 400 ? 84 : 126);
  const filters = <View style={styles.filters}>
    {(['All', 'Card', 'Board'] as const).map(kind =>
      <Pressable accessibilityRole="button" key={kind} accessibilityLabel={kind + ' games'} accessibilityState={{ selected: filter === kind }}
        onPress={() => setFilter(kind)} style={[styles.tab, small && !compact && styles.slim, kind === filter && styles.active]}>
        <Text style={[s.type, styles.tabText, filter === kind && styles.activeText]}>{kind === 'All' ? 'All games' : kind + 's'}</Text>
      </Pressable>)}
  </View>;
  return <ImageBackground source={stadium} imageStyle={s.fill} resizeMode={width > height ? "stretch" : "cover"} style={styles.screen}>
    <SafeAreaView style={styles.safe}>
      <ScrollView key={filter} contentContainerStyle={[styles.scroll, { width: usable, paddingHorizontal: gap }]}>
        <View style={[styles.top, compact && styles.narrow]}>
          <View accessibilityRole="header" accessibilityLabel="Gamepal" style={styles.logo}>
            <Lettering size={small ? 35 : 46}>Game</Lettering>
            <Lettering color="#ffdc39" size={small ? 35 : 46}>pal</Lettering>
          </View>
          {!compact && filters}
          <View style={styles.buttons}>
            <Raised color="#8534db" label="Daily quests" onPress={() => setQuests(true)} style={styles.questButton}>
              <Image source={art.quests.image} style={styles.questIcon} />
              <Lettering size={18}>Quests</Lettering>
            </Raised>
            <Raised color="#2374de" label="Settings" onPress={() => router.push('/settings')} style={s.square}>
              <Text style={s.icon}>⚙︎</Text>
            </Raised>
          </View>
        </View>
        {compact && filters}
        <View style={[styles.grid, { columnGap: gap, rowGap: vertical ? 28 : 26 }]}>
          {games.filter(game => filter === 'All' || game.kind === filter).map(game => {
            const { image, color } = art[game.slug];
            const name = game.name.split(' / ')[0];
            return <Raised key={game.slug} label={game.name} color={color}
              style={[styles.tile, { width: tile, minHeight: size * .89 }, vertical && styles.vertical]}
              onPress={() => router.push(`/game/${game.slug}`)}>
              <View pointerEvents="none" style={styles.light}>
                <Image source={rays} style={{ width: size * 2, height: size * 2, marginLeft: vertical ? 0 : size - tile + 12 }} />
              </View>
              <Image source={image} resizeMode="contain" style={{ width: size, height: size, marginTop: vertical ? -22 : -16 }} />
              <View style={[styles.caption, !vertical && styles.grow]}>
                <Lettering size={name.length > 11 ? 18 : vertical || tile < 235 ? 20 : 23}>{name}</Lettering>
                <Text style={styles.players}>{game.players} players</Text>
              </View>
            </Raised>;
          })}
        </View>
      </ScrollView>
      {quests && <Quests close={() => setQuests(false)} />}
    </SafeAreaView>
  </ImageBackground>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#76caff' },
  safe: { flex: 1, alignItems: 'center' },
  grow: { flex: 1 },
  scroll: { alignItems: 'center', paddingBottom: 34, paddingTop: 12 },
  top: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' },
  narrow: { marginBottom: 12 },
  logo: { flexDirection: 'row', transform: [{ rotate: '-5deg' }], paddingLeft: 3 },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  questButton: { flexDirection: 'row', paddingRight: 10, gap: 3 },
  questIcon: { marginLeft: -7, width: 47, height: 47, marginTop: -7 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', borderRadius: 19, padding: 3, backgroundColor: '#271b63', boxShadow: '0px 3px 0px #34227760' },
  tab: { minHeight: 44, borderRadius: 16, paddingHorizontal: 14, justifyContent: 'center' },
  slim: { paddingHorizontal: 8 },
  tabText: { fontSize: 17 },
  activeText: { color: '#331c56' },
  active: { backgroundColor: '#ffda47', borderBottomColor: '#f49820', borderBottomWidth: 3 },
  grid: { marginTop: 35, flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'stretch', justifyContent: 'center' },
  tile: { flexDirection: 'row', paddingHorizontal: 4 },
  vertical: { flexDirection: 'column', paddingBottom: 9 },
  caption: { alignItems: 'center', paddingHorizontal: 2, paddingVertical: 4, gap: 7 },
  players: { color: '#fff', fontWeight: '800', fontSize: 12, backgroundColor: '#1a124d85', borderRadius: 10, paddingVertical: 2, paddingHorizontal: 9 },
  light: { ...StyleSheet.absoluteFill, borderRadius: 17, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', opacity: .7 },
  track: { backgroundColor: '#160e43', height: 12, borderRadius: 12, marginTop: 7, overflow: 'hidden' },
  bar: { backgroundColor: '#ffcc38', height: '100%', borderRadius: 12 },
  chest: { width: 80, height: 80 },
  questArt: { width: 44, height: 44 },
});
