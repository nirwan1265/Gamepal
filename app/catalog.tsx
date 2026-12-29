import { Portrait } from '@/src/character/Stage';
import { Balances, Shop, type ShopTab } from '@/src/arcade/ShopModal';
import { icons, shopIcon } from '@/src/arcade/shopArt';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { art, rays, stadium } from '@/src/arcade/art';
import { Lettering, Popup, Raised, s } from '@/src/arcade/Arcade';
import { useProgress } from '@/src/arcade/ProgressProvider';
import { localDay, questsFor, type Period } from '@/src/arcade/progress';
import { games } from '@/src/data/games';

const worldGames = [
  { name: 'New Skate Park', place: 'New Road', icon: '🛹', color: '#057a7f', path: '/kathmandu?arrival=skate' },
  { name: 'Pool', place: 'Rosie', icon: '🎱', color: '#1d68b0', path: '/play/cue?game=pool&table=1' },
  { name: 'Snooker', place: 'Rosie', icon: '🔴', color: '#158457', path: '/play/cue?game=snooker&table=1' },
  { name: 'Darts', place: 'Rosie', icon: '🎯', color: '#b83156', path: '/play/darts?board=1' },
  { name: 'Nepville', place: 'Farm', icon: '🚜', color: '#797919', path: '/nepville' },
  { name: 'Soltini Casino', place: 'Practice', icon: '🎰', color: '#6941b1', path: '/casino' },
] as const;

function Quests({ close }: { close: () => void }) {
  const { data, ready, saveFailed } = useProgress();
  const [period, setPeriod] = useState<Period>('Daily');
  const [day, setDay] = useState(localDay);
  useEffect(() => {
    const timer = setInterval(() => setDay(localDay()), 15000);
    return () => clearInterval(timer);
  }, []);
  const quests = questsFor(data, day, period);
  const done = quests.filter(q => q.count >= q.target).length;
  const total = quests.reduce((sum, q) => sum + q.reward, 0);
  const paid = quests.reduce((sum, q) => sum + (q.count >= q.target ? q.reward : 0), 0);
  return <Popup title="Quests" close={close}>
    <View style={styles.filters}>
      {(['Daily', 'Weekly'] as const).map(name => <Pressable key={name} accessibilityRole="button"
        accessibilityState={{ selected: name === period }} onPress={() => setPeriod(name)}
        style={[styles.tab, styles.grow, name === period && styles.active]}>
        <Text style={[s.type, styles.tabText, name === period && styles.activeText]}>{name}</Text>
      </Pressable>)}
    </View>
    {!ready ? <Text style={s.copy}>Loading quests…</Text> : <>
      <View style={s.line}>
        <Image source={art.quests.image} style={styles.chest} />
        <View style={styles.grow}>
          <Text style={s.label}>{done === quests.length ? 'All quests complete!' : `${done} of ${quests.length} complete`}</Text>
          <Text style={s.copy}>{period === 'Daily' ? 'Resets at midnight' : 'Resets Monday at midnight'}</Text>
          <Text style={styles.payout}>{paid} of {total} cash earned · Paid automatically</Text>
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
          <View style={styles.reward}>
            <View style={styles.cashRow}>
              <Image source={icons.cash} resizeMode="contain" style={styles.bill} />
              <Text style={s.label}>+{q.reward}</Text>
            </View>
            <Text style={styles.payout}>{count === q.target ? '✓ Paid' : count + '/' + q.target}</Text>
          </View>
        </View>;
      })}
      {saveFailed && <Text style={s.copy}>Device storage unavailable. Progress is temporary.</Text>}
    </>}
  </Popup>;
}

export default function HomeScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<'All' | 'Card' | 'Board' | 'Outdoor' | 'World'>('All');
  const [shop, setShop] = useState<ShopTab>();
  const [quests, setQuests] = useState(false);
  const { width, height, fontScale } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const usable = Math.min(width - left - right, 1300);
  const compact = usable < 1080 * fontScale;
  const iconsOnly = usable < 1290 * fontScale;
  const stack = usable < 775 * fontScale;
  const small = usable < 710;
  const gap = small ? 12 : 18;
  const columns = fontScale > 1.4 || usable < 318 ? 1 : usable >= 990 ? 4 : usable >= 660 ? 3 : 2;
  const tile = Math.floor((usable - (columns + 1) * gap) / columns);
  const vertical = tile < 200 || fontScale > 1.2;
  const size = vertical ? Math.min(108, tile * .56) : Math.min(tile * .45, height < 400 ? 84 : 126);
  const filters = <View style={styles.filters}>
    {(['All', 'Card', 'Board', 'Outdoor', 'World'] as const).map(kind =>
      <Pressable accessibilityRole="button" key={kind} accessibilityLabel={kind + ' games'} accessibilityState={{ selected: filter === kind }}
        onPress={() => setFilter(kind)} style={[styles.tab, styles.slim, kind === filter && styles.active]}>
        <Text style={[s.type, styles.tabText, filter === kind && styles.activeText]}>{kind === 'All' ? 'All games' : kind === 'Outdoor' || kind === 'World' ? kind : kind + 's'}</Text>
      </Pressable>)}
  </View>;
  return <ImageBackground source={stadium} imageStyle={s.fill} resizeMode={width > height ? "stretch" : "cover"} style={styles.screen}>
    <SafeAreaView style={styles.safe}>
      <ScrollView key={filter} contentContainerStyle={[styles.scroll, { width: usable, paddingHorizontal: gap }]}>
        <View style={[styles.top, compact && styles.narrow]}>
          <View style={styles.buttons}>
            <Pressable accessibilityRole="button" accessibilityLabel="Player profile" onPress={() => router.push('/profile')}>
              <View style={styles.portrait}><Portrait still /></View>
            </Pressable>
            <View accessibilityRole="header" accessibilityLabel="Gamepal" style={styles.logo}>
              <Lettering size={iconsOnly ? 32 : 42}>Game</Lettering>
              <Lettering color="#ffdc39" size={iconsOnly ? 32 : 42}>pal</Lettering>
            </View>
          </View>
          {!stack && <Balances open={setShop} small={iconsOnly} />}
          {!compact && filters}
          <View style={styles.buttons}>
            <Raised color="#ee6333" label="Shop" onPress={() => setShop('games')} style={iconsOnly ? s.square : styles.questButton}>
              <Image source={shopIcon} style={iconsOnly ? styles.smallIcon : styles.questIcon} />
              {!iconsOnly && <Lettering size={18}>Shop</Lettering>}
            </Raised>
            <Raised color="#8534db" label="Quests" onPress={() => setQuests(true)} style={iconsOnly ? s.square : styles.questButton}>
              <Image source={art.quests.image} style={iconsOnly ? styles.smallIcon : styles.questIcon} />
              {!iconsOnly && <Lettering size={18}>Quests</Lettering>}
            </Raised>
            <Raised color="#2374de" label="Settings" onPress={() => router.push('/settings')} style={s.square}>
              <Text style={s.icon}>⚙︎</Text>
            </Raised>
          </View>
        </View>
        {compact && <View style={styles.lower}>
          {stack && <Balances open={setShop} small />}
          {filters}
        </View>}
        <Raised color="#14776c" label="Back to open world" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} style={{alignSelf: 'stretch', marginTop: 12, minHeight: 48}}><Lettering size={22}>‹  Back to open world</Lettering></Raised>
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
          {(filter === 'All' || filter === 'World') && worldGames.map(game =>
            <Raised key={game.name} label={game.name} color={game.color}
              style={[styles.tile, { width: tile, minHeight: size * .89 }, vertical && styles.vertical]}
              onPress={() => router.push(game.path)}>
              <View pointerEvents="none" style={styles.light}>
                <Image source={rays} style={{ width: size * 2, height: size * 2, marginLeft: vertical ? 0 : size - tile + 12 }} />
              </View>
              <Text style={{width:size, textAlign:'center',fontSize:size*.65}}>{game.icon}</Text>
              <View style={[styles.caption, !vertical && styles.grow]}>
                <Lettering size={game.name.length > 11 ? 18 : vertical || tile < 235 ? 20 : 23}>{game.name}</Lettering>
                <Text style={styles.players}>{game.place}</Text>
              </View>
            </Raised>)}
        </View>
      </ScrollView>
      {shop && <Shop initial={shop} close={() => setShop(undefined)} />}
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
  narrow: { marginBottom: 8 },
  lower: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 8 },
  smallIcon: { width: 42, height: 42 },
  portrait: { overflow: 'hidden', width: 47, height: 47, borderRadius: 24, borderColor: '#ffdc59', borderWidth: 3, backgroundColor: '#271b63', boxShadow: '0px 3px 0px #342277' },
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
  chest: { width: 58, height: 58 },
  reward: { alignItems: 'center', minWidth: 58 },
  cashRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  bill: { width: 29, height: 26 },
  payout: { color: '#81ffdc', fontSize: 14, fontWeight: '800' },
  questArt: { width: 44, height: 44 },
});
