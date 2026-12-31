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
      {bike === 'bijuli' && (
        <>
          <Wheels rim="#4a4d55" wall="#2b2a30" wide={4.2} />
          <Path d="M4 40A16.5 16.5 0 0 1 33 27M57 45A16.5 16.5 0 0 1 83 25" stroke="#111216" strokeWidth={2} fill="none" />
          <Path d="M46 34L62 15" stroke="#33373f" strokeWidth={7} strokeLinecap="round" />
          <Path d="M49 30.500L59 18.5" stroke="#b9ef3f" strokeWidth={2} strokeLinecap="round" />
          <Path d="M45 34L39 18L62 11M45 34L19 36L40 20" stroke="#33373f" strokeWidth={3} fill="none" strokeLinejoin="round" />
          <Path d="M62 11L71 36" stroke="#5a5f69" strokeWidth={3} />
          <Path d="M6 20H34M13 20L18 35" stroke="#5a5f69" strokeWidth={1.8} fill="none" />
          <Path d="M39 18L37.5 12M61 11L59 5H52" stroke="#5a5f69" strokeWidth={2} fill="none" strokeLinecap="round" />
          <Path d="M30 11Q38 8 45 11L36 14Z" fill="#5a5f69" />
          <Circle cx={45} cy={34} r={4} fill="#1c1d22" stroke="#b9ef3f" strokeWidth={1.3} />
          <Circle cx={66} cy={14} r={2.2} fill="#fff9dc" />
        </>
      )}
      {bike === 'aandhi' && (
        <>
          <Wheels rim="#c9ced3" wall="#c07b45" />
          {[19, 71].map((x) => (
            <Circle key={x} cx={x} cy={36} r={9.6} stroke="#15151a" strokeWidth={4} fill="none" />
          ))}
          <Path d="M43 34L62 14" stroke="#6d4be0" strokeWidth={5} strokeLinecap="round" />
          <Path d="M43 34L39 17L62 13L71 36" stroke="#6d4be0" strokeWidth={3.2} fill="none" strokeLinejoin="round" />
          <Path d="M43 34L19 36L39 20" stroke="#cdbcff" strokeWidth={2} fill="none" strokeLinejoin="round" />
          <Path d="M39 17L37 10M62 12L61 7L66 6" stroke="#5a5f69" strokeWidth={2} fill="none" />
          <Path d="M30 9Q38 7 45 9L35 11Z" fill="#5a5f69" />
          <Path d="M66 6H70Q75 9 72 13Q70 15 65 14" stroke="#5a5f69" strokeWidth={2.2} fill="none" strokeLinecap="round" />
        </>
      )}
      {bike === 'jhilke' && (
        <>
          <Wheels rim="#3f63ff" wall={dark} wide={5.2} />
          <Path d="M62 9L71 36" stroke={silver} strokeWidth={3} />
          <Path d="M38 24H56L54 38H41Z" fill="#6b6d76" />
          <Path d="M40 28H55M40 31H55" stroke="#b9bcc4" strokeWidth={1} />
          <Path d="M53 39Q50 43 36 41L18 34" stroke="#777985" strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d="M32 39L18 33.5" stroke="#8d9099" strokeWidth={6} strokeLinecap="round" />
          <Path d="M7 9L20 15L40 17L38 24L24 23Z" fill="#2545cf" />
          <Path d="M14 9Q22 9 26 13L40 14L39 17L22 15Z" fill="#26262e" />
          <Path d="M39 14Q49 2 62 11L64 19L54 25L42 22Z" fill="#3357ea" />
          <Path d="M50 17L65 15L60 25Z" fill="#1c1d24" />
          <Path d="M44 16Q50 7 59 9" stroke="#ff8a2b" strokeWidth={1.7} fill="none" />
          <Path d="M58 18L64 17L61 22Z" fill="#ff8a2b" />
          <Path d="M61 8Q68 5 72 12L68 18L62 17Z" fill="#26262e" />
          <Path d="M67 11L72 13" stroke="#fff4bf" strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M62 8L58 3H53" stroke="#777985" strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <Path d="M60 21A17 17 0 0 1 81 23" stroke="#2545cf" strokeWidth={2.4} fill="none" />
        </>
      )}
      {bike === 'gaida220' && (
        <>
          <Wheels rim="#d9a441" wall={dark} wide={4.8} />
          <Path d="M64 14L71 36" stroke="#d9a441" strokeWidth={3} />
          <Path d="M36 24H56L54 38H40Z" fill="#6b6d76" />
          <Path d="M39 28H55M39 31H55" stroke="#b9bcc4" strokeWidth={1} />
          <Path d="M52 38Q50 43 34 42L9 34" stroke="#777985" strokeWidth={4.4} fill="none" strokeLinecap="round" />
          <Path d="M10 34.300L6 33" stroke="#d9a441" strokeWidth={4.4} />
          <Path d="M20 23L17 35" stroke="#d9a441" strokeWidth={2} strokeDasharray="1.4 0.9" />
          <Path d="M4 12L18 13Q30 17 40 14L38 24L22 23Z" fill="#2b2b33" />
          <Path d="M40 14Q50 4 61 11L60 21Q48 24 39 21Z" fill="#2b2b33" />
          <Path d="M42 19Q53 20 60 11L58 18Q50 23 42 21Z" fill="#d9a441" />
          <Path d="M8 14L36 19" stroke="#d9a441" strokeWidth={1.6} />
          <Path d="M56 10Q66 4 76 14L70 19L60 27L54 20Z" fill="#2b2b33" />
          <Path d="M58 18L68 17L61 23Z" fill="#d9a441" />
          <Path d="M70 11.500L75 14L70 15.500Z" fill="#fff4bf" />
          <Path d="M61 7L66 -1L71 10Z" fill="#8a90a366" stroke="#777985" strokeWidth={0.8} />
          <Path d="M60 8L57 3H52" stroke="#777985" strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <Rect x={3} y={11} width={3} height={5} fill="#ff3b30" />
        </>
      )}
    </Svg>
  );
}
