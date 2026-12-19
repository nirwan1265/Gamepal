import { Platform } from 'react-native';
import { getApps, initializeApp } from 'firebase/app';
import {
  browserSessionPersistence,
  browserPopupRedirectResolver,
  connectAuthEmulator,
  getAuth,
  initializeAuth,
  inMemoryPersistence,
  type User,
} from 'firebase/auth';
import type { AccountRequest, Friend, Save } from './model';

// Deliberately no production project, credentials or remote endpoint.
export const pilot = process.env.EXPO_PUBLIC_GAMEPAL_EMULATORS === '1';
const host = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';
function localAuth() {
  const existing = getApps().find((app) => app.name === 'gamepal-demo');
  if (existing) return getAuth(existing);
  const app = initializeApp(
    { projectId: 'demo-gamepal', apiKey: 'demo-key', authDomain: 'demo-gamepal.firebaseapp.com' },
    'gamepal-demo',
  );
  const auth = initializeAuth(
    app,
    Platform.OS === 'web'
      ? { persistence: browserSessionPersistence, popupRedirectResolver: browserPopupRedirectResolver }
      : { persistence: inMemoryPersistence },
  );
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  return auth;
}
export const auth = pilot ? localAuth() : undefined;
export async function accountApi<T>(user: User, body: AccountRequest): Promise<T> {
  if (!auth || auth.currentUser?.uid !== user.uid) throw Error('Sign in again.');
  const token = await user.getIdToken();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`http://${host}:8791/account`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw Error(data.error);
    return data as T;
  } finally {
    clearTimeout(timeout);
  }
}
export type Lobby = { friends: Friend[]; wins: number };
export const friends = (user: User) => accountApi<Lobby>(user, { action: 'friends' });
export const loadSave = (user: User) => accountApi<Save>(user, { action: 'load' });
