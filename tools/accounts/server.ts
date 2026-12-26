// Loopback-only emulator referee. Never accept unsigned emulator tokens on a public host.
import { newFarm,validFarm } from '../../src/nepville/farm';
import { createServer } from 'node:http';
import { randomInt, randomUUID } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { chessView, createChessGame, playChess } from '../../src/games/chess/engine';
import {
  profileName,
  saveKeys,
  type AccountRequest,
  type Match,
  type Save,
  type Snapshot,
} from '../../src/account/model';

process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8085';
const app = initializeApp({ projectId: 'demo-gamepal' });
const auth = getAuth(app);
const db = getFirestore(app);
db.settings({ ignoreUndefinedProperties: true });
const users = db.collection('players'),
  ids = db.collection('ids'),
  edges = db.collection('friends');
type Player = Save & { wins: number };
type Edge = { members: string[]; request?: string; invite?: string; match?: Match };
class Invalid extends Error {}
function check(ok: unknown, message = 'Action unavailable. Refresh and try again.'): asserts ok {
  if (!ok) throw new Invalid(message);
}
function snapshot(data: Snapshot) {
  check(data && typeof data === 'object' && !Array.isArray(data));
  for (const [key, value] of Object.entries(data)) check(saveKeys.includes(key) && typeof value === 'string');
  return data;
}
async function account(uid: string, body: AccountRequest) {
  const ref = users.doc(uid);
  return db.runTransaction(async (tx) => {
    const me = (await tx.get(ref)).data() as Player | undefined;
    const { action } = body;
    if (action === 'open') {
      if (me) return me;
      let id: string;
      do {
        id = String(randomInt(100000000, 1000000000));
      } while ((await tx.get(ids.doc(id))).exists);
      const player = { id, data: snapshot(body.data), revision: 1, wins: 0 };
      tx.create(ids.doc(id), { uid });
      tx.create(ref, player);
      return player;
    }
    if (action === 'delete') {
      if (me) {
        const links = await tx.get(edges.where('members', 'array-contains', me.id));
        links.docs.forEach((link) => tx.delete(link.ref));
        tx.delete(ids.doc(me.id));
        tx.delete(ref);
      }
      return {};
    }
    check(me, 'Sign in again.');
    if (action === 'save') {
      check(body.revision === me.revision && body.id === me.id, 'conflict');
      const revision = me.revision + 1;
      tx.update(ref, { revision, data: snapshot(body.data) });
      return { revision };
    }
    if (action === 'load') return me;
    if (action === 'friends') {
      const links = await tx.get(edges.where('members', 'array-contains', me.id));
      const friends = await Promise.all(
        links.docs.map(async (d) => {
          const { members, request, invite, match } = d.data() as Edge;
          const id = members.find((n) => n !== me.id)!;
          const peer = (await tx.get(ids.doc(id))).get('uid');
          const player = (await tx.get(users.doc(peer))).data() as Player;
          return { id, name: profileName(player.data), request, invite, match, wins: player.wins };
        }),
      );
      return { friends, wins: me.wins };
    }
    const other = body.other;
    check(
      typeof other === 'string' && /^[1-9][0-9]{8}$/.test(other) && other !== me.id,
      'Enter another player’s nine-digit ID.',
    );
    const members = [me.id, other].sort();
    const link = edges.doc(members.join('-'));
    const edge = (await tx.get(link)).data() as Edge | undefined;
    if (action === 'request') {
      check(!edge, 'Already connected or pending.');
      check((await tx.get(ids.doc(other))).exists, 'Player not found.');
      tx.create(link, { members, request: me.id });
      return {};
    }
    check(edge);
    if (action === 'remove') {
      tx.delete(link);
      return {};
    }
    if (action === 'accept') {
      check(edge.request === other);
      tx.set(link, { members });
      return {};
    }
    check(!edge.request);
    if(action==='visitFarm'){
      const peer=(await tx.get(ids.doc(other))).get('uid');
      const player=(await tx.get(users.doc(peer))).data() as Player;
      const saved=JSON.parse(player.data['gamepal.wallet.v1']??'{}').farm??newFarm();
      check(validFarm(saved),'Farm unavailable.');
      const {beds,yard,xp,locations,fence,barnLevel}=saved;
      const plant=(p:{id:number;readyAt:number}|null)=>p&&({id:p.id,readyAt:p.readyAt});
      return {name:profileName(player.data),farm:{...newFarm(),beds:beds.map(plant),yard:yard.map(plant),xp,locations,fence,barnLevel}};
    }
    if (action === 'invite') {
      check(!edge.invite && (!edge.match || edge.match.game.result));
      tx.update(link, { invite: me.id });
    } else if (action === 'decline') {
      check(edge.invite);
      tx.set(link, { members, match: edge.match });
    } else if (action === 'join') {
      check(edge.invite === other);
      tx.set(link, { members, match: { id: randomUUID(), white: other, game: createChessGame(), ply: 0 } });
    } else {
      const match = edge.match;
      check(
        action === 'move' &&
          match &&
          !match.game.result &&
          body.move &&
          body.matchId === match.id &&
          body.ply === match.ply,
      );
      const view = chessView(match.game);
      check((view.turn === 'w') === (match.white === me.id), 'Wait for your turn.');
      const move = view.moves.find(
        (m) => m.from === body.move?.from && m.to === body.move.to && m.promotion === body.move.promotion,
      );
      check(move, 'Illegal move.');
      const game = playChess(match.game, move);
      tx.update(link, { match: { ...match, game, ply: match.ply + 1 } });
      if (game.result?.winner === view.turn) tx.update(ref, { wins: me.wins + 1 });
    }
    return {};
  });
}

createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    res.writeHead(403).end();
    return;
  }
  if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'OPTIONS') {
    res.writeHead(204).end();
    return;
  }
  try {
    check(req.method === 'POST' && req.url === '/account');
    const token = await auth.verifyIdToken((req.headers.authorization ?? '').replace(/^Bearer /, ''), true);
    const user = await auth.getUser(token.uid);
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      check(raw.length < 100000);
    }
    const body = JSON.parse(raw);
    if (body.action === 'delete')
      check(Date.now() / 1000 - token.auth_time < 300, 'Sign out and back in before deleting.');
    else
      check(
        user.emailVerified || user.providerData.some((p) => p.providerId !== 'password'),
        'Verify your test email first.',
      );
    const result = await account(user.uid, body);
    if (body.action === 'delete') await auth.deleteUser(user.uid);
    res.end(JSON.stringify(result));
  } catch (error) {
    const known = error instanceof Invalid;
    if (!known) console.error(error instanceof Error ? error.name : 'Account error');
    res
      .writeHead(known ? 400 : 401)
      .end(JSON.stringify({ error: known ? error.message : 'Account unavailable. Sign in again.' }));
  }
}).listen(8791, '127.0.0.1', () => console.log('Gamepal local referee ready on 127.0.0.1:8791'));
