import { SpikeButton } from './SpikeButton';
import { spikeOrder, type Spike } from '../../games/volleyball/spikes';
import { GamePad, type PadProps } from '../sports/GamePad';
import type { Action, Match } from '../../games/volleyball/engine';
import {
  availableSpike,
  court,
  spikeContact,
  contactHeight,
  intercept,
  interceptZ,
  setLanding,
  timeTo,
} from '../../games/volleyball/engine';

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
  if (serving)
    hint = g.options.ghost
      ? 'Ghost serve · Aim and serve'
      : !g.contacts
        ? 'Aim your serve · Hold Spike for powers'
        : 'Aim your serve';
  else if (tossing) {
    hint = g.elapsed < 0.24 ? 'Wait…' : 'Spike now!';
    if (g.elapsed >= 0.24) highlight = 'spike';
  } else if (g.phase === 'serve' || g.phase === 'toss') hint = 'Red serves';
  else if (g.phase === 'live') {
    if (g.aiming) {
      const contact = spikeContact(g);
      const ready = contact !== 'miss' && contact !== 'low';
      hint = ready
        ? 'Release!'
        : contact === 'low' || remaining <= 0
          ? 'Ball low'
          : availableSpike(g) === 'Tornado'
            ? 'Hold · Random target'
            : 'Hold · Aim';
      if (ready) highlight = 'spike';
    } else if (!g.side && p.airborne && g.last !== 0 && g.touches === 2) {
      const contact = spikeContact(g);
      const ready = contact !== 'miss' && contact !== 'low';
      hint = ready ? 'Spike now!' : contact === 'low' ? 'Ball low' : 'Hold to aim';
      if (ready) highlight = 'spike';
    } else if (g.side === 1) {
      if (g.touches === 2) {
        hint = near ? 'Jump to block' : 'Get ready';
        if (near && remaining < 0.36) highlight = 'jump';
      } else hint = p.x < -7 ? 'Move right ›' : g.hit;
    } else if (g.receiver === 0) {
      const mark = g.touches === 2 ? setLanding(g) : null;
      const distance = (mark?.x ?? intercept(g)) - p.x;
      const depth = (mark?.z ?? interceptZ(g)) - p.z;
      if (Math.abs(depth) > Math.max(g.touches === 2 ? 0.46 : 0.83, Math.abs(distance)))
        hint = depth > 0 ? 'Move down ↓' : 'Move up ↑';
      else if (Math.abs(distance) > (g.touches === 2 ? 0.56 : 1.05)) {
        if (remaining < 0.27 && g.touches === 0) {
          hint = 'Dive!';
          highlight = 'dive';
        } else hint = distance > 0 ? 'Move right ›' : '‹ Move left';
      } else if (g.touches === 2) {
        if (remaining > 0.72) hint = 'Get ready to jump';
        else if (remaining > 0.23) {
          hint = 'Jump now!';
          highlight = 'jump';
        } else {
          hint = 'Bump now!';
          highlight = 'pass';
        }
      } else {
        hint = remaining < 0.3 ? pass + ' now!' : 'Ready to ' + pass.toLowerCase();
        if (remaining < 0.3) highlight = 'pass';
      }
    } else hint = g.touches === 1 ? 'Go to the net' : 'Partner’s ball';
  } else if (g.phase === 'point') hint = g.reason;
  if (g.aiming && (g.side || g.last === 0)) hint = 'Release to swing';
  if (g.setCharge?.holding) {
    const percent = Math.floor((20 * g.setCharge.held) / court.fullSetHold) * 5;
    hint = percent === 100 ? 'Full set' : 'Set · ' + percent + '%';
  } else if (g.phase === 'live' && g.feedbackTime && !g.aiming) hint = g.feedback;
  if (g.phase === 'live' && g.shot !== 'Normal' && !g.aiming && !g.feedbackTime) hint = g.shot + ' spike';
  if (g.last === 0 && g.pending?.kind === 'Thunder') {
    const seconds = Math.ceil((g.pending.until - g.flight) * 10) / 10;
    hint = 'Aim Thunder · ' + seconds.toFixed(1) + 's';
  }
  if (
    g.options.format === 'Training' &&
    g.options.drill === 'Block' &&
    g.phase === 'live' &&
    g.side &&
    g.touches === 2
  ) {
    hint = remaining < 0.36 ? 'Jump now!' : 'Watch the hitter';
    if (remaining < 0.36) highlight = 'jump';
  }
  const age = g.netHit ? g.time - g.netHit.time : 1;
  const flex =
    g.netHit && age < 0.55 ? Math.round(g.netHit.direction * 54 * Math.sin(38 * age) * Math.exp(-6 * age)) : 0;
  const call = g.call && g.call.until > g.time ? g.call : null;
  const talker = call ? g.players[call.id] : null;
  return {
    energy: Math.floor(g.energy + 1e-9),
    flex,
    call: talker
      ? { text: call!.message, x: Math.round(talker.x * 8) / 8, z: Math.round(talker.z * 8) / 8 }
      : null,
    seconds: g.options.format === 'Quick Match' && g.options.minutes ? Math.ceil(g.remaining) : null,
    points: g.options.points,
    reps: g.reps,
    success: g.success,
    drill: g.options.format === 'Training' ? g.options.drill : null,
    spike: g.spike,
    pass,
    jump,
    hint,
    highlight,
    canSpike: tossing || g.phase === 'live',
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
  onSetRelease,
  onPreview,
  onChoose,
  ...props
}: PadProps & {
  board: BoardStatus;
  onPreview: (power?: Spike) => void;
  onChoose: (power: Spike) => void;
  onAction: (id: Action) => void;
  onSetRelease: (cancel: boolean) => void;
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
        control:
          id === 'spike'
            ? (size, spacing, pad) => (
                <SpikeButton
                  options={spikeOrder}
                  size={size}
                  spacing={spacing}
                  pad={pad}
                  width={props.w}
                  swapped={props.swapped}
                  disabled={props.paused || board.phase === 'point'}
                  active={board.highlight === 'spike'}
                  tossing={board.tossing}
                  dragOnly={board.phase === 'live'}
                  equipped={board.spike}
                  choose={onChoose}
                  preview={onPreview}
                  press={() => {
                    if (board.canSpike) onAction('spike');
                  }}
                  release={onRelease}
                />
              )
            : undefined,
        highlight: board.highlight === id,
        disabled:
          id === 'spike'
            ? !board.canSpike
            : board.phase !== 'live' && !(board.serving && (id === 'pass' || id === 'jump')),
        press: () => onAction(id),
        release: id === 'spike' ? onRelease : id === 'pass' ? onSetRelease : undefined,
      }))}
    />
  );
}
