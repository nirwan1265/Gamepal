import { useTutorial } from '@/src/tutorial/TutorialProvider';
import { PictureGuide } from '@/src/components/PictureGuide';
import { GameTutorial } from '@/src/components/GameTutorial';
import { TrainingPanel } from '@/src/arcade/TrainingPanel';
import { Shop } from '@/src/arcade/ShopModal';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useRef, type ComponentRef } from 'react';
import { Image, ImageBackground, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Lettering, Popup, Raised, s } from '@/src/arcade/Arcade';
import { art, rays, stadium } from '@/src/arcade/art';
import { useProgress } from '@/src/arcade/ProgressProvider';
import { emptyStats } from '@/src/arcade/progress';
import { games, type Game } from '@/src/data/games';

function Stats({ game }: { game: Game }) {
  const { data, ready, saveFailed } = useProgress();
  if (!ready) return <Text style={s.copy}>Loading stats…</Text>;
  const { played, solo, wins, spent, net, wagered } = data.stats[game.slug] ?? emptyStats;
  const counts: Record<string, string> = {
    marriage: 'Rounds', flash: 'Deals', kitti: 'Deals', jutpatti: 'Rounds',
    'call-break': 'Matches', 'twenty-nine': 'Matches', dhumbal: 'Matches',
  };
  const unit = counts[game.slug] ?? 'Games';
  const money = game.slug === 'marriage';
  const betting = ['flash','kitti','in-between'].includes(game.slug);
  const amount = (value: number) => (money ? '$' : '') + value.toLocaleString(undefined, { maximumFractionDigits: 2 });
  const rows = [
    [unit + ' played', played], ['Solo wins', wins + ' / ' + solo], ['Local plays', played - solo],
    ...(betting ? [['Chips wagered', amount(wagered)]] : []),
    ...(money || betting || game.slug === 'call-break' ? [
      [money ? 'Play money lost' : 'Chips lost', amount(spent)],
      [money ? 'Net play money' : 'Net chips', amount(net)],
    ] : []),
  ];
  return <>
    <View style={s.line}>
      <Image style={styles.smallArt} source={art.stats.image} />
      <View style={styles.grow}>
        <Text style={s.label}>{game.name}</Text>
        <Text style={s.copy}>{played ? 'Completed on this device' : 'Finish a game to start tracking.'}</Text>
      </View>
    </View>
    {rows.map(([label, value]) => <View key={label} style={[s.line, s.box]}>
      <Text style={[s.copy, styles.grow]}>{label}</Text>
      <Text style={s.label}>{value}</Text>
    </View>)}
    {rows.length > 3 && <Text style={s.copy}>Money and chips are for solo play only. Losses count what you paid out on losing results.</Text>}
    {saveFailed && <Text style={s.copy}>Device storage unavailable. Progress is temporary.</Text>}
  </>;
}

function Rules({ game }: { game: Game }) {
  return <>
    <Text style={s.label}>{game.name} · {game.players} players · {game.duration}</Text>
    <Text style={s.copy}>{game.summary}</Text>
    {game.needsValidation && <Text style={[s.box, s.copy]}>{game.needsValidation}</Text>}
    {[{ title: 'What you need', items: game.equipment }, { title: 'Goal', items: [game.goal] },
      { title: 'How to play', items: game.rules }, { title: 'House rules', items: game.houseRules }]
      .filter(section => section.items.length).map(section =>
        <View key={section.title} style={[s.box, styles.rules]}>
          <Text style={s.label}>{section.title}</Text>
          {section.items.map((text, i) => <Text key={i} style={s.copy}>{section.items.length > 1 && `${i + 1}. `}{text}</Text>)}
        </View>)}
  </>;
}

type Panel = 'Tutorial' | 'How to play' | 'Play' | 'Shop' | 'Stats' | 'Rules' | 'Skills' | 'Stars';

export default function GameScreen() {
  const router = useRouter();
  const { step } = useTutorial();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const panelScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [panel, setPanel] = useState<Panel>();
  const game = games.find(candidate => candidate.slug === slug);
  const { width, height, fontScale } = useWindowDimensions();
  const { top, bottom, left, right } = useSafeAreaInsets();
  const wide = width - left - right > 490 && width > height && fontScale < 1.4;
  const space = height - top - bottom;
  const size = wide ? Math.min(295, space * .42, width * .32) : Math.min(width * .63, space * .31, 276);
  const back = () => router.canGoBack() ? router.back() : router.replace('/');
  if (!game) return <SafeAreaView><Raised label="Back to games" color="#5738dd" onPress={back}><Text style={s.copy}>Game not found · Back to games</Text></Raised></SafeAreaView>;

  const { image, color } = art[game.slug];
  const title = game.name.split(' / ')[0];
  const short = wide && space < 415;
  const titleSize = Math.min(short ? 38 : 59, (wide ? width * .45 : width * .9) / (Math.min(11, title.length) * .53));
  return <ImageBackground source={stadium} imageStyle={s.fill} resizeMode={width > height ? "stretch" : "cover"} style={styles.screen}>
    <View style={[StyleSheet.absoluteFill, { backgroundColor: color + 'a6' }]} />
    <SafeAreaView style={styles.grow}>
      <View style={styles.top}>
        <Raised label="Back to games" color="#2979df" onPress={back} style={s.square}><Text style={s.icon}>‹</Text></Raised>
        <Raised label="Tutorial" color="#176c92" onPress={() => setPanel('Tutorial')} style={styles.help}>
          <Lettering size={18}>Tutorial</Lettering>
        </Raised>
        <Raised label="How to play" color="#5234bb" onPress={() => setPanel('How to play')} style={styles.help}>
          <Lettering size={18}>How to play</Lettering>
        </Raised>
      </View>
      <ScrollView contentContainerStyle={[styles.content, wide && styles.wide]}>
        <View style={[styles.hero, wide && styles.grow]}>
          <Image source={rays} style={{ position: 'absolute', width: size * 1.95, height: size * 1.95 }} />
          <Image source={image} resizeMode="contain" style={{ width: size, height: size }} />
          <View style={styles.title}><Lettering size={titleSize} color="#ffe05a">{title}</Lettering></View>
          <Text style={styles.meta}>{game.nepaliName} · {game.players} players</Text>
        </View>
        <View style={[styles.actions, wide && styles.grow, short && styles.smallGap]}>
          {(['Play', 'Shop', 'Stats'] as const).map((item, index) =>
            <Raised key={item} mark={item === 'Play' ? 'game play' : undefined} label={item} color={['#eb393a', '#7130cf', '#1965d9'][index]}
              style={[styles.button, !index && styles.play, short && styles.short]}
              onPress={() => item === 'Play' && step?.id === 'press-play'
                ? router.push({ pathname: '/play/flash', params: { mode: 'solo', lesson: '1', guests: 'Gaurav,Subhash' } })
                : item === 'Play' && game.kind === 'Outdoor'
                ? router.push({ pathname: `/play/${game.slug}`, params: { mode: 'solo' } })
                : setPanel(item)}>
              <Lettering size={short ? (index ? 24 : 33) : (index ? 30 : 42)}>{item}</Lettering>
            </Raised>)}
          {(slug === 'volleyball' || slug === 'football') &&
            <Raised label="Skills" color="#c0690a" style={[styles.button, short && styles.short]} onPress={() => setPanel('Skills')}>
              <Lettering size={24}>★ Skills</Lettering>
            </Raised>}
        </View>
      </ScrollView>
      {panel === 'Tutorial' ? <PictureGuide game={game} close={() => setPanel(undefined)} /> : panel === 'Shop' || panel === 'Stars' ? <Shop initial={panel === 'Stars' ? 'stars' : 'games'} game={game} close={() => setPanel(panel === 'Stars' ? 'Skills' : undefined)} /> :
        panel && <Popup scrollRef={panelScroll} title={panel === 'Play' ? 'Play ' + title : panel} close={() => setPanel(undefined)}>
        {panel === 'How to play' ? <GameTutorial key={game.slug} game={game} finish={() => setPanel(undefined)} rules={() => setPanel('Rules')} /> : panel === 'Skills' ?
          <TrainingPanel football={slug === 'football'} showUpgrade={() => panelScroll.current?.scrollTo({ y: 0, animated: false })}
            shop={() => setPanel('Stars')} /> : panel === 'Play' ? <>
          <Text style={s.copy}>{game.summary}</Text>
          {(['solo', 'local'] as const).map(mode =>
            <Raised key={mode} color={mode === 'solo' ? '#d92a64' : '#246adc'} label={mode === 'solo' ? 'Solo' : 'Local players'}
              style={styles.mode} onPress={() => {
                setPanel(undefined);
                router.push({ pathname: `/play/${game.slug}`, params: { mode } });
              }}>
              <Lettering size={24}>{mode === 'solo' ? 'Solo' : 'Local players'}</Lettering>
            </Raised>)}
        </> : panel === 'Stats' ? <Stats game={game} /> : <Rules game={game} />}
      </Popup>}
    </SafeAreaView>
  </ImageBackground>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#3469d1' },
  grow: { flex: 1 },
  top: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingTop: 8 },
  help: { paddingHorizontal: 14 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 30, paddingHorizontal: 14, paddingBottom: 22, overflow: 'hidden' },
  wide: { flexDirection: 'row', maxWidth: 920, width: '100%', alignSelf: 'center', paddingBottom: 10, gap: 12 },
  hero: { justifyContent: 'center', alignItems: 'center', gap: 8 },
  title: { marginTop: -18, transform: [{ rotate: '-4deg' }] },
  meta: { marginTop: 4, paddingHorizontal: 14, paddingVertical: 5, backgroundColor: '#221349df', borderRadius: 16, color: 'white', fontWeight: '800', fontSize: 15, textAlign: 'center' },
  actions: { width: '100%', maxWidth: 320, alignItems: 'center', gap: 13 },
  smallGap: { gap: 8 },
  button: { width: '82%', minHeight: 60, paddingVertical: 5 },
  play: { width: '97%', minHeight: 76 },
  short: { minHeight: 50, paddingVertical: 4 },
  mode: { minHeight: 54 },
  smallArt: { width: 64, height: 64 },
  rules: { gap: 8 },
});
