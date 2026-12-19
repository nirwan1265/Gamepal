import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import type { Color } from 'chess.js';
import type { ChessMove } from '../games/chess/engine';
import { useAccount } from './AccountProvider';
import { accountApi, friends } from './client';
import type { Match } from './model';

export type OnlineMatch = {
  name: string;
  match: Match;
  side: Color;
  busy: boolean;
  error: string;
  send: (move: ChessMove) => void;
};

export function useFriendMatch(other: string) {
  const { session } = useAccount();
  const [peer, setPeer] = useState<{ name: string; match: Match }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const sequence = useRef(0);
  const sending = useRef(false);

  const refresh = useCallback(async () => {
    if (!session) return;
    const ticket = ++sequence.current;
    try {
      const lobby = await friends(session.user);
      if (ticket !== sequence.current) return;
      const friend = lobby.friends.find((f) => f.id === other);
      if (!friend?.match) {
        setPeer(undefined);
        setError('Match unavailable. Check your friends list.');
        return;
      }
      const { name, match } = friend;
      setPeer((prev) =>
        prev?.match.id === match.id && prev.match.ply === match.ply && prev.name === name
          ? prev
          : { name, match },
      );
      setError('');
    } catch {
      if (ticket === sequence.current) setError('Connection lost. Reconnecting…');
    }
  }, [session, other]);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      let timer: ReturnType<typeof setTimeout>;
      async function poll() {
        if (!sending.current) await refresh();
        if (live) timer = setTimeout(poll, 1500);
      }
      void poll();
      return () => {
        live = false;
        sequence.current++;
        clearTimeout(timer);
      };
    }, [refresh]),
  );

  async function send(move: ChessMove) {
    if (!session || !peer || sending.current) return;
    sequence.current++;
    sending.current = true;
    setBusy(true);
    try {
      await accountApi(session.user, {
        action: 'move',
        other,
        move,
        matchId: peer.match.id,
        ply: peer.match.ply,
      });
      await refresh();
    } catch {
      setError('Move unconfirmed. Checking the board…');
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  const online: OnlineMatch | undefined =
    session && peer
      ? {
          ...peer,
          busy: busy || !!error,
          error,
          send,
          side: peer.match.white === session.id ? 'w' : 'b',
        }
      : undefined;
  return {
    online,
    message: !session ? 'Sign in from your profile to resume Chess.' : error || 'Loading match…',
  };
}
