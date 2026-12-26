import { memo } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop, Text as Label } from 'react-native-svg';
import { arcadeZ, barZ, floor, fountainZ, machine, slots, type Station, type Point } from './floor';

// Same projection as the entrance camera. One map unit is one metre on the walkable floor.
export const FloorPlan = memo(function FloorPlan({ kind, player }: { kind: Station['kind']; player: Point }) {
  const gold = '#ffc875';
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="-34 -6 68 91"
      accessibilityLabel="Floor plan, entrance below and Sky Bar above"
    >
      <Defs>
        <LinearGradient id="aisle" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0" stopColor="#103345" />
          <Stop offset=".5" stopColor="#19788a" />
          <Stop offset="1" stopColor="#103345" />
        </LinearGradient>
      </Defs>
      <Rect x={-32} y={-3} width={64} height={84} rx={4} fill="#b48965" stroke={gold} strokeWidth={0.5} />
      <Rect x={-31} y={9} width={62} height={59} rx={3} fill="#67243a" stroke="#f1be78" strokeWidth={0.4} />
      <Rect x={-10} y={9} width={20} height={59} rx={3} fill="url(#aisle)" stroke="#fdcc80" strokeWidth={0.7} />
      <Rect x={-2} y={68} width={4} height={13} fill="#9e183b" />
      <Path d="M-10 10V67M10 10V67" stroke="#fff0cf" strokeWidth={0.19} />
      {arcadeZ.map((z) => (
        <G key={z}>
          {[-1, 1].map((side) => (
            <Circle
              key={side}
              cx={side * 10}
              cy={barZ - z}
              r={0.86}
              fill={gold}
              stroke="#833415"
              strokeWidth={0.25}
            />
          ))}
        </G>
      ))}
      <Circle cy={barZ - fountainZ} r={2.6} fill="#16bfd2" stroke={gold} strokeWidth={0.43} />
      <Circle cy={barZ - fountainZ} r={1.3} fill="#31809f" stroke="#a8fdff" strokeWidth={0.42} />
      {floor.map((s, i) => {
        const active = kind === s.kind;
        const color = active ? '#ffdb73' : s.kind === 'Slots' ? slots[s.bank].light : '#d08a53';
        return (
          <G
            key={i}
            transform={'translate(' + -s.x + ' ' + (barZ - s.z) + ') rotate(' + (-s.yaw * 180) / Math.PI + ')'}
            opacity={active ? 1 : 0.65}
          >
            {s.kind === 'Bar' ? (
              <Rect x={-8} y={-0.8} width={16} height={1.6} rx={0.6} fill={color} />
            ) : machine(s) ? (
              <>
                <Rect
                  x={-0.83}
                  y={-0.57}
                  width={1.66}
                  height={1.15}
                  rx={0.14}
                  fill={color}
                  stroke="#341134"
                  strokeWidth={0.2}
                />
                <Circle cy={-1.06} r={0.39} fill="#4a1529" />
              </>
            ) : (
              <>
                <Rect
                  x={-1.72}
                  y={-0.92}
                  width={3.44}
                  height={1.84}
                  rx={0.89}
                  fill={active ? color : '#141027'}
                  stroke={active ? '#fff5c5' : color}
                  strokeWidth={0.26}
                />
                {[-1, 0, 1].map((x) => (
                  <Circle key={x} cx={x} cy={-1.46} r={0.37} fill={active ? 'white' : color} />
                ))}
              </>
            )}
          </G>
        );
      })}
      <Label x={0} y={5.7} fontSize={2.66} textAnchor="middle" fill="#320f23" fontWeight="bold">
        SKY BAR
      </Label>
      <Label x={0} y={79.65} fontSize={2.65} textAnchor="middle" fill="#fff3c7" fontWeight="bold">
        ENTRANCE
      </Label>
      <Circle cx={-player.x} cy={barZ - player.z} r={1.49} fill="#11e4b7" stroke="white" strokeWidth={0.5} />
    </Svg>
  );
});
