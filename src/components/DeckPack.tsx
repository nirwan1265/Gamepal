import { Fragment, memo, useMemo, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { CardBackArt } from './CardBackArt';
import { frontUntil, smooth, tracks, type Motion } from './deckMotion';

export const DeckBack = memo(function DeckBack() {
  return <CardBackArt>
    <View style={s.inset}>
      <View style={s.frame}>
        <View style={s.diamond} />
        <Text style={s.pip}>◆</Text>
      </View>
    </View>
  </CardBackArt>;
});

export function DeckPack({ move, progress }: {
  move: Motion; progress: Animated.Value;
}) {
  const [zoom, setZoom] = useState(.84);
  const cards = useMemo(() => {
    const paths = tracks(move);
    return paths.map((path, i) => {
      const points = smooth(path);
      const inputRange = points.map(p => p[0]);
      const axis = (j: number) => progress.interpolate({ inputRange, outputRange: points.map(p => p[j]), extrapolate: 'clamp' });
      const rotate = progress.interpolate({ inputRange, outputRange: points.map(p => p[3].toFixed(3) + 'deg'), extrapolate: 'clamp' });
      const transform = [{ translateX: axis(1) }, { translateY: axis(2) }, { rotate }, { scale: axis(4) }];
      const swap = frontUntil(move, i);
      const order = swap ? progress.interpolate({
        inputRange: [swap - .001, swap], outputRange: [0, 1], extrapolate: 'clamp',
      }) : undefined;
      return <Fragment key={i}>
        <Animated.View style={[s.card, { transform, opacity: order ?? 1 }]}>
          <DeckBack />
        </Animated.View>
        {order && <Animated.View style={[s.card, { transform, opacity: Animated.subtract(1, order), zIndex: move === 'Triple' && i < 4 ? 2 : 1 }]}>
          <DeckBack />
        </Animated.View>}
      </Fragment>;
    });
  }, [move, progress]);
  return <View accessible={false} pointerEvents="none" style={move === 'Ready' ? s.preview : s.stage}
    onLayout={({ nativeEvent: { layout } }) => {
      setZoom(move === 'Ready' ? 0.84 : Math.min(1.95, layout.width / 356, layout.height / 182));
    }}>
    <View style={[s.anchor, { transform: [{ scale: zoom }] }]}>{cards}</View>
  </View>;
}

const s = StyleSheet.create({
  stage: { flex: 1, width: '100%', justifyContent: 'center', alignItems: 'center' },
  preview: { width: '100%', height: 98, justifyContent: 'center', alignItems: 'center' },
  anchor: { width: 60, height: 84 },
  card: { ...StyleSheet.absoluteFill, backgroundColor: '#922038', borderColor: '#fff7e4',
    borderWidth: 2, borderRadius: 6, overflow: 'hidden',
    boxShadow: '0px 2px 3px rgba(0, 12, 18, 0.32)' },
  inset: { flex: 1, margin: 3, padding: 2, borderColor: '#f8d091', borderWidth: 1, borderRadius: 3 },
  frame: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#ce765c' },
  diamond: { position: 'absolute', width: 25, height: 25, transform: [{ rotate: '45deg' }],
    borderColor: '#f8d091', borderWidth: 1, backgroundColor: '#72162e' },
  pip: { color: '#ffe2a6', fontSize: 15, lineHeight: 20, textAlign: 'center' },
});

export const deckCardStyle = s.card;
