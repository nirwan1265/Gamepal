import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import Svg, { Circle, Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';
import { characterKey, readLook, type Look } from './catalog';
import { useFocusEffect } from 'expo-router';
import { useSaveStore } from '../account/AccountProvider';
import { buildModel } from './model';
import { renderer, type Focus } from './render';

class PreviewBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <Text style={s.info}>3D preview unavailable. Enable graphics acceleration and reopen the editor.</Text>
    ) : (
      this.props.children
    );
  }
}

export function LiveModel({ look, focus, spin, still, dealer, prop }: { prop?: 'idle' | 'drink' | 'card'; dealer?: { serving: boolean; reacting: boolean; violet: boolean }; still?: boolean; look: Look; focus: Focus; spin: { current: number } }) {
  const [gl, connect] = useState<ExpoWebGLRenderingContext>();
  const [reduced, setReduced] = useState(false);
  const scene = useRef<ReturnType<typeof renderer> | null>(null);
  const dirty = useRef(true);
  const model = useMemo(() => buildModel(look, false, undefined, prop), [look, prop]);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!gl) return;
    const r = renderer(gl);
    scene.current = r;
    return () => {
      scene.current = null;
      r.dispose();
    };
  }, [gl]);
  useEffect(() => {
    scene.current?.upload(model);
    dirty.current = true;
  }, [model, gl]);
  useEffect(() => {
    if (!gl || !scene.current) return;
    const r = scene.current;
    dirty.current = true;
    let id = 0,
      last = -100,
      previous = NaN,
      w = 0,
      h = 0;
    function animate(time: number) {
      const changed =
        dirty.current ||
        previous !== spin.current ||
        w !== gl!.drawingBufferWidth ||
        h !== gl!.drawingBufferHeight;
      if (changed || (!still && !reduced && time - last >= 40)) {
        w = gl!.drawingBufferWidth;
        h = gl!.drawingBufferHeight;
        previous = spin.current;
        r.draw(previous, focus, still || reduced ? 0 : time / 1000, dealer);
        dirty.current = false;
        last = time;
      }
      id = requestAnimationFrame(animate);
    }
    id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
  }, [gl, reduced, focus, spin, still, dealer]);
  return <GLView style={StyleSheet.absoluteFill} onContextCreate={connect} />;
}

export function Portrait({ still = false, focus = 'Face' }: { still?: boolean; focus?: Focus }) {
  const store = useSaveStore();
  const [character, setCharacter] = useState<Look>();
  useFocusEffect(
    useCallback(() => {
      let active = true;
      store
        .getItem(characterKey)
        .then((raw) => {
          if (active) setCharacter(readLook(raw));
        })
        .catch(() => { if (active) setCharacter(readLook(null)); });
      return () => {
        active = false;
        setCharacter(undefined);
      };
    }, [store]),
  );

  const spin = useRef(-0.17);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {character && (
        <PreviewBoundary>
          <LiveModel look={character} focus={focus} spin={spin} still={still} />
        </PreviewBoundary>
      )}
    </View>
  );
}

export function Stage({ look, focus, setFocus }: { look: Look; focus: Focus; setFocus: (v: Focus) => void }) {
  const spin = useRef(-0.21);
  const start = useRef(0);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          start.current = spin.current;
        },
        onPanResponderMove: (_, g) => {
          spin.current = start.current + g.dx * 0.016;
        },
      }),
    [],
  );
  const action = (label: string, icon: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [s.button, pressed && { backgroundColor: '#5850a2' }]}
      onPress={onPress}
    >
      <Text style={s.label}>{icon}</Text>
    </Pressable>
  );
  return (
    <View style={s.stage}>
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <Svg
          style={StyleSheet.absoluteFill}
          width="100%"
          height="100%"
          viewBox="0 0 400 500"
          preserveAspectRatio="none"
        >
          <Defs>
            <RadialGradient id="halo" cx="50%" cy="45%" rx="61%" ry="61%">
              <Stop offset="0" stopColor="#739df4" />
              <Stop offset=".58" stopColor="#474db7" />
              <Stop offset="1" stopColor="#241f65" />
            </RadialGradient>
          </Defs>
          <Rect width="400" height="500" fill="url(#halo)" />
          {Array.from({ length: 24 }, (_, i) => (
            <Circle
              key={i}
              cx={(i * 113 + 51) % 396}
              cy={(i * 81 + 31) % 459}
              r={i % 4 === 0 ? 1.9 : 0.96}
              fill="white"
              opacity={0.25 + (i % 4) * 0.14}
            />
          ))}
          {focus === 'Full' && (
            <>
              <Ellipse cx="200" cy="468" rx="122" ry="23" fill="#191743" />
              <Ellipse cx="200" cy="461" rx="122" ry="23" fill="#4144a5" stroke="#78e9ff" strokeWidth="2" />
              <Ellipse cx="200" cy="461" rx="108" ry="18" fill="#535cc3" stroke="#8995ff" />
              <Ellipse cx="200" cy="461" rx="65" ry="9" fill="#21235f" opacity=".68" />
            </>
          )}
        </Svg>
        <PreviewBoundary>
          <LiveModel look={look} focus={focus} spin={spin} />
        </PreviewBoundary>
        <View
          testID="spin-model"
          style={[StyleSheet.absoluteFill, { touchAction: 'none' } as import('react-native').ViewStyle]}
          {...pan.panHandlers}
        />
      </View>
      <View style={s.row}>
        {action('Turn left', '↶', () => (spin.current -= Math.PI / 4))}
        {action(
          focus === 'Full' ? 'Zoom to face' : 'Show full body',
          focus === 'Full' ? 'Zoom in' : 'Full body',
          () => setFocus(focus === 'Full' ? 'Face' : 'Full'),
        )}
        {action('Turn right', '↷', () => (spin.current += Math.PI / 4))}
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  stage: { flex: 1, backgroundColor: '#241f65', overflow: 'hidden', borderRadius: 22 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 5 },
  button: {
    backgroundColor: '#383787',
    minWidth: 46,
    minHeight: 44,
    paddingHorizontal: 11,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: { fontSize: 17, fontWeight: '800', color: '#e9f7ff' },
  info: { color: 'white', padding: 25, fontSize: 17 },
});
