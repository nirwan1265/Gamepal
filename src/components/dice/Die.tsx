import { Image, StyleSheet, View } from 'react-native';
import type { Axes } from './physics';

const textures = [
  require('../../../assets/dice/face1.png'), require('../../../assets/dice/face2.png'),
  require('../../../assets/dice/face3.png'), require('../../../assets/dice/face4.png'),
  require('../../../assets/dice/face5.png'), require('../../../assets/dice/face6.png'),
];

export function Face({ value, size }: { value: number; size: number }) {
  return <Image accessible={false} source={textures[value-1]} style={{ width: size, height: size }} />;
}

export function Cover() {
  return <Image accessible={false} resizeMode="stretch" source={require('../../../assets/dice/cup.png')} style={styles.glass} />;
}

// Orthographic projection. Each visible side is compressed in the direction
// of its projected normal. Separate rotations keep this portable on Android.
export function Cube({ axes, values, size }: { axes: Axes; values: number[]; size: number }) {
  return <View style={[styles.cube, { width: size, height: size }]}>
    <View style={{ width: size * .94, height: size * .94, borderRadius: size/2, backgroundColor: '#970929' }} />
    {axes.map(([a,b,c], i) => {
      if (Math.abs(c) < .012) return null;
      const sign = Math.sign(c);
      const nx = sign*a, ny = sign*b, nz = Math.abs(c);
      const [ux,uy,uz] = axes[(i+1)%3];
      const phi = Math.atan2(ny,nx);
      const theta = Math.atan2(uy*Math.cos(phi)-ux*Math.sin(phi),
        (ux*Math.cos(phi)+uy*Math.sin(phi))*nz - uz*Math.hypot(nx,ny));
      const shade = .36 * (1 - nz) + .13 * nx + .1 * ny;
      return <View key={i} style={{ position: 'absolute', left: nx * size/2, top: ny * size/2,
        transform: [{ rotate: phi+'rad' }] }}>
        <View style={{ transform: [{ scaleX: nz }] }}>
          <View style={{ transform: [{ rotate: theta+'rad' }] }}>
            <Face size={size} value={sign > 0 ? values[i] : 7-values[i]} />
            <View style={[StyleSheet.absoluteFill, { borderRadius: size*.14,
              backgroundColor: shade < 0 ? '#fff' : '#390021', opacity: Math.abs(shade) }]} />
          </View>
        </View>
      </View>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  glass: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  cube: { alignItems: 'center', justifyContent: 'center' },
});
