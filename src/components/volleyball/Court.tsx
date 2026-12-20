import { Image, View } from 'react-native';
import Svg, { Path, Rect, Defs, LinearGradient, Stop, G } from 'react-native-svg';
import { court } from '../../games/volleyball/engine';
import type { Options } from '../../games/volleyball/modes';
import type { Layout } from './render';

export function panorama(width: number, height: number, sideInset = 0, bottomInset = 0): Layout {
  // Paint through the safe area, keeping both servers and the highest sets visible.
  const ground = Math.min(height * 0.71, height - bottomInset - 98);
  const unit = Math.min((width - 2 * sideInset) / 20.65, (ground - 39) / 5.7);
  return {
    width,
    height,
    unit,
    ground,
    front: (height - ground) * 0.86,
    back: Math.min(height * 0.16, unit * 1.8) * 0.8,
  };
}

export const scenery: Record<Options['venue'], { image: number; floor: string[]; edge: string }> = {
  'Himalayan Valley': {
    image: require('../../../assets/arcade/valley.jpg'),
    floor: ['#ffac5b', '#ef683f'],
    edge: '#1597bc',
  },
  'Mustang School': {
    image: require('../../../assets/arcade/venue-mustang.jpg'),
    floor: ['#dea46c', '#bd673b'],
    edge: '#9d522f',
  },
  'Swayambhu Rooftop': {
    image: require('../../../assets/arcade/venue-rooftop.jpg'),
    floor: ['#a98afb', '#6047b4'],
    edge: '#342853',
  },
  'Chitwan Riverside': {
    image: require('../../../assets/arcade/venue-river.jpg'),
    floor: ['#f4c56e', '#d48c45'],
    edge: '#168b92',
  },
  'Dasharath Nights': {
    image: require('../../../assets/arcade/venue-night.jpg'),
    floor: ['#4140ad', '#241559'],
    edge: '#d940a5',
  },
  'Indoor Arena': {
    image: require('../../../assets/arcade/venue-arena.jpg'),
    floor: ['#f2a354', '#eb6337'],
    edge: '#1376ba',
  },
  'Basantapur Square': {
    image: require('../../../assets/arcade/venue-square.jpg'),
    floor: ['#d97958', '#aa3a36'],
    edge: '#764250',
  },
};
export function Valley({ layout: l, venue }: { layout: Layout; venue: Options['venue'] }) {
  const { image, floor, edge: edgeColor } = scenery[venue];
  const { width: w, height: h, unit: u, ground: y } = l;
  const rear = Math.min(h * 0.16, u * 1.8);
  const horizon = y - rear;
  const backdrop = horizon;
  const edge = court.line * u;
  const { back, front } = l;
  const near = 1.15;
  const far = 1 - ((near - 1) * back) / front;
  return (
    <>
      <View style={{ position: 'absolute', top: 0, width: w, height: horizon, backgroundColor: '#1483ec' }} />
      <Image
        source={image}
        resizeMode={horizon > w * 0.45 ? 'cover' : 'stretch'}
        style={{ position: 'absolute', width: w, height: backdrop, top: horizon - backdrop }}
      />
      <View style={{ position: 'absolute', top: horizon - 1, width: w, height: h - horizon + 1 }}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="clay" x1="0" x2="0" y1="0" y2="1">
              <Stop offset="0" stopColor={floor[0]} />
              <Stop offset="1" stopColor={floor[1]} />
            </LinearGradient>
            <LinearGradient id="turf" x1="0" x2="0" y1="0" y2="1">
              <Stop offset="0" stopColor={edgeColor} />
              <Stop offset=".5" stopColor="#106aa2" />
              <Stop offset="1" stopColor="#0f336d" />
            </LinearGradient>
          </Defs>
          <Rect width={w} height={h - horizon + 1} fill="url(#turf)" />
          <G x={w / 2} y={rear + 1}>
            <Path
              d={`M${-edge * far},${-back} h${edge * far * 2} L${edge * near},${front} h${-edge * near * 2} Z`}
              fill="url(#clay)"
              stroke="#fff8df"
              strokeWidth={u * 0.07}
            />
            {[-1, 1].map((side) => (
              <Path
                key={side}
                d={`M${(side * edge * far) / 3},${-back} L${(side * edge * near) / 3},${front}`}
                stroke="#ffecd6"
                strokeWidth={u * 0.05}
              />
            ))}
            <Path d={`M0,${-back}v${front + back}`} stroke="#fff" strokeWidth={u * 0.064} />
          </G>
        </Svg>
      </View>
    </>
  );
}

export function Net({ layout: { unit: u, ground, width, height }, flex }: { layout: Layout; flex: number }) {
  const foot = (((height - ground) * 0.84) / u) * 100 + 279;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: ground - (court.net + 0.57) * u,
        left: width / 2 - 0.62 * u,
        width: 1.24 * u,
        height: ((foot + 18) * u) / 100,
      }}
    >
      <Svg width="100%" height="100%" viewBox={`-30 0 124 ${foot + 18}`}>
        <Rect x={14} y={20} width={12} height={218} rx={4} fill="#413f78" />
        <Path
          d={`M20 26 Q${32 + flex} 55 45 83 V187 Q${32 + flex} 156 20 124Z`}
          fill="#17254780"
          stroke="#1d3460"
          strokeWidth={3}
        />
        {Array.from({ length: 8 }, (_, i) => (
          <Path
            key={i}
            d={`M20 ${26 + 14 * i} q${12 + flex} 29 25 57`}
            stroke="#1d3460"
            fill="none"
            strokeWidth={2}
          />
        ))}
        <Path d={`M20 26 Q${32 + flex} 55 45 83`} stroke="#fff" fill="none" strokeWidth={11} />
        <Path d="M44 0v120" stroke="#fff" strokeWidth={6} />
        <Path d="M44 0v120" stroke="#f43d4d" strokeWidth={6} strokeDasharray="13 13" />
        <Rect x={31} y={76} width={23} height={foot - 67} rx={7} fill="#222658" />
        <Rect x={35} y={84} width={15} height={foot - 88} rx={6} fill="#4362db" />
        <Rect x={40} y={89} width={6} height={foot - 107} rx={3} fill="#698cfa" />
        <Rect x={30} y={95} width={25} height={22} fill="#fff5df" />
        <Rect x={30} y={foot - 43} width={25} height={14} fill="#ffcd43" />
        <Rect x={23} y={foot} width={37} height={15} rx={6} fill="#172255" />
      </Svg>
    </View>
  );
}
