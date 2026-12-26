import { useCallback, useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAccount } from './AccountProvider';
import { accountApi, friends, type Lobby } from './client';
import { Button, ui } from './Controls';
import type { SocialAction } from './model';

export function Friends() {
  const { session } = useAccount();
  const router = useRouter();
  const [id, setId] = useState('');
  const [lobby, setLobby] = useState<Lobby>();
  const [error, setError] = useState('');
  const sequence = useRef(0);
  const [busy, setBusy] = useState(false);
  const [remove, setRemove] = useState('');
  useFocusEffect(
    useCallback(() => {
      if (!session) return;
      if (busy) return;
      let live = true;
      async function refresh() {
        try {
          const ticket = ++sequence.current;
          const result = await friends(session!.user);
          if (live && ticket === sequence.current) {
            setLobby(result);
            setError((prev) => (prev.startsWith('Friends unavailable') ? '' : prev));
          }
        } catch {
          if (live) setError('Friends unavailable. Check the local server.');
        }
      }
      void refresh();
      const timer = setInterval(refresh, 3500);
      return () => {
        live = false;
        clearInterval(timer);
      };
    }, [session, busy]),
  );
  if (!session) return null;
  const { user } = session;
  async function act(action: SocialAction, other: string) {
    setBusy(true);
    setError('');
    try {
      await accountApi(user, { action, other });
      setLobby(await friends(user));
      setId('');
      setRemove('');
      if (action === 'join') router.push({ pathname: '/play/chess', params: { friend: other } });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const ranking = [
    { id: session.id, name: 'You', wins: lobby?.wins ?? 0 },
    ...(lobby?.friends ?? []).filter((f) => !f.request),
  ].sort((a, b) => b.wins - a.wins);
  return (
    <View style={ui.card}>
      <Text style={ui.title}>Friends & Chess</Text>
      <Text style={ui.text}>
        Share your ID with another test player. Friends see your name, ID and Chess wins. The inviter plays
        White.
      </Text>
      <View style={ui.row}>
        <TextInput
          style={[ui.input, { flex: 1 }]}
          placeholder="9-digit player ID"
          accessibilityLabel="Friend ID"
          keyboardType="number-pad"
          maxLength={9}
          value={id}
          onChangeText={setId}
        />
        <Button
          primary
          label="Add friend"
          disabled={busy || !/^\d{9}$/.test(id)}
          onPress={() => act('request', id)}
        />
      </View>
      {!!error && <Text style={ui.note}>{error}</Text>}
      {lobby?.friends.map((f) => {
        const button = (action: SocialAction, label: string) => (
          <Button label={label} disabled={busy} onPress={() => act(action, f.id)} />
        );
        const open = () => router.push({ pathname: '/play/chess', params: { friend: f.id } });
        return (
          <View key={f.id} style={ui.column}>
            <Text style={ui.note}>
              {f.name} · #{f.id}
            </Text>
            <View style={ui.row}>
              {f.request ? (
                <>
                  {f.request === session.id ? (
                    <Text style={ui.text}>Request sent</Text>
                  ) : (
                    button('accept', 'Accept friend')
                  )}
                  {button('remove', f.request === session.id ? 'Cancel request' : 'Decline')}
                </>
              ) : (
                <>
                  {f.invite ? (
                    <>
                      {f.invite === session.id ? (
                        <Text style={ui.text}>Invitation sent</Text>
                      ) : (
                        button('join', 'Play Chess')
                      )}
                      {button('decline', f.invite === session.id ? 'Cancel invitation' : 'Decline')}
                    </>
                  ) : (
                    <>
                      {f.match && (
                        <Button
                          primary
                          label={f.match.game.result ? 'View result' : 'Resume Chess'}
                          onPress={open}
                        />
                      )}
                      {(!f.match || f.match.game.result) && button('invite', 'Invite to Chess')}
                    </>
                  )}
                  <Button label="Visit farm" onPress={()=>router.push({pathname:'/nepville',params:{friend:f.id}})}/>
                  <Button label="Remove" onPress={() => setRemove(f.id)} />
                </>
              )}
            </View>
            {remove === f.id && (
              <>
                <Text style={ui.note}>Remove this friend and the shared match?</Text>
                <View style={ui.row}>
                  {button('remove', 'Remove friend')}
                  <Button label="Cancel" onPress={() => setRemove('')} />
                </View>
              </>
            )}
          </View>
        );
      })}
      {ranking.length > 1 && (
        <>
          <Text style={ui.title}>Chess wins</Text>
          {ranking.map((r, i) => (
            <Text key={r.id} style={ui.text}>
              {i + 1}. {r.name} · {r.wins}
            </Text>
          ))}
        </>
      )}
    </View>
  );
}
