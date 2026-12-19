import { useFocusEffect, useRouter } from 'expo-router';
import { characterKey, readLook, type Look } from '@/src/character/catalog';
import { Portrait } from '@/src/character/Stage';
import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { randomUUID } from 'expo-crypto';
import { setStringAsync } from 'expo-clipboard';
import { useAccount, useSaveStore } from '@/src/account/AccountProvider';
import { Button, ui } from '@/src/account/Controls';
import { Friends } from '@/src/account/Friends';
import { SignIn } from '@/src/account/SignIn';
import { profileKey, totals, type Profile } from '@/src/account/model';
import { useProgress } from '@/src/arcade/ProgressProvider';
import { useWallet } from '@/src/arcade/WalletProvider';
import { skins } from '@/src/arcade/shop';
import { icons } from '@/src/arcade/shopArt';
import { avatars, useAvatars } from '@/src/components/AvatarProfile';
import { games } from '@/src/data/games';

function Overview() {
  const { data } = useProgress();
  const { wallet } = useWallet();
  const { played, wins, rate, favorite } = totals(data);
  const badges = [
    ['First game', played >= 1],
    ['Solo winner', wins >= 1],
    ['Played 5 games', played >= 5],
    ['10 solo wins', wins >= 10],
  ] as const;
  return (
    <>
      <View style={ui.card}>
        <Text style={ui.title}>My record</Text>
        <View style={ui.row}>
          {[
            [played, 'Played'],
            [wins, 'Solo wins'],
            [rate + '%', 'Solo win rate'],
          ].map(([value, label]) => (
            <View key={label} style={styles.stat}>
              <Text style={[ui.title, styles.yellow]}>{value}</Text>
              <Text style={ui.text}>{label}</Text>
            </View>
          ))}
        </View>
        <Text style={ui.text}>
          Most played · {games.find((g) => g.slug === favorite)?.name ?? 'No games yet'}
        </Text>
        <Text style={ui.text}>Earn 10 XP per local game and 15 more for a solo win.</Text>
      </View>
      <View style={ui.card}>
        <Text style={ui.title}>Achievements</Text>
        <View style={ui.row}>
          {badges.map(([label, earned]) => (
            <View key={label} style={styles.stat}>
              <Text style={earned ? ui.note : ui.text}>{earned ? '★ Earned' : '☆ Locked'}</Text>
              <Text style={ui.bold}>{label}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={ui.card}>
        <Text style={ui.title}>My collection</Text>
        <View style={ui.row}>
          {(['coins', 'cash'] as const).map((key) => (
            <View key={key} style={ui.row}>
              <Image source={icons[key]} style={{ width: 32, height: 32 }} />
              <Text style={ui.bold}>
                {wallet[key].toLocaleString()} {key}
              </Text>
            </View>
          ))}
        </View>
        <Text style={ui.text}>{wallet.owned.map((id) => skins[id].name).join('  ·  ')}</Text>
      </View>
    </>
  );
}

export default function PlayerProfile() {
  const store = useSaveStore();
  const router = useRouter();
  const { session, status } = useAccount();
  const { avatarForSeat, equip, ready } = useAvatars();
  const { xp, level } = totals(useProgress().data);
  const [character, setCharacter] = useState<Look>();
  useFocusEffect(
    useCallback(() => {
      let active = true;
      store
        .getItem(characterKey)
        .then((raw) => {
          if (active && raw) setCharacter(readLook(raw));
        })
        .catch(() => {});
      return () => {
        active = false;
        setCharacter(undefined);
      };
    }, [store]),
  );
  const [profile, setProfile] = useState<Profile>();
  const [draft, setDraft] = useState<Profile>();
  const [tab, setTab] = useState('Overview');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let live = true;
    async function read() {
      const value = await store.getItem(profileKey);
      if (!live) return;
      const player: Profile = value
        ? JSON.parse(value)
        : {
            name: 'Player',
            country: '',
            guestId: 'G-' + randomUUID().slice(0, 13).toUpperCase(),
          };
      if (!value) await store.setItem(profileKey, JSON.stringify(player));
      if (live) setProfile(player);
    }
    read().catch(() => setNotice('Could not load this profile.'));
    return () => {
      live = false;
    };
  }, [store]);
  const id = session?.id ?? profile?.guestId;
  const avatar = avatarForSeat(0);
  async function update(player: Profile) {
    const next = { ...player, name: player.name.trim(), country: player.country.trim() };
    try {
      await store.setItem(profileKey, JSON.stringify(next));
      setProfile(next);
      setDraft(undefined);
      setNotice('');
    } catch {
      setNotice('Could not save your edits. Try again.');
    }
  }
  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1, backgroundColor: '#191439' }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={[ui.card, styles.hero]}>
          <View style={ui.row}>
            {character && !draft ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit 3D character"
                style={[styles.portrait, { overflow: 'hidden', backgroundColor: '#6362c4' }]}
                onPress={() => router.push('/character')}
              >
                <Portrait look={character} />
              </Pressable>
            ) : (
              <Image source={avatar.image} style={styles.portrait} />
            )}
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={ui.note}>
                {session ? 'Test account' : 'Guest · This device only'}
                {session ? ' · ' + status : ''}
              </Text>
              <Text style={[ui.title, { fontSize: 26 }]}>{profile?.name ?? '…'}</Text>
              {!!profile?.country && <Text style={ui.text}>{profile.country}</Text>}
              <Text selectable style={ui.text}>
                ID · {id}
              </Text>
            </View>
          </View>
          <View style={[ui.row, { justifyContent: 'space-between' }]}>
            <Text style={ui.bold}>Level {level}</Text>
            <Text style={ui.note}>{xp % 100} / 100 XP</Text>
          </View>
          <View style={styles.track}>
            <View style={{ height: 10, backgroundColor: '#ffce49', width: `${xp % 100}%` }} />
          </View>
          <View style={ui.row}>
            <Button
              label={draft ? 'Cancel edits' : 'Edit profile'}
              primary
              disabled={!profile}
              onPress={() => setDraft(draft ? undefined : profile)}
            />
            <Button
              label="Copy ID"
              disabled={!id}
              onPress={() =>
                setStringAsync(id!)
                  .then((ok) => setNotice(ok ? 'ID copied' : 'Select the ID to copy it.'))
                  .catch(() => setNotice('Select the ID to copy it.'))
              }
            />
          </View>
          <Button label="3D character studio" onPress={() => router.push('/character')} />
          {!!notice && (
            <Text accessibilityLiveRegion="polite" style={ui.note}>
              {notice}
            </Text>
          )}
          {draft && (
            <>
              <TextInput
                style={ui.input}
                accessibilityLabel="Display name"
                placeholder="Display name"
                maxLength={20}
                value={draft.name}
                onChangeText={(name) => setDraft({ ...draft, name })}
              />
              <TextInput
                style={ui.input}
                accessibilityLabel="Country"
                placeholder="Country (optional)"
                maxLength={40}
                value={draft.country}
                onChangeText={(country) => setDraft({ ...draft, country })}
              />
              <Button
                label="Save profile"
                disabled={!draft.name.trim()}
                primary
                onPress={() => update(draft)}
              />
              <Text style={ui.text}>Tap a comic portrait to equip it in board and card games.</Text>
              <View style={ui.row}>
                {avatars.map((a) => (
                  <Pressable
                    key={a.id}
                    accessibilityRole="button"
                    accessibilityLabel={a.label}
                    disabled={!ready}
                    accessibilityState={{ selected: a.id === avatar.id }}
                    onPress={() => equip(0, a.id)}
                  >
                    <Image
                      source={a.image}
                      style={[
                        styles.portrait,
                        { width: 52, height: 52, borderColor: a.id === avatar.id ? '#ffcf38' : '#241c51' },
                      ]}
                    />
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </View>
        <View style={ui.row}>
          {['Overview', 'Account', ...(session ? ['Friends'] : [])].map((name) => (
            <Button key={name} label={name} primary={tab === name} onPress={() => setTab(name)} />
          ))}
        </View>
        {tab === 'Account' ? <SignIn /> : tab === 'Friends' ? <Friends /> : <Overview />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', alignSelf: 'center', maxWidth: 640, padding: 14, gap: 12, paddingBottom: 36 },
  hero: { backgroundColor: '#493394', borderColor: '#8166de' },
  portrait: { height: 84, width: 84, borderWidth: 3, borderRadius: 44, borderColor: '#ffd551' },
  track: { backgroundColor: '#21184b', borderRadius: 8, overflow: 'hidden' },
  yellow: { color: '#ffe188' },
  stat: {
    flexGrow: 1,
    backgroundColor: '#21194f',
    borderRadius: 12,
    alignItems: 'center',
    padding: 10,
    gap: 4,
  },
});
