// The top bar every world shows: profile badge on the left; shop, phone, settings and game list on the right.
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { profileKey, totals } from '@/src/account/model';
import { useSaveStore } from '@/src/account/AccountProvider';
import { useWallet } from '@/src/arcade/WalletProvider';
import { useProgress } from '@/src/arcade/ProgressProvider';
import { icons } from '@/src/arcade/shopArt';
import { Portrait } from '@/src/character/Stage';
import { dusk, plate, Shortcut } from '@/src/lounge/Dusk';
import { useFriends } from '@/src/phone/FriendsProvider';

const { plum, gold, paper } = dusk;

export function WorldHeader({
  width,
  openShop,
  openPhone,
  children,
}: {
  width: number;
  openShop: () => void;
  openPhone?: () => void;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const { missed } = useFriends().state;
  return (
    <View
      pointerEvents="box-none"
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}
    >
      <PlayerBadge tiny={width < 425} />
      {children}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: width < 400 ? 4 : 8 }}>
        <Shortcut icon="shop" label="Shop" onPress={openShop} />
        {openPhone && <Shortcut mark="phone" icon="phone" label="Phone" count={missed.length} counting="missed calls" onPress={openPhone} />}
        <Shortcut icon="settings" label="Settings" onPress={() => router.push('/settings')} />
        <Shortcut
          icon="games"
          caption={width > 510 ? 'Game list' : undefined}
          label="Game list"
          onPress={() => router.push('/catalog')}
        />
      </View>
    </View>
  );
}

function PlayerBadge({ tiny }: { tiny: boolean }) {
  const {
    wallet: { coins, cash, farm },
  } = useWallet();
  const store = useSaveStore(),
    router = useRouter(),
    focused = useIsFocused();
  const [name, setName] = useState('Player');
  const { level } = totals(useProgress().data, farm?.xp);
  useEffect(() => {
    if (!focused) return;
    let active = true;
    store
      .getItem(profileKey)
      .then((raw) => {
        const value = raw && JSON.parse(raw)?.name;
        if (active) setName(typeof value === 'string' && value ? value : 'Player');
      })
      .catch(() => {
        if (active) setName('Player');
      });
    return () => {
      active = false;
    };
  }, [store, focused]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={'Profile, ' + name + ', level ' + level + ', ' + coins + ' coins, ' + cash + ' cash'}
      style={({ pressed }) => [s.player, pressed && s.down]}
      onPress={() => router.push('/profile')}
    >
      <View style={s.face}>
        <Portrait still />
      </View>
      <View style={{ flexShrink: 1 }}>
        {!tiny && (
          <Text numberOfLines={1} style={[s.title, { maxWidth: 132 }]}>
            {name} · Lv {level}
          </Text>
        )}
        <View style={{ flexDirection: tiny ? 'column' : 'row', gap: tiny ? 1 : 9 }}>
          {(['coins', 'cash'] as const).map((kind) => (
            <View key={kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <Image source={icons[kind]} style={{ width: 17, height: 17 }} />
              <Text
                numberOfLines={1}
                style={{ fontWeight: '900', color: kind === 'coins' ? gold : '#85f8cf', fontSize: 13 }}
              >
                {(kind === 'coins' ? coins : cash).toLocaleString()}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  player: {
    ...plate,
    borderRadius: 27,
    padding: 3,
    paddingRight: 10,
    gap: 8,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  face: {
    width: 44,
    height: 44,
    backgroundColor: plum,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: gold,
  },
  title: { fontFamily: 'Lilita', color: paper, fontSize: 17 },
  down: { transform: [{ scale: 0.93 }], backgroundColor: plum },
});
