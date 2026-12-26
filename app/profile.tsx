import {Activity,FishBoard,VillageFriends,villageRecord} from '@/src/account/Activity';
import {tableCast} from '@/src/character/tableCast';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Portrait } from '@/src/character/Stage';
import { useEffect, useState } from 'react';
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


function Overview() {
  const { data } = useProgress();
  const { wallet } = useWallet();
  const { played, wins } = totals(data);
  const badges = [
    ['First game', played >= 1],
    ['Solo winner', wins >= 1],
    ['Played 5 games', played >= 5],
    ['10 solo wins', wins >= 10],
  ] as const;
  return (
    <>
      <Activity data={data} farmXP={wallet.farm?.xp}/>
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
  const {guest}=useLocalSearchParams<{guest?:string}>();
  const person=tableCast.find(p=>p.id===guest);
  const progress=useProgress();
  const {wallet}=useWallet();
  const data=person?villageRecord(tableCast.indexOf(person)):progress.data;
  const { xp, level } = totals(data,person?0:wallet.farm?.xp);
  const added=person&&progress.data.villageFriends?.includes(person.id);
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
        <View style={ui.row}>
          {['Overview', 'Fish', ...(!person?['Friends','Account']:[])].map(name=>
            <Button key={name} label={name} primary={tab===name} onPress={()=>setTab(name)}/>)}
        </View>
        {(tab==='Overview'||tab==='Fish')&&<View style={[ui.card, styles.hero]}>
          <View style={ui.row}>
            {person?<Image source={person.image} style={styles.portrait}/>:<Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit 3D character"
              style={styles.portrait}
              onPress={() => router.push('/character')}
            >
              <Portrait focus="Full" />
            </Pressable>}
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={ui.note}>
                {person?'Simulated villager':session ? 'Test account' : 'Guest · This device only'}
                {session ? ' · ' + status : ''}
              </Text>
              <Text style={[ui.title, { fontSize: 26 }]}>{person?.id??profile?.name ?? '…'}</Text>
              {!person&&!!profile?.country && <Text style={ui.text}>{profile.country}</Text>}
              {person?<Button label={added?'Remove friend':'Add friend'} onPress={()=>progress.friendship(person.id)}/>:<Text selectable style={ui.text}>
                ID · {id}
              </Text>}
            </View>
          </View>
          <View style={[ui.row, { justifyContent: 'space-between' }]}>
            <Text style={ui.bold}>Level {level} · {xp} XP</Text>
            <Text style={ui.note}>{xp % 100} / 100 XP</Text>
          </View>
          <View style={styles.track}>
            <View style={{ height: 10, backgroundColor: '#ffce49', width: `${xp % 100}%` }} />
          </View>
          {tab==='Overview'&&<Button label={person?'Visit '+person.id+'’s farm':'Visit my farm'} onPress={()=>router.push({pathname:'/nepville',params:person?{guest:person.id}:{}})}/>}
          {tab==='Overview'&&<FishBoard data={data} mine={!person} rod={person?{}:wallet.rodBook} preview={()=>setTab('Fish')}/>}
          {!person&&tab==='Overview'&&<>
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
            </>
          )}
          </>}
        </View>}
        {tab==='Fish'?<FishBoard data={data} mine={!person} rod={person?{}:wallet.rodBook}/>:
          tab==='Account'?<SignIn/>:tab==='Friends'?<>{session&&<Friends/>}<VillageFriends/></>:
          person?<Activity data={data}/>:<Overview/>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', alignSelf: 'center', maxWidth: 640, padding: 14, gap: 12, paddingBottom: 36 },
  hero: { backgroundColor: '#493394', borderColor: '#8166de' },
  portrait: { overflow: 'hidden', backgroundColor: '#6362c4', height: 156, width: 126, borderWidth: 2, borderRadius: 24, borderColor: '#ffd551' },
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
