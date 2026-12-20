import Svg, { Circle, G, Path } from 'react-native-svg';
import { spikes, type Spike } from '../../games/volleyball/spikes';

export function SpikeIcon({ power, size, football }: { power: Spike; size: number; football?: boolean }) {
  const color = spikes[power].color;
  const ball = (x: number, y: number, r: number, ghost = false) => (
    <G transform={`translate(${x} ${y}) scale(${r / 16})`} opacity={ghost ? 0.65 : 1}>
      <Circle r={16} fill="#fff7de" stroke="#24164a" strokeWidth={2} />
      {football ? (
        <Path
          fill="#171936"
          d="M0 -7L7 -2L4 6H-4L-7 -2ZM-6 -15L-4 -12H4L6 -15ZM15 -6L11 -5L10 2L15 5ZM9 13L6 9L0 12V16ZM-14 7L-9 6L-6 12L-9 13ZM-15 -4L-10 -3L-8 -9L-11 -11Z"
        />
      ) : (
        <>
          <Path
            d="M-15 -3 Q-5 -16 9 -12 Q-2 -9 -1 -1 Q6 4 15 -4 Q16 7 7 13 Q9 4 -1 -1 Q-8 3 -6 14 Q-14 10 -15 -3"
            fill={color}
          />
          <Path
            d="M-15 -3 Q-5 -16 9 -12 M-1 -1 Q-2 -9 9 -12 M-1 -1 Q6 4 15 -4 M-1 -1 Q-8 3 -6 14 M-1 -1 Q9 4 7 13"
            stroke="#24164a"
            strokeWidth={1.6}
            fill="none"
          />
        </>
      )}
      <Circle cx={-7} cy={-7} r={3} fill="white" />
    </G>
  );
  return (
    <Svg width={size} height={size} viewBox="0 0 72 72">
      <Circle cx={36} cy={36} r={33} fill={color} opacity={0.12} />
      {power === 'Fire' && (
        <>
          <Path fill="#ff422a" d="M14 55Q2 36 31 20L27 28 64 5 55 25 69 19Q54 55 32 60Z" />
          <Path fill="#ffcd37" d="M15 46L41 24 36 34 58 21 43 44 55 39 30 59Z" />
        </>
      )}
      {power === 'Banana' && <Path d="M9 17Q75 -1 60 44Q54 60 24 59L30 48Q74 22 9 17" fill={color} />}
      {power === 'Magic' && (
        <>
          {ball(48, 24, 17, true)}
          <Path
            fill={color}
            d="M12 9L15 16 22 19 15 22 12 29 9 22 2 19 9 16ZM55 43L59 52 68 56 59 60 55 69 51 60 42 56 51 52Z"
          />
        </>
      )}
      {power === 'Frost' &&
        [0, 60, 120, 180, 240, 300].map((a) => (
          <Path
            key={a}
            transform={`rotate(${a} 36 36)`}
            stroke={color}
            strokeWidth={3.2}
            strokeLinecap="round"
            fill="none"
            d="M36 4V25 M28 10L36 17 44 10"
          />
        ))}
      {power === 'Drop' && <Path fill={color} d="M26 4H46V19H57L36 37 15 19H26Z" />}
      {power === 'Shadow' && (
        <>
          <Path fill="#100826" stroke={color} strokeWidth={3} d="M6 52a30 10 0 1 0 60 0a30 10 0 1 0-60 0" />
          <Path fill={color} d="M18 26Q22 48 36 53Q50 48 54 26L36 40Z" />
          {ball(36, 23, 17)}
        </>
      )}
      {power === 'Tornado' && (
        <>
          <Path
            d="M7 15Q36 -1 65 15Q80 30 16 31Q5 44 59 35Q57 50 24 51L40 64"
            fill="none"
            stroke={color}
            strokeWidth={5}
          />
          {ball(38, 23, 14)}
        </>
      )}
      {power === 'Meteor' && (
        <>
          <Path fill="#ff5126" d="M5 39L25 3L30 43ZM34 47L64 5L61 52Z" />
          {ball(18, 40, 12)}
          {ball(48, 48, 15)}
        </>
      )}
      {power === 'Thunder' && (
        <>
          <Path fill="#8bbcff" d="M14 33a10 10 0 0 1 4-20a14 14 0 0 1 27 0a11 11 0 1 1 4 21Z" />
          <Path fill={color} stroke="#24164a" strokeWidth={2} d="M32 16H49L34 36H45L13 66L24 43H14Z" />
          {ball(50, 48, 15)}
        </>
      )}
      {power === 'Normal' && <Path fill={color} d="M6 31L30 15V31ZM8 44L32 34V44ZM17 55L33 46V55Z" />}
      {power === 'Magic' || power === 'Fire' || power === 'Banana'
        ? ball(24, 45, 18)
        : power === 'Drop'
          ? ball(36, 49, 16)
          : power === 'Normal'
            ? ball(43, 35, 20)
            : power === 'Frost' && ball(36, 36, 16)}
    </Svg>
  );
}
