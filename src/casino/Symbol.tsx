import { memo, useId } from 'react';
import Svg, {
  Defs,
  G,
  Path,
  Circle,
  Ellipse,
  LinearGradient,
  RadialGradient,
  Stop,
  Text as Label,
} from 'react-native-svg';
import type { slots } from './floor';

type Face = (typeof slots)[number]['icons'][number];
const colors = {
  gold: ['#fffde6', '#ffdb43', '#e67409', '#fff37b', '#b24802'],
  ruby: ['#ffb6a3', '#ff3244', '#b60023', '#f20523', '#630120'],
  violet: ['#ffc0ff', '#db56f4', '#8225c5', '#ae32e3', '#350075'],
  leaf: ['#e0ff5e', '#82e11a', '#059434', '#59d921', '#007239'],
  sky: ['#ffffff', '#72fffa', '#268cf8', '#2edcfa', '#183bbc'],
};
// Reel strips can contain more than 80 faces. Mount only the gradients used by each one.
const finishes: Record<Face, (keyof typeof colors)[]> = {
  seven: ['gold', 'ruby'],
  cherry: ['leaf'],
  diamond: ['gold', 'sky'],
  plum: ['leaf', 'gold'],
  bell: ['gold'],
  shoe: ['gold'],
  crown: ['gold', 'ruby'],
  peak: ['gold'],
  wild: ['violet', 'ruby', 'gold'],
  star: ['gold', 'leaf'],
};
export const SymbolArt = memo(function SymbolArt({ face }: { face: Face }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const paint = (name: string) => 'url(#sym' + id + name + ')';
  const gold = paint('gold'),
    ruby = paint('ruby'),
    green = paint('leaf'),
    violet = paint('violet');
  const glint = (x: number, y: number, r: number) => (
    <Path
      transform={'translate(' + x + ' ' + y + ') scale(' + r + ')'}
      d="M0 -12Q1 -1 10 0Q1 1 0 12Q-1 1 -10 0Q-1 -1 0 -12"
      fill="white"
    />
  );
  const outline = { stroke: '#ffe981', strokeWidth: 2.7, strokeLinejoin: 'round' as const };
  function icon() {
    switch (face) {
      case 'seven':
        return (
          <>
            <Path
              d="M19 15 C38 4 51 30 77 12L89 27Q58 57 61 86L25 89Q27 64 60 38Q37 44 32 37L29 48L10 44Z"
              fill="#6c0018"
              stroke={gold}
              strokeWidth={7}
              strokeLinejoin="round"
            />
            <Path
              d="M21 17C42 11 53 33 77 16L85 26Q56 54 58 83L28 86Q34 60 68 33Q49 43 30 33L27 45L14 42Z"
              fill={ruby}
            />
            <Path
              d="M18 37L23 20Q32 18 47 24T76 20Q67 33 42 27L22 28ZM34 79Q38 62 68 39Q44 64 40 79Z"
              fill="#ffdbba"
            />
            {glint(77, 16, 0.95)}
          </>
        );
      case 'cherry':
        return (
          <>
            <Path d="M29 63Q56 41 59 12Q75 31 68 68" fill="none" stroke="#ffe680" strokeWidth={6} />
            <Path d="M29 63Q56 41 59 12Q75 31 68 68" fill="none" stroke="#397627" strokeWidth={3} />
            <Path d="M59 16Q30 1 11 30Q36 42 59 16ZM60 16Q84 9 91 40Q70 38 60 16Z" fill={green} {...outline} />
            <Path d="M20 28L55 16L29 29" fill="#e5ff9d" />
            {[31, 66].map((x, i) => (
              <G key={i} transform={'translate(' + x + ' ' + (64 + i * 6) + ')'}>
                <Circle r={21} fill={paint('berry')} stroke="#ffc16b" strokeWidth={2} />
                <Path d="M-16 1Q-15 -14 -4 -13L-6 -9Q-12 -7 -16 1M-10 14Q4 20 14 9Q9 21 -10 14" fill="#ff98ad" />
                <Ellipse cx={-10} cy={-10} rx={5} ry={3} fill="white" />
              </G>
            ))}
            {glint(79, 56, 0.7)}
          </>
        );
      case 'diamond':
        return (
          <>
            <Path
              d="M8 36L26 16H74L92 36L50 86Z"
              stroke={gold}
              strokeWidth={5}
              strokeLinejoin="round"
              fill={paint('sky')}
            />
            <Path d="M9 36H91L50 84Z" fill="#0a59d5" />
            <Path d="M9 36H33L50 84ZM91 36H67L50 84Z" fill="#03c4ff" />
            <Path d="M33 36H67L50 84Z" fill={paint('sky')} />
            <Path d="M26 16L33 36L50 16L67 36L74 16ZM9 36L26 25L33 36L50 29L67 36L74 25L91 36Z" fill="#e1fffe" />
            <Path d="M8 36H92M26 16L50 84L74 16" stroke="#d5ffff" fill="none" strokeWidth={1.8} />
            {glint(69, 19, 1.32)}
            {glint(26, 55, 0.49)}
          </>
        );
      case 'plum':
        return (
          <>
            <Path d="M50 35Q46 10 83 10Q78 38 50 35" fill={green} {...outline} />
            <Path d="M49 41Q54 18 36 12" stroke={gold} strokeWidth={6} fill="none" />
            <Ellipse cx={48} cy={58} rx={32} ry={31} fill={paint('grape')} {...outline} />
            <Path d="M52 31Q75 57 52 84Q85 55 52 31" fill="#50136a" />
            <Ellipse cx={35} cy={42} rx={10} ry={5} fill="#f5c9ff" />
            {glint(29, 43, 0.98)}
          </>
        );
      case 'bell':
        return (
          <>
            <Circle cx={50} cy={17} r={8} stroke={gold} strokeWidth={5} fill="#9a4111" />
            <Circle cx={50} cy={76} r={13} fill={gold} {...outline} />
            <Path d="M13 70C32 58 11 22 50 19C89 22 68 58 87 70L88 79H12Z" {...outline} fill={gold} />
            <Path d="M24 64Q32 57 33 39Q34 30 48 26Q38 36 37 64Z" fill="#fffad3" />
            <Path d="M17 68H83M19 73H81" stroke="#8c3504" strokeWidth={2} />
            {glint(67, 31, 1)}
          </>
        );
      case 'shoe':
        return (
          <>
            <Path d="M17 18L35 23 C4 101 96 101 65 23L83 18C121 118 -21 118 17 18Z" fill={gold} {...outline} />
            <Path
              d="M23 29C1 100 99 100 77 29"
              stroke="#6f3202"
              strokeDasharray="5 8"
              strokeWidth={5}
              fill="none"
            />
            {glint(50, 40, 1.42)}
            {glint(80, 21, 0.95)}
          </>
        );
      case 'crown':
        return (
          <>
            <Path d="M10 25L33 46L50 14L67 46L90 25L79 81Q50 90 21 81Z" fill={gold} {...outline} />
            {[10, 50, 90].map((x) => (
              <Circle key={x} cx={x} cy={x === 50 ? 16 : 25} r={6} fill={ruby} {...outline} />
            ))}
            <Path d="M50 39L60 54L50 69L40 54Z" fill={ruby} {...outline} />
            <Path d="M21 73Q50 81 79 73" stroke="#91260a" fill="none" strokeWidth={4} />
            {glint(59, 51, 0.77)}
          </>
        );
      case 'peak':
        return (
          <>
            <Path d="M5 78L24 35L33 42L52 10L68 40L76 34L95 78Z" fill={gold} {...outline} />
            <Path d="M11 75L24 39L20 70L52 13L46 71L76 37L68 75Z" fill="#b44b03" />
            <Path d="M31 49L52 11L68 42L55 33L51 46L47 32Z" fill="#fffad2" />
            {glint(52, 14, 1)}
          </>
        );
      case 'wild':
        return (
          <>
            {[-60, -30, 0, 30, 60].map((a) => (
              <Path
                key={a}
                transform={'rotate(' + a + ' 50 64)'}
                d="M50 70Q21 43 50 7Q79 43 50 70"
                fill={a === 0 ? ruby : violet}
                {...outline}
              />
            ))}
            <Path d="M7 52L93 48L90 80L11 84Z" fill="#72085b" {...outline} />
            <Label x={50} y={75} textAnchor="middle" fill={gold} fontWeight="bold" fontSize={27}>
              WILD
            </Label>
            {glint(77, 41, 0.8)}
          </>
        );
      case 'star':
        return (
          <>
            <Path d="M50 7L63 34L94 38L71 59L77 90L50 75L23 90L29 59L6 38L37 34Z" fill={gold} {...outline} />
            <Path
              d="M50 9V53L37 34ZM8 39L50 53L29 59ZM25 87L50 53V74ZM75 87L50 53L70 59ZM92 39L50 53L63 35Z"
              fill="#fffbad"
            />
            <Circle cx={50} cy={52} r={11} fill={green} {...outline} />
            {glint(45, 48, 0.8)}
          </>
        );
    }
  }
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100">
      <Defs>
        {finishes[face].map((name) => (
          <LinearGradient id={'sym' + id + name} key={name} x1="0%" y1="0%" x2="20%" y2="100%">
            {colors[name].map((c, i) => (
              <Stop key={i} offset={i / 4} stopColor={c} />
            ))}
          </LinearGradient>
        ))}
        {['berry', 'grape'].map(
          (name, i) =>
            (i ? face === 'plum' : face === 'cherry') && (
              <RadialGradient key={name} id={'sym' + id + name} cx="33%" cy="30%" rx="70%" ry="70%">
                <Stop offset="0" stopColor={i ? '#ff96fc' : '#ff7356'} />
                <Stop offset=".45" stopColor={i ? '#bb33e2' : '#f30928'} />
                <Stop offset="1" stopColor={i ? '#3a0364' : '#790321'} />
              </RadialGradient>
            ),
        )}
      </Defs>
      {icon()}
    </Svg>
  );
});
