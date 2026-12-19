import { useWallet } from '@/src/arcade/WalletProvider';
import { finishes } from '@/src/arcade/shop';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { radius, resting, type Disc, type Kind } from '@/src/games/carrom/engine';
import { CarromSimulation, type CarromImpact } from '@/src/games/carrom/physics';
import { drawnBackStriker, DROP_MS, IMPACT_MS, pocketFall, RELEASE_MS } from '@/src/games/carrom/presentation';
import { useGameFeedback } from './GameFeedback';

export type CarromShot = { discs: Disc[]; angle: number; power: number };
type Drop = { disc: Disc; at: number };
type Impact = CarromImpact & { at: number; id: number };
type ShotFrame = { shot: CarromShot; discs: Disc[]; time: number; drops: Drop[]; impacts: Impact[] };

const materials: Record<Kind, { surface: string; rim: string; ring: string }> = {
  white: { surface: '#FFF0CF', rim: '#9A714B', ring: '#D7B786' },
  black: { surface: '#313633', rim: '#131916', ring: '#666A5C' },
  queen: { surface: '#BC3031', rim: '#6C2721', ring: '#E96352' },
  striker: { surface: '#F2CC60', rim: '#886136', ring: '#A66F30' },
};

export function CarromPieces({ discs, striker, angle, power, shot, onSettled, onFailure }: {
  discs: Disc[];
  striker?: { x: number; y: number; blocked: boolean; held: boolean };
  angle: number;
  power: number;
  shot?: CarromShot;
  onSettled: (shot: CarromShot, discs: Disc[]) => void;
  onFailure: (shot: CarromShot, error: unknown) => void;
}) {
  const [frame, setFrame] = useState<ShotFrame>();
  const { cue } = useGameFeedback();
  const latestCue = useRef(cue);
  latestCue.current = cue;

  useEffect(() => {
    if (!shot) return;
    const activeShot = shot;
    let current = activeShot.discs;
    const captured = new Set(current.filter(disc => disc.pocketed).map(disc => disc.id));
    let drops: Drop[] = [];
    let impacts: Impact[] = [];
    let impactId = 0;
    let time = 0;
    let lastFrame: number | undefined;
    let released = false;
    let atRest = false;

    let simulation: CarromSimulation;
    try {
      simulation = new CarromSimulation(current, {
        onImpact: impact => {
          if (impacts.length >= 8 || impacts.some(previous => time - previous.at < 60 &&
            Math.hypot(previous.x - impact.x, previous.y - impact.y) < 35)) return;
          impacts.push({ ...impact, at: time, id: impactId++ });
        },
      });
    } catch (error) {
      onFailure(shot, error);
      return;
    }

    let animation = requestAnimationFrame(animate);
    function animate(timestamp: number) {
      try {
        const previous = time;
        if (lastFrame !== undefined) time += Math.min(100, Math.max(0, timestamp - lastFrame));
        lastFrame = timestamp;
        drops = drops.filter(drop => time - drop.at < DROP_MS);
        impacts = impacts.filter(impact => time - impact.at < IMPACT_MS);
        if (time >= RELEASE_MS && !atRest) {
          if (!released) {
            released = true;
            latestCue.current('piece');
          }
          current = simulation.advance((time - Math.max(previous, RELEASE_MS)) / 1000);
          current.forEach(disc => {
            if (!disc.pocketed || captured.has(disc.id)) return;
            captured.add(disc.id);
            drops.push({ disc, at: time });
          });
          atRest = resting(current);
        }
        if (atRest && drops.length === 0) {
          onSettled(activeShot, current);
          return;
        }
        setFrame({ shot: activeShot, discs: atRest ? current : simulation.visualSnapshot(current), time, drops, impacts });
        animation = requestAnimationFrame(animate);
      } catch (error) {
        onFailure(activeShot, error);
      }
    }
    return () => cancelAnimationFrame(animation);
  }, [onFailure, onSettled, shot]);

  const active = frame?.shot === shot ? frame : undefined;
  const time = active?.time ?? 0;
  const surfaceDiscs = active?.discs ?? shot?.discs ?? discs;
  const strikerOrigin = shot?.discs.find(disc => disc.kind === 'striker');
  const readyStriker = shot ? undefined : striker;
  const readyPosition = readyStriker && drawnBackStriker(readyStriker.x, readyStriker.y, angle, power);
  const releaseAge = time - RELEASE_MS;

  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    {strikerOrigin && releaseAge >= 0 && releaseAge < IMPACT_MS && (
      <View testID="carrom-release-ring" style={[s.pulse, circle(strikerOrigin.x, strikerOrigin.y, 23 + releaseAge / 5),
        { borderColor: '#FFF0B1', opacity: (1 - releaseAge / IMPACT_MS) * 0.76 }]} />
    )}
    {active?.impacts.map(impact => {
      const progress = (time - impact.at) / IMPACT_MS;
      return <View key={impact.id} testID={impact.cushion ? 'carrom-cushion-impact' : 'carrom-piece-impact'}
        style={[s.pulse, circle(impact.x, impact.y, 12 + 24 * progress),
          { borderColor: impact.cushion ? '#FFE098' : '#FFF5D9', opacity: (1 - progress) * Math.min(0.65, 0.4 + impact.strength) }]} />;
    })}
    {time >= RELEASE_MS && surfaceDiscs.map(disc => {
      const speed = Math.hypot(disc.vx, disc.vy);
      if (disc.pocketed || speed < 420) return null;
      const length = Math.min(65, speed / 15);
      const behind = radius(disc) + length * 0.28;
      const x = disc.x - disc.vx / speed * behind;
      const y = disc.y - disc.vy / speed * behind;
      return <View key={disc.id} style={[s.wake, {
        left: `${(x - length / 2) / 10}%`, top: `${y / 10}%`, width: `${length / 10}%`,
        backgroundColor: materials[disc.kind].rim, opacity: Math.min(0.22, speed / 5200),
        transform: [{ rotate: `${Math.atan2(disc.vy, disc.vx)}rad` }],
      }]} />;
    })}
    {surfaceDiscs.filter(disc => !disc.pocketed).map(disc => {
      const releasing = disc.kind === 'striker' && time < RELEASE_MS && shot;
      const position = releasing ? drawnBackStriker(disc.x, disc.y, releasing.angle, releasing.power, time) : disc;
      return <CarromDisc key={disc.id} disc={disc} x={position.x} y={position.y} releasing={!!releasing} />;
    })}
    {readyStriker && readyPosition && <>
      {readyStriker.held && <View testID="carrom-striker-glow" style={[s.heldHalo, circle(readyPosition.x, readyPosition.y, 35)]} />}
      <CarromDisc disc={{ id: 'striker', kind: 'striker', x: readyStriker.x, y: readyStriker.y, vx: 0, vy: 0, pocketed: false }}
        {...readyPosition} blocked={readyStriker.blocked} />
      {readyStriker.held && <StrikerHand {...readyPosition} />}
    </>}
    {active?.drops.map(({ disc, at }) => {
      const drop = pocketFall(disc, time - at);
      return <CarromDisc key={disc.id} disc={disc} {...drop} dropping />;
    })}
  </View>;
}

function StrikerHand({ x, y }: { x: number; y: number }) {
  return <View testID="carrom-striker-hand" style={[s.hand, {
    left: `${x / 10}%`, top: `${y / 10}%`, marginLeft: x > 760 ? -35 : 8, marginTop: y < 240 ? 5 : -23,
  }]}>
    <View style={s.wrist} />
    <View style={s.palm} />
    {[0, 1, 2, 3].map(finger => <View key={finger} style={[s.finger, { left: 4 + finger * 4, top: finger === 3 ? 6 : 3 }]} />)}
    <View style={s.thumb} />
  </View>;
}

function circle(x: number, y: number, r: number): ViewStyle {
  return { left: `${(x - r) / 10}%`, top: `${(y - r) / 10}%`, width: `${r / 5}%`, height: `${r / 5}%` };
}

function CarromDisc({ disc, x, y, scale = 1, opacity = 1, blocked, releasing, dropping }: {
  disc: Disc;
  x: number;
  y: number;
  scale?: number;
  opacity?: number;
  blocked?: boolean;
  releasing?: boolean;
  dropping?: boolean;
}) {
  const theme = materials[disc.kind];
  const finish = finishes.carrom[useWallet().gear.carrom];
  return <View testID={dropping ? `carrom-drop-${disc.id}` : `carrom-disc-${disc.id}`}
    style={[s.disc, circle(x, y, radius(disc)), {
      backgroundColor: blocked ? '#D24343' : disc.kind === 'striker' ? finish : theme.surface, borderColor: theme.rim, opacity,
      transform: [{ scale }], shadowOpacity: dropping ? 0 : 0.34,
    }]}>
    <View testID={releasing ? 'carrom-striker-release' : undefined} style={[s.discRing, { borderColor: theme.ring }]} />
    <View style={s.discGlint} />
  </View>;
}

const s = StyleSheet.create({
  pulse: { position: 'absolute', borderRadius: 999, borderWidth: 1.5 },
  heldHalo: { position: 'absolute', borderRadius: 999, borderWidth: 2, borderColor: '#FFF5BA', backgroundColor: '#FFD65D70',
    shadowColor: '#FFDC65', shadowRadius: 7, shadowOpacity: 1, shadowOffset: { width: 0, height: 0 } },
  hand: { position: 'absolute', width: 29, height: 27, transform: [{ rotate: '-23deg' }] },
  wrist: { position: 'absolute', left: 16, top: 16, width: 11, height: 8, borderRadius: 3, borderWidth: 1, borderColor: '#514139', backgroundColor: '#E5DFD5' },
  palm: { position: 'absolute', left: 7, top: 8, width: 17, height: 14, borderRadius: 6, borderWidth: 1, borderColor: '#514139', backgroundColor: '#FFFCF0' },
  finger: { position: 'absolute', width: 7, height: 11, borderRadius: 4, borderWidth: 1, borderColor: '#514139', backgroundColor: '#FFFCF0' },
  thumb: { position: 'absolute', left: 3, top: 12, width: 13, height: 7, borderRadius: 4, borderWidth: 1, borderColor: '#514139', backgroundColor: '#FFFCF0', transform: [{ rotate: '-18deg' }] },
  wake: { position: 'absolute', height: 3, borderRadius: 3, marginTop: -1.5 },
  disc: { position: 'absolute', borderRadius: 999, borderWidth: 1, justifyContent: 'center', alignItems: 'center',
    shadowColor: '#331B13', shadowRadius: 1.5, shadowOffset: { width: 0, height: 1 } },
  discRing: { width: '62%', height: '62%', borderRadius: 999, borderWidth: 1 },
  discGlint: { position: 'absolute', width: '29%', height: 1, left: '17%', top: '15%', borderRadius: 1,
    transform: [{ rotate: '-35deg' }], backgroundColor: '#FFFFFF35' },
});
