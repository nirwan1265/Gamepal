import { GamePad, type PadProps } from '../sports/GamePad';
import type { Action, Match } from '../../games/volleyball/engine';
import { contactHeight, intercept, interceptZ, timeTo } from '../../games/volleyball/engine';

export function status(g: Match) {
  const p = g.players[0];
  const serving = g.phase === 'serve' && !g.server;
  const tossing = g.phase === 'toss' && !g.server;
  const near = p.x > -1.38;
  const pass = serving ? 'Float' : g.touches === 1 && !g.side ? 'Set' : 'Bump';
  const jump = serving ? 'Jump serve' : near && g.side === 1 ? 'Block' : 'Jump';
  const remaining = timeTo(g, contactHeight(g));
  let hint = '',
    highlight: Action | undefined;
  if (serving) hint = 'Aim your serve';
  else if (tossing) {
    hint = g.elapsed < 0.24 ? 'Wait…' : 'Spike now!';
    if (g.elapsed >= 0.24) highlight = 'spike';
  } else if (g.phase === 'serve' || g.phase === 'toss') hint = 'Red serves';
  else if (g.phase === 'live') {
    if (g.aiming && !g.aiming.released && g.aiming.held >= 0.12) {
      hint = 'Release to spike!';
      highlight = 'spike';
    } else if (g.side === 1) {
      if (g.touches === 2) {
        hint = near ? 'Jump to block' : 'Get ready';
        if (near && remaining < 0.36) highlight = 'jump';
      } else hint = p.x < -7 ? 'Move right ›' : g.hit;
    } else if (g.receiver === 0) {
      const distance = intercept(g) - p.x;
      const depth = interceptZ(g) - p.z;
      if (Math.abs(depth) > Math.max(0.94, Math.abs(distance))) hint = depth > 0 ? 'Move down ↓' : 'Move up ↑';
      else if (Math.abs(distance) > 1.14) {
        if (remaining < 0.27 && g.touches === 0) {
          hint = 'Dive!';
          highlight = 'dive';
        } else hint = distance > 0 ? 'Move right ›' : '‹ Move left';
      } else if (g.touches === 2) {
        hint = remaining < 0.65 ? 'Spike now!' : 'Ready to spike';
        if (remaining < 0.65) highlight = 'spike';
      } else {
        hint = remaining < 0.43 ? pass + ' now!' : 'Ready to ' + pass.toLowerCase();
        if (remaining < 0.43) highlight = 'pass';
      }
    } else hint = g.touches === 1 ? 'Go to the net' : 'Partner’s ball';
  } else if (g.phase === 'point') hint = g.reason;
  return {
    pass,
    jump,
    hint,
    highlight,
    canSpike: tossing || (g.phase === 'live' && g.side === 0 && g.last !== 0),
    obscure: g.phase === 'live' && p.z > 0.5 && p.x < -5.9,
    serving,
    tossing,
    phase: g.phase,
    server: g.server,
    blue: g.score[0],
    red: g.score[1],
    point: g.point,
    reason: g.reason,
  };
}
export type BoardStatus = ReturnType<typeof status>;

export function Controls({
  board,
  onAction,
  onRelease,
  ...props
}: PadProps & {
  board: BoardStatus;
  onAction: (id: Action) => void;
  onRelease: (cancel: boolean) => void;
}) {
  const labels = { jump: board.jump, dive: 'Dive', spike: 'Spike', pass: board.pass };
  return (
    <GamePad
      {...props}
      hint={board.hint}
      fadeLeft={board.obscure}
      frozen={board.phase === 'point'}
      actions={(['jump', 'dive', 'spike', 'pass'] as const).map((id) => ({
        label: labels[id],
        highlight: board.highlight === id,
        disabled:
          id === 'spike'
            ? !board.canSpike
            : board.phase !== 'live' && !(board.serving && (id === 'pass' || id === 'jump')),
        press: () => onAction(id),
        release: id === 'spike' ? onRelease : undefined,
      }))}
    />
  );
}
