// Test only disposable accounts on loopback. No real credentials or Firebase project.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const emulator = 'http://127.0.0.1:9099';
const api = 'http://127.0.0.1:8791/account';
const created = [];
async function post(url, data, token) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: JSON.stringify(data),
  });
  const body = await res.json();
  if (!res.ok) throw Error(body.error?.message ?? body.error);
  return body;
}
const auth = (action, data) =>
  post(emulator + '/identitytoolkit.googleapis.com/v1/accounts:' + action + '?key=demo-key', data);
async function player(name) {
  const email = randomUUID() + '@example.test';
  const login = { email, password: randomUUID(), returnSecureToken: true };
  const { idToken } = await auth('signUp', login);
  const user = { call: (data) => post(api, data, idToken) };
  created.push(user);
  await assert.rejects(user.call({ action: 'open', data: {} }), /Verify/);
  await auth('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken });
  const { oobCodes } = await (await fetch(emulator + '/emulator/v1/projects/demo-gamepal/oobCodes')).json();
  const { oobCode } = oobCodes.find((o) => o.email === email);
  await auth('update', { oobCode });
  const signIn = async () => {
    const { idToken } = await auth('signInWithPassword', login);
    return (data) => post(api, data, idToken);
  };
  user.call = await signIn();
  user.signIn = signIn;
  const data = { 'gamepal.profile.v1': JSON.stringify({ name }) };
  const { id } = await user.call({ action: 'open', data });
  user.id = id;
  assert.match(id, /^[1-9]\d{8}$/);
  return user;
}

try {
  const a = await player('Alice'),
    b = await player('Ben');
  assert.notEqual(a.id, b.id);
  const second = await a.signIn();
  const data = { 'gamepal.profile.v1': JSON.stringify({ name: 'Ali' }), 'gamepal.progress.v1': '{}' };
  const save = { action: 'save', data, revision: 1, id: a.id };
  await a.call(save);
  await assert.rejects(second(save), /conflict/);
  const restored = await second({ action: 'open', data: {} });
  assert.deepEqual(restored.data, data);
  assert.equal(restored.id, a.id);
  const alice = (action, fields) => a.call({ action, other: b.id, ...fields });
  const ben = (action, fields) => b.call({ action, other: a.id, ...fields });
  await assert.rejects(alice('invite'));
  await alice('request');
  await assert.rejects(alice('accept'));
  await ben('accept');
  await alice('invite');
  await assert.rejects(alice('join'));
  await ben('join');
  const peer = async () => (await ben('friends')).friends[0];
  const friend = await peer();
  assert.equal(friend.name, 'Ali');
  assert.equal(friend.data, undefined);
  const matchId = friend.match.id;
  const move = (fn, ply, from, to) => fn('move', { matchId, ply, move: { from, to } });
  await assert.rejects(move(ben, 0, 'e7', 'e5'), /turn/);
  await assert.rejects(move(alice, 0, 'e2', 'e6'), /Illegal/);
  await move(alice, 0, 'f2', 'f3');
  await assert.rejects(move(alice, 0, 'f2', 'f3'));
  await move(ben, 1, 'e7', 'e5');
  await move(alice, 2, 'g2', 'g4');
  await move(ben, 3, 'd8', 'h4');
  await assert.rejects(move(ben, 3, 'd8', 'h4'));
  assert.equal((await peer()).match.game.result.winner, 'b');
  assert.equal((await ben('friends')).wins, 1);
  await ben('invite');
  await alice('decline');
  assert.equal((await peer()).match.id, matchId);
  await alice('delete');
  created.splice(created.indexOf(a), 1);
  assert.deepEqual((await ben('friends')).friends, []);
  await assert.rejects(a.signIn());
  await assert.rejects(ben('request'), /not found/);
  console.log(
    'Passed email verification, account restore, save conflict, friends, invites, move validation, mate, leaderboard and deletion.',
  );
} finally {
  await Promise.all(created.map((p) => p.call({ action: 'delete' })));
}
