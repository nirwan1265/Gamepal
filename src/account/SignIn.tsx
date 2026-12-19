import { useState } from 'react';
import { Linking, Platform, Text, TextInput, View } from 'react-native';
import {
  createUserWithEmailAndPassword,
  FacebookAuthProvider,
  GoogleAuthProvider,
  linkWithPopup,
  OAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import { auth } from './client';
import { Button, ui } from './Controls';
import { useAccount } from './AccountProvider';

const providers = [
  { name: 'Apple', build: () => new OAuthProvider('apple.com') },
  { name: 'Google', build: () => new GoogleAuthProvider() },
  { name: 'Facebook', build: () => new FacebookAuthProvider() },
];

export function SignIn({ deleting = false }: { deleting?: boolean }) {
  const { session, status, attach, remove, logout, restore, problem } = useAccount();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [confirm, setConfirm] = useState<'delete' | 'restore' | 'force'>();
  const [busy, setBusy] = useState(false);
  const [letter, setLetter] = useState<string>();
  const [register, setRegister] = useState(false);
  const user = auth?.currentUser;
  const [waiting, setWaiting] = useState(!!user && !session);
  if (!auth)
    return (
      <View style={ui.card}>
        <Text style={ui.title}>Guest profile</Text>
        <Text style={ui.text}>
          Saved on this device only. Deleting the app or losing this device can erase your progress. A guest
          ID cannot recover it.
        </Text>
      </View>
    );
  const local = auth;
  const run = async (task: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setNotice('');
    try {
      await task();
    } catch (e) {
      const code = (e as { code?: string }).code;
      setNotice(
        code === 'auth/invalid-credential'
          ? 'Check your email and password.'
          : code === 'auth/weak-password'
            ? 'Choose a longer password.'
            : code === 'auth/email-already-in-use'
              ? 'This email already has an account. Try signing in.'
              : code
                ? code.replace('auth/', '').replaceAll('-', ' ')
                : e instanceof Error
                  ? e.message
                  : 'Please try again.',
      );
      setWaiting(!!local.currentUser && !session);
    } finally {
      setBusy(false);
    }
  };
  // Only the explicitly enabled web emulator has a simulated inbox.
  async function inbox(address: string, kind: 'VERIFY_EMAIL' | 'PASSWORD_RESET') {
    setLetter(undefined);
    setNotice('Check the emulator terminal for a link.');
    if (Platform.OS !== 'web') return;
    const origin = 'http://127.0.0.1:9099';
    try {
      const res = await fetch(origin + '/emulator/v1/projects/demo-gamepal/oobCodes');
      const { oobCodes } = await res.json();
      const item = oobCodes
        .reverse()
        .find(
          (v: { email: string; requestType: string }) =>
            v.requestType === kind && v.email.toLowerCase() === address.toLowerCase(),
        );
      if (item?.oobLink.startsWith(origin + '/emulator/action?')) {
        setLetter(item.oobLink);
        setNotice(
          kind === 'VERIFY_EMAIL'
            ? 'Open the simulated email, verify and return here.'
            : 'Open the simulated email to reset your password.',
        );
      }
    } catch {
      /* The CLI still prints a local link. */
    }
  }
  const enter = async (u: User) => {
    setPassword('');
    if (!u.emailVerified && !u.providerData.some((p) => p.providerId !== 'password')) {
      setWaiting(true);
      await sendEmailVerification(u);
      await inbox(u.email!, 'VERIFY_EMAIL');
    } else await attach(u);
  };
  return (
    <View style={ui.card}>
      <Text style={ui.title}>
        {session ? 'Account settings' : waiting ? 'Finish sign-in' : register ? 'Create account' : 'Sign in'}
      </Text>
      <Text style={ui.note}>
        Local test only · Use fictional details and a throwaway password. No real email is sent.
      </Text>
      {session && user ? (
        <>
          <Text style={ui.text}>
            {user.email} · {status}
          </Text>
          <Text style={ui.text}>
            Linked ·{' '}
            {user.providerData
              .map((p) => (p.providerId === 'password' ? 'Email' : p.providerId.split('.')[0]))
              .join(', ')}
          </Text>
          {status === 'Conflict' && (
            <Text style={ui.note}>Another device saved changes. Choose which copy to keep.</Text>
          )}
          {status === 'Offline' && (
            <Button label="Retry sync" disabled={busy} onPress={() => run(() => attach(session.user))} />
          )}
          <Button
            label="Restore server save"
            disabled={busy || status === 'Saving'}
            onPress={() => setConfirm('restore')}
          />
          {status === 'Conflict' && (
            <Button label="Keep this device’s save" disabled={busy} onPress={() => setConfirm('force')} />
          )}
        </>
      ) : waiting && user ? (
        <>
          <Text style={ui.text}>{user.email}</Text>
          <Button
            primary
            label="Continue after verification"
            disabled={busy}
            onPress={() =>
              run(async () => {
                await user.reload();
                await user.getIdToken(true);
                await enter(user);
              })
            }
          />
          <Button
            label="Resend verification"
            disabled={busy}
            onPress={() =>
              run(async () => {
                await sendEmailVerification(user);
                await inbox(user.email!, 'VERIFY_EMAIL');
              })
            }
          />
        </>
      ) : (
        <>
          <Text style={ui.text}>
            {deleting
              ? 'Sign in to manage or delete your test account.'
              : 'A new account copies this guest’s progress. Existing accounts open their own save. Your guest stays on this device.'}
          </Text>
          <TextInput
            accessibilityLabel="Email"
            placeholder="Email"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            style={ui.input}
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setLetter(undefined);
            }}
          />
          <TextInput
            accessibilityLabel="Password"
            placeholder="Password"
            autoCapitalize="none"
            secureTextEntry
            style={ui.input}
            value={password}
            onChangeText={setPassword}
          />
          <Button
            primary
            label={register ? 'Create test account' : 'Sign in with email'}
            disabled={busy || !email.trim() || !password}
            onPress={() =>
              run(async () => {
                const credential = await (
                  register ? createUserWithEmailAndPassword : signInWithEmailAndPassword
                )(local, email.trim(), password);
                await enter(credential.user);
              })
            }
          />
          <View style={ui.row}>
            {!deleting && (
              <Button
                label={register ? 'Back to sign in' : 'Create account'}
                disabled={busy}
                onPress={() => {
                  setRegister(!register);
                  setNotice('');
                }}
              />
            )}
            <Button
              label="Reset password"
              disabled={busy || !email.trim()}
              onPress={() =>
                run(async () => {
                  await sendPasswordResetEmail(local, email.trim());
                  await inbox(email.trim(), 'PASSWORD_RESET');
                })
              }
            />
          </View>
        </>
      )}
      {Platform.OS === 'web' &&
        !waiting &&
        providers.map(({ name, build }) => {
          const provider = build();
          if (session && user?.providerData.some((p) => p.providerId === provider.providerId)) return null;
          return (
            <Button
              key={name}
              label={`${session ? 'Link' : 'Continue with'} ${name} · Test`}
              disabled={busy}
              onPress={() =>
                run(async () => {
                  if (session && user) {
                    await linkWithPopup(user, provider);
                    setNotice(name + ' linked.');
                  } else await enter((await signInWithPopup(local, provider)).user);
                })
              }
            />
          );
        })}
      {user && (
        <>
          <Button label="Sign out" disabled={busy} onPress={() => run(logout)} />
          <Button label="Delete account" disabled={busy} danger onPress={() => setConfirm('delete')} />
        </>
      )}
      {confirm && (
        <>
          <Text style={ui.note}>
            {confirm === 'delete'
              ? 'Permanently delete this account, its saves, ID, friendships and matches? The separate guest profile will remain.'
              : confirm === 'restore'
                ? 'Replace this account’s local progress with the server copy?'
                : 'Replace the server copy with this device’s progress?'}
          </Text>
          <View style={ui.row}>
            <Button label="Cancel" disabled={busy} onPress={() => setConfirm(undefined)} />
            <Button
              danger
              label={confirm === 'delete' ? 'Delete permanently' : 'Replace save'}
              disabled={busy}
              onPress={() =>
                run(async () => {
                  if (confirm === 'delete' && user) await remove(user);
                  else if (confirm === 'restore') await restore();
                  else await session?.force();
                  setConfirm(undefined);
                })
              }
            />
          </View>
        </>
      )}
      {letter && !busy && (
        <Button label="Open simulated email" primary onPress={() => void Linking.openURL(letter)} />
      )}
      {!!(notice || problem || busy) && (
        <Text accessibilityLiveRegion="polite" style={ui.note}>
          {busy ? 'Working…' : notice || problem}
        </Text>
      )}
    </View>
  );
}
