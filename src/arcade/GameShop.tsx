import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { games, type Game } from '../data/games';
import { bibs, kits, shots, shotOrder } from '../games/football/shots';
import Svg, { Path } from 'react-native-svg';
import { spikeOrder, spikes } from '../games/volleyball/spikes';
import { SpikeIcon } from '../components/volleyball/SpikeIcon';
import { LudoStyles, useLudoLook } from '../components/ludo/LudoStyles';
import { themes, type Theme } from '../components/snakes/BoardArt';
import { TableDesignPicker } from '../components/TableDesignPicker';
import { art } from './art';
import { s } from './Arcade';
import { finishes, type SkinId, type Gear, boards, backs } from './shop';
import { useWallet } from './WalletProvider';
import type { ReactNode } from 'react';

function LudoShop() {
  const look = useLudoLook();
  return <LudoStyles {...look} />;
}

function Options({
  title,
  items,
}: {
  title: string;
  items: { label: string; active: boolean; preview: ReactNode; select: () => void; description?: string }[];
}) {
  const { ready, busy } = useWallet();
  const { width, fontScale } = useWindowDimensions();
  return (
    <>
      <Text style={s.label}>{title}</Text>
      <View style={styles.grid}>
        {items.map(({ label, active, preview, description, select }) => (
          <Pressable
            key={label}
            accessibilityLabel={label}
            accessibilityHint={description}
            accessibilityRole="radio"
            aria-checked={active}
            onPress={select}
            disabled={!ready || busy || active}
            style={({ pressed }) => [
              styles.tile,
              { width: width >= 598 * fontScale ? '32%' : width >= 340 * fontScale ? '48%' : '100%' },
              active && styles.active,
              pressed && s.pressed,
            ]}
          >
            {preview}
            <Text style={[s.type, { fontSize: 19 }]}>{label}</Text>
            {description && <Text style={styles.description}>{description}</Text>}
            <View style={[styles.badge, active && styles.equipped]}>
              <Text style={[s.type, { fontSize: 15, color: active ? '#291559' : 'white' }]}>
                {active ? '✓ Equipped' : 'Equip'}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </>
  );
}

function Equipment({ game, item }: { game: Game; item: (id: SkinId) => ReactNode }) {
  const { gear, wear } = useWallet();
  if (game.slug === 'football')
    return (
      <>
        <Options
          title="Team kit"
          items={(Object.keys(kits) as (keyof typeof kits)[]).map((kit) => ({
            label: kit,
            active: gear.kit === kit,
            select: () => wear({ kit }),
            preview: (
              <Svg width={66} height={62} viewBox="0 0 64 64">
                <Path
                  d="M21 5L8 11 1 26 13 32 17 25V58H47V25L51 32 63 26 56 11 43 5Q32 16 21 5Z"
                  fill={kits[kit].shirt}
                  stroke="#ffffff"
                  strokeWidth={2}
                />
                <Path
                  d="M21 5L16 8Q22 19 16 28V53H48V28Q42 19 48 8L43 5Q32 21 21 5Z"
                  fill={bibs.home.color}
                />
                <Path
                  d="M21 5Q32 20 43 5M3 23L14 29M50 29L61 23"
                  fill="none"
                  stroke={kits[kit].trim}
                  strokeWidth={4}
                />
              </Svg>
            ),
          }))}
        />
        <Text style={s.copy}>
          Your team wears yellow bibs over this kit. Drag from Shoot or press 1–8 to switch shots. Special shots share a 30-second timer.
        </Text>
        <Options
          title="Shot powers"
          items={shotOrder.map((shot) => ({
            label: shot,
            active: gear.shot === shot,
            select: () => wear({ shot }),
            description: shots[shot],
            preview: <SpikeIcon football power={shot} size={62} />,
          }))}
        />
      </>
    );
  if (game.slug === 'volleyball')
    return (
      <>
        <Text style={s.copy}>
          All spikes are unlocked. Hold Spike and drag to switch in a match, or press 1–9 or 0.
        </Text>
        <Options
          title="Spike powers"
          items={spikeOrder.map((spike) => ({
            label: spike,
            preview: <SpikeIcon power={spike} size={62} />,
            active: gear.spike === spike,
            select: () => wear({ spike }),
            description: spikes[spike].description,
          }))}
        />
      </>
    );
  if (game.kind === 'Card' || game.slug === 'chess')
    return (
      <>
        <Text style={s.label}>
          {game.kind === 'Card' ? 'Card backs · shared across card games' : 'Chessboards'}
        </Text>
        <View style={styles.grid}>
          {(Object.keys(game.kind === 'Card' ? backs : boards) as SkinId[]).map(item)}
        </View>
        {game.kind === 'Card' && <TableDesignPicker shop />}
      </>
    );
  if (game.slug === 'ludo') return <LudoShop />;
  if (game.slug === 'snakes-and-ladders')
    return (
      <Options
        title="Default board"
        items={(Object.keys(themes) as Theme[]).map((name) => ({
          label: name,
          active: gear.snakes === name,
          select: () => wear({ snakes: name }),
          preview: (
            <View style={styles.palette}>
              {themes[name].tiles.map((c) => (
                <View key={c} style={{ flex: 1, backgroundColor: c }} />
              ))}
            </View>
          ),
        }))}
      />
    );
  const slug = game.slug;
  if (slug === 'baghchal' || slug === 'carrom' || slug === 'table-tennis')
    return (
      <Options
        title={slug === 'baghchal' ? 'Board finish' : slug === 'carrom' ? 'Striker' : 'Ball color'}
        items={Object.entries(finishes[slug]).map(([label, color]) => ({
          label,
          active: gear[slug] === label,
          select: () => wear({ [slug]: label } as Partial<Gear>),
          preview: (
            <View
              style={[styles.sample, { backgroundColor: color, borderRadius: slug === 'baghchal' ? 6 : 30 }]}
            />
          ),
        }))}
      />
    );
  return null;
}

export function GameShop({
  game,
  choose,
  item,
}: {
  game?: Game;
  choose: (game?: Game) => void;
  item: (id: SkinId) => ReactNode;
}) {
  if (!game)
    return (
      <View style={styles.grid}>
        {games.map((g) => (
          <Pressable
            key={g.slug}
            accessibilityLabel={g.name + ' shop'}
            accessibilityRole="button"
            onPress={() => choose(g)}
            style={({ pressed }) => [styles.game, { borderColor: art[g.slug].color }, pressed && s.pressed]}
          >
            <Image source={art[g.slug].image} style={{ width: 68, height: 68 }} resizeMode="contain" />
            <Text style={[s.type, { fontSize: 16 }]}>{g.name.split(' / ')[0]}</Text>
          </Pressable>
        ))}
      </View>
    );
  return (
    <>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={() => choose()} style={styles.back}>
          <Text style={[s.type, { fontSize: 16 }]}>‹ All games</Text>
        </Pressable>
        <Image source={art[game.slug].image} style={{ width: 45, height: 45 }} resizeMode="contain" />
        <Text style={[s.label, { flexShrink: 1 }]}>{game.name.split(' / ')[0]}</Text>
      </View>
      <Equipment game={game} item={item} />
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  back: {
    backgroundColor: '#4c348b',
    borderRadius: 14,
    minHeight: 44,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  game: {
    width: '22%',
    minWidth: 116,
    flexGrow: 1,
    backgroundColor: '#362674',
    borderRadius: 16,
    borderWidth: 2,
    padding: 6,
    alignItems: 'center',
  },
  tile: {
    padding: 9,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#614aa5',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#352471',
  },
  active: { backgroundColor: '#4a3180', borderColor: '#ffda49' },
  description: { fontSize: 14, color: '#ece7ff', textAlign: 'center', flexGrow: 1, lineHeight: 18 },
  badge: { marginTop: 4, paddingVertical: 6, minWidth: 104, borderRadius: 12, backgroundColor: '#305cc4' },
  equipped: { backgroundColor: '#ffda49' },
  palette: { height: 34, width: '90%', borderRadius: 7, overflow: 'hidden', flexDirection: 'row' },
  sample: { width: 52, height: 52, borderWidth: 3, borderColor: '#e9d5ff' },
});
