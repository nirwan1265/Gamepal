// A small side view of each bike for lists and buttons.
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import type { Vehicle } from './garage';

const dark = '#1b1b20',
  silver = '#dfe4ea';

function Wheels({ rim, wall, wide = 1.6 }: { rim: string; wall: string; wide?: number }) {
  return (
    <>
      {[19, 71].map((x) => (
        <G key={x}>
          <Circle cx={x} cy={36} r={14} stroke="#0c0b12" strokeWidth={wide + 1.6} fill="none" />
          <Circle cx={x} cy={36} r={13} stroke={wall} strokeWidth={wide} fill="none" />
          <Circle cx={x} cy={36} r={11.2} stroke={rim} strokeWidth={1.5} fill="#ffffff14" />
          <Path d={`M${x - 11} 36H${x + 11}M${x} 25V47M${x - 8} 28L${x + 8} 44M${x + 8} 28L${x - 8} 44`} stroke="#ffffff66" strokeWidth={0.5} />
        </G>
      ))}
    </>
  );
}

export function BikePicture({ bike, width = 86 }: { bike: Vehicle; width?: number }) {
  return (
    <Svg width={width} height={width * 0.6} viewBox="0 0 90 54">
      {bike === 'rani' && (
        <>
          <Wheels rim="#a86c90" wall="#f4efe2" wide={2.2} />
          <Path d="M5 40A15.5 15.5 0 0 1 33 28M58 45A15.5 15.5 0 0 1 82 25" stroke="#35c3cf" strokeWidth={2} fill="none" />
          <Path d="M61 13C57 24 53 35 48 35H43L39 17M43 34L19 36L40 21" stroke="#35c3cf" strokeWidth={3} fill="none" strokeLinejoin="round" />
          <Path d="M60 12L71 36" stroke="#35c3cf" strokeWidth={2.4} />
          <Path d="M6 20H32M12 20L18 35M39 17L38 12M60 12L59 6L64 4L56 3" stroke={silver} strokeWidth={1.5} fill="none" />
          <Path d="M31 11Q38 8 45 11L36 14Z" fill="#a4582f" />
          <Path d="M50 3H57" stroke="#a4582f" strokeWidth={3} strokeLinecap="round" />
        </>
      )}
      {bike === 'hawa' && (
        <>
          <Wheels rim={silver} wall="#c07b45" />
          <Path d="M43 34L38 15L62 13L43 34L19 36L38 15M61 10L64 20L71 36" stroke="#000" strokeWidth={3.4} fill="none" strokeLinejoin="round" />
          <Path d="M43 34L38 15L62 13L43 34L19 36L38 15M61 10L64 20L71 36" stroke="#55555f" strokeWidth={1.4} fill="none" strokeLinejoin="round" />
          <Path d="M38 15L37 10M61 11L60 6L66 5" stroke={silver} strokeWidth={1.6} fill="none" />
          <Path d="M30 9Q38 7 45 9L35 11Z" fill="#34343c" />
          <Path d="M66 5H70Q75 8 72 12Q70 14 65 13" stroke="#34343c" strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </>
      )}
      {bike === 'gaida' && (
        <>
          <Wheels rim="#5a5b66" wall={dark} wide={4.5} />
          <Path d="M62 8L71 36" stroke={silver} strokeWidth={2.6} />
          <Path d="M36 24H56L54 38H40Z" fill="#6b6d76" />
          <Path d="M39 28H55M39 31H55" stroke="#b9bcc4" strokeWidth={1} />
          <Path d="M52 38Q50 43 34 42L8 39" stroke={silver} strokeWidth={4} fill="none" strokeLinecap="round" />
          <Path d="M8 14L16 12Q30 17 40 14L38 24L20 23Z" fill="#26262e" />
          <Path d="M40 14Q50 5 61 12L58 21Q48 24 39 21Z" fill="#26262e" />
          <Path d="M42 18Q52 20 59 12L57 18Q50 22 42 20Z" fill="#e02a36" />
          <Path d="M14 18L38 20" stroke="#e02a36" strokeWidth={1.6} />
          <Path d="M60 8Q68 5 71 13L66 17L60 16Z" fill="#26262e" />
          <Circle cx={69.5} cy={13} r={2.4} fill="#fff4bf" />
          <Path d="M62 8L58 3H53" stroke="#777985" strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <Rect x={6} y={15} width={3} height={4} fill="#ff3b30" />
        </>
      )}
    </Svg>
  );
}
