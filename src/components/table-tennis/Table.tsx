import { useWallet } from '@/src/arcade/WalletProvider';
import { finishes } from '@/src/arcade/shop';
import { LiveModel } from '../../character/Stage';
import { tableCast } from '../../character/tableCast';
import { memo, useRef } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop, Rect } from 'react-native-svg';
import { aimDepth, landing, sample, type Match } from '../../games/table-tennis/engine';

export function geometry(w: number, h: number) {
  const width = Math.min(w * 0.277, h * 0.59);
  const scale = (z: number) => 0.69 / (1 - 0.31 * z);
  const x = (a: number, z: number) => w * 0.5 + width * scale(z) * a;
  const y = (z: number, height = 0) => h * (0.309 + (0.26 * (z + 1) - height * 0.53) * scale(z));
  return { w, h, x, y, scale, width };
}
type Layout = ReturnType<typeof geometry>;

export const Table = memo(function Table({ l }: { l: Layout }) {
  const { w, h, x, y, width } = l;
  const back = y(-1),
    front = y(1),
    line = y(0),
    net = y(0, 0.113);
  const edge = x(-1, 1),
    end = x(1, 1);
  const shape = 'M' + x(-1, -1) + ' ' + back + ' H' + x(1, -1) + ' L' + end + ' ' + front + ' H' + edge + ' Z';
  const reach = width * 0.735;
  const left = w / 2 - reach;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image
        source={require('../../../assets/arcade/night-court.jpg')}
        style={{ width: w, height: h }}
        resizeMode="stretch"
      />
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="table" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#48cbe3" />
            <Stop offset=".42" stopColor="#177bcd" />
            <Stop offset="1" stopColor="#164da4" />
          </LinearGradient>
          <LinearGradient id="rim" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#72d4fa" />
            <Stop offset=".25" stopColor="#146bba" />
            <Stop offset="1" stopColor="#101443" />
          </LinearGradient>
        </Defs>
        {[-1, 1].map((d) => (
          <Path
            key={d}
            d={`M${x(d * 0.84, 1)} ${front} l${d * h * 0.04} ${h * 0.18}`}
            stroke="#111339"
            strokeWidth={h * 0.047}
          />
        ))}
        <Rect x={edge} y={front} width={width * 2} height={h * 0.043} fill="url(#rim)" />
        <Path d={shape} fill="url(#table)" stroke="#effeff" strokeWidth={h * 0.009} strokeLinejoin="round" />
        <Path d={`M${w / 2} ${back} V${front}`} stroke="#c3f2ff" strokeWidth={h * 0.004} />
        <Path d={`M${left} ${line} h${reach * 2} l10 12 H${left - 10}Z`} fill="#15144135" />
        <Rect x={left} y={net} width={reach * 2} height={line - net} fill="#14184bc4" />
        <Path
          d={
            Array.from({ length: 55 }, (_, i) => `M${left + (i * reach) / 27} ${line} V${net}`).join('') +
            [1, 2, 3].map((i) => `M${left} ${net + ((line - net) * i) / 4} h${reach * 2}`).join('')
          }
          stroke="#a5cdff80"
          strokeWidth={0.8}
        />
        <Rect x={left} y={net - 1} width={reach * 2} height={3} fill="#fff9d9" />
        {[left, w - left].map((a) => (
          <Rect
            key={a}
            x={a - 4}
            y={net - 3}
            width={8}
            height={line - net + 9}
            rx={2}
            fill="#191536"
            stroke="#aeeaff"
          />
        ))}
      </Svg>
    </View>
  );
});

export function frame(g: Match) {
  const live = g.phase === 'flight';
  return {
    ball: g.ball,
    impact: g.impact.age < 0.26 ? { ...g.impact } : null,
    players: g.players.map((p) => ({ ...p })),
    shot: g.shot,
    target: live && g.hitter === 1 ? landing(g) : null,
    aim:
      (live && g.hitter === 1) || (g.phase === 'ready' && !g.server)
        ? { x: g.players[0].x * 0.68, z: -aimDepth(g) }
        : null,
    trail: live ? Array.from({ length: 6 }, (_, i) => sample(g, Math.max(0, g.elapsed - 0.022 * (i + 1)))) : [],
  };
}

export function Rally({ f, l, opponent }: { f: ReturnType<typeof frame>; l: Layout; opponent: number }) {
  const { x, y, h, scale, width } = l;
  const ball = f.ball;
  const spin = useRef(0);
  const rival = f.players[1];
  const swing = Math.sin(Math.PI * rival.swing / 0.36);
  spin.current = (rival.stroke === 'Forehand' ? 1 : -1) * (0.16 + swing * 0.42);
  const body = h * 0.32;
  const finish = finishes['table-tennis'][useWallet().gear['table-tennis']];
  const r = Math.max(6, h * 0.025 * scale(ball.z));
  const color = f.shot === 'Smash' ? '#ff872b' : f.shot === 'Drive' ? '#fffacc' : '#73ffff';
  function ring(u: number, z: number, radius: number, opacity: number) {
    return (
      <View
        style={{
          position: 'absolute',
          width: radius * 2,
          height: radius * 0.64,
          left: x(u, z) - radius,
          top: y(z) - radius * 0.32,
          borderRadius: radius,
          transform: [{ scaleY: 0.65 }],
          borderWidth: 2,
          borderColor: '#fff69b',
          backgroundColor: '#ffda4326',
          opacity,
        }}
      />
    );
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={{ position: 'absolute', width: body, height: body,
        left: x(rival.x, -1) - body * 0.48, top: y(-1) - body, overflow: 'hidden' }}>
        <LiveModel look={tableCast[opponent].look} focus="Detail" spin={spin} />
      </View>
      {f.aim && ring(f.aim.x, f.aim.z, width * 0.077, 0.61)}
      {f.target && ring(f.target.x, f.target.z, width * 0.099, 0.85)}
      {f.impact && ring(f.impact.x, f.impact.z, width * (0.04 + f.impact.age * 0.51), 1 - f.impact.age / 0.26)}
      <View
        style={{
          position: 'absolute',
          width: 2.5 * r,
          height: r,
          left: x(ball.x, ball.z) - 1.25 * r,
          top: y(ball.z) - r * 0.5,
          backgroundColor: '#10113388',
          borderRadius: r,
        }}
      />
      {f.players.map((p, id) => {
        const z = id ? -1 : 1,
          d = (p.stroke === 'Forehand' ? 1 : -1) * z;
        const size = width * 0.333 * scale(z),
          swing = Math.sin((Math.PI * p.swing) / 0.36),
          tilt = d * (34 + swing * (p.shot === 'Smash' ? 58 : 33)) + (id ? 180 : 0);
        const center = x(p.x, z) + d * size * (0.25 - 0.47 * swing);
        return (
          <Image
            key={id}
            source={
              id
                ? require('../../../assets/arcade/bat-red.png')
                : require('../../../assets/arcade/bat-blue.png')
            }
            style={{
              position: 'absolute',
              left: center - size / 2,
              top: y(z, id ? 0.19 : 0.24) - size * (id ? 1 : 0.42) - z * swing * size * 0.39,
              width: size,
              height: size * 1.5,
              transform: [{ rotate: tilt + 'deg' }, { scaleX: 1 - 0.26 * swing }],
            }}
          />
        );
      })}
      {f.trail.map((v, i) => {
        const a = r * (0.87 - i * 0.11);
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              width: a * 2,
              height: a * 2,
              left: x(v.x, v.z) - a,
              top: y(v.z, v.y) - a,
              borderRadius: a,
              opacity: 0.7 - i * 0.108,
              backgroundColor: color,
            }}
          />
        );
      })}
      <View
        style={{
          position: 'absolute',
          width: 2 * r,
          height: 2 * r,
          left: x(ball.x, ball.z) - r,
          top: y(ball.z, ball.y) - r,
          borderRadius: r,
          borderWidth: 1.4,
          borderColor: '#5e2f21',
          backgroundColor: '#ffd94c',
          boxShadow: '0px 0px 8px ' + color,
        }}
      >
        <View style={{ backgroundColor: finish, height: '66%', width: '85%', borderRadius: r }} />
      </View>
    </View>
  );
}
