import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

const colors = {
  Skills: '#ffe559',
  Lob: '#6be3ff',
  Pass: '#5affbc',
  Shoot: '#ff545d',
  Slide: '#6be3ff',
  Switch: '#5affbc',
  Tackle: '#ff786b',
};
type Label = keyof typeof colors;

function Player({ x }: { x: number }) {
  return (
    <G x={x}>
      <Circle cy={34} r={6} />
      <Path
        d="M-10 53L-7 43Q0 39 7 43L10 53M-4 47L-4 58L-6 70M4 47L4 58L6 70"
        stroke="#fff"
        strokeWidth={5}
        strokeLinecap="round"
      />
    </G>
  );
}

function Silhouette({ label }: { label: Label }) {
  switch (label) {
    case 'Shoot':
      return (
        <>
          <Path d="M43 68Q28 56 33 46L21 31L43 40L31 20Q43 23 56 35L54 25Q81 43 74 60Z" />
          <Circle cx={57} cy={55} r={18} stroke="#121a38" strokeWidth={3.5} />
          <Path
            fill="#121a38"
            d="M49 53L57 47L65 53L62 62H52ZM42 48L49 41L54 42L50 49ZM72 48L65 41L60 42L64 49ZM44 65L48 58L51 64L49 69ZM70 65L66 58L63 64L65 69ZM51 71L54 66H60L63 71Z"
          />
        </>
      );
    case 'Switch':
      return (
        <>
          <Player x={32} />
          <Player x={68} />
          <Path d="M45 41V57M49 38V60M53 38V60M57 41V57" stroke="#fff" strokeWidth={2.3} />
        </>
      );
    case 'Skills':
      return (
        <>
          <Path d="M35 25L49 26L47 40L54 47L66 49Q71 50 71 56H43L30 51L31 44Z" />
          <Path
            d="M31 55L43 60H68M56 23Q79 29 75 44M70 39L75 45L81 39"
            stroke="#fff"
            strokeWidth={3.3}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <Circle cx={47} cy={70} r={8} />
          <Path d="M43 69L47 66L51 69L49 73H45Z" fill="#151a36" />
        </>
      );
    case 'Slide':
      return (
        <>
          <Circle cx={64} cy={34} r={6.6} />
          <Path d="M59 40L69 43L77 61L81 63L80 67L73 66L65 53L52 64L43 65L24 58L24 50L30 54L44 56L54 46L39 48L38 43Z" />
          <Path d="M50 62L37 70L17 68L17 61L24 64L35 63L43 56Z" />
          <Circle cx={24} cy={42} r={6.6} />
        </>
      );
    case 'Tackle':
      return (
        <>
          <Circle cx={53} cy={29} r={6.6} />
          <Path d="M49 36L59 38L66 51L74 55L72 59L62 55L55 47L51 58L61 67L71 69L71 73L58 73L44 62L34 54L23 65L15 65L16 60L21 59L32 45L42 49L44 41L29 44L27 40Z" />
          <Circle cx={27} cy={70} r={6} />
        </>
      );
    case 'Lob':
    case 'Pass':
      return (
        <>
          <Circle cx={40} cy={28} r={6.5} />
          <Path d="M35 35L44 36L50 44L61 42L62 46L48 50L42 46L43 54L38 74L44 76L44 79L31 79L33 56L31 46L23 56L20 53Z" />
          {label === 'Lob' ? (
            <>
              <Path d="M36 51L52 52L62 44L68 47L62 53L55 60L36 60Z" />
              <Circle cx={72} cy={38} r={7} />
            </>
          ) : (
            <>
              <Path d="M38 50L53 55L60 67L66 68L65 72L55 72L47 61L37 60Z" />
              <Circle cx={72} cy={64} r={7} />
            </>
          )}
        </>
      );
  }
}

function powerColor(percent: number) {
  const t = Math.min(1, percent / 65);
  const u = Math.max(0, (percent - 65) / 35);
  return (
    'rgb(' +
    Math.round(52 + 203 * t) +
    ',' +
    Math.round(255 - 38 * t - 171 * u) +
    ',' +
    Math.round(133 - 76 * t) +
    ')'
  );
}

// Only the rim turns. Keep the silhouette upright and the progress arc anchored at twelve.
export const ActionGear = memo(function ActionGear({
  label,
  percent,
  active,
  reduced,
}: {
  label: Label;
  percent?: number;
  active?: boolean;
  reduced: boolean;
}) {
  const charging = percent !== undefined;
  const color = charging ? powerColor(percent) : colors[label];
  return (
    <View pointerEvents="none" style={{ width: '100%', height: '100%' }}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Circle
          cx={50}
          cy={50}
          r={45}
          fill={active ? '#364b69' : '#0b122b'}
          fillOpacity={charging || active ? 0.94 : 0.78}
          stroke="#07132a"
          strokeWidth={3}
        />
        <G transform={charging && !reduced ? `rotate(${percent * 3.6} 50 50)` : undefined}>
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <Path
              key={angle}
              transform={`rotate(${angle} 50 50)`}
              d="M35 9L39 2H61L65 9Z"
              fill={color}
              stroke="#0b122b"
              strokeWidth={1.6}
            />
          ))}
          <Circle cx={50} cy={50} r={43} fill="none" stroke={color} strokeWidth={3} />
          <Circle
            cx={50}
            cy={50}
            r={38}
            fill="none"
            stroke={color}
            strokeWidth={4}
            strokeDasharray={[2, (Math.PI * 76) / 36 - 2]}
            opacity={0.86}
          />
        </G>
        <Circle cx={50} cy={50} r={34} stroke={color} strokeWidth={1.5} fill="none" opacity={0.8} />
        {charging && percent > 0 && (
          <Circle
            cx={50}
            cy={50}
            r={40}
            transform="rotate(-90 50 50)"
            fill="none"
            stroke={color}
            strokeWidth={9}
            strokeDasharray={[Math.PI * 0.8 * percent, Math.PI * 80]}
          />
        )}
        <G fill="#fff">
          <Silhouette label={label} />
        </G>
      </Svg>
    </View>
  );
});
