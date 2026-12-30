// The Drift button (and the Space key) for riding, the same in every world.
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

/** Held right now? Read by each world's loop. There is only ever one player, so one is enough. */
export const pedals = { drift: false };
/** Shown for a moment when you get on. */
export const rideHint = 'Up is gas, down is brake · Hold Drift in a corner, then let go for a boost';

export function DriftButton({ paused }: { paused?: boolean }) {
  const [down, setDown] = useState(false);
  const hold = (on: boolean) => {
    pedals.drift = on;
    setDown(on);
  };
  useEffect(() => {
    if (paused) hold(false);
    if (Platform.OS !== 'web') return () => hold(false);
    const release = () => hold(false);
    function key(e: KeyboardEvent) {
      if (e.code !== 'Space' || paused || /INPUT|TEXTAREA/.test((e.target as HTMLElement)?.tagName)) return;
      // Catch it first, or Space would also press the button that was tapped last.
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) hold(e.type === 'keydown');
    }
    window.addEventListener('keydown', key, true);
    window.addEventListener('keyup', key, true);
    window.addEventListener('blur', release);
    return () => {
      release();
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('keyup', key, true);
      window.removeEventListener('blur', release);
    };
  }, [paused]);
  // Raw touches rather than a Pressable, so it works while another thumb holds the stick.
  const touch =
    Platform.OS === 'web'
      ? { onPointerDown: () => hold(!paused), onPointerUp: () => hold(false), onPointerCancel: () => hold(false), onPointerLeave: () => hold(false) }
      : { onTouchStart: () => hold(!paused), onTouchEnd: () => hold(false), onTouchCancel: () => hold(false) };
  return (
    <View accessible accessibilityRole="button" accessibilityLabel="Hold to drift" style={[s.button, down && s.down]} {...touch}>
      <Text selectable={false} style={[s.text, down && { color: '#191838' }]}>DRIFT</Text>
      {Platform.OS === 'web' && <Text selectable={false} style={[s.key, down && { color: '#191838' }]}>Space</Text>}
    </View>
  );
}
const s = StyleSheet.create({
  button: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#191838ee',
    borderWidth: 2,
    borderColor: '#ffc950',
    ...(Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none', cursor: 'pointer' } as object) : {}),
  },
  down: { backgroundColor: '#ffc950', transform: [{ scale: 0.94 }] },
  text: { color: '#ffc950', fontFamily: 'Lilita', fontSize: 17 },
  key: { color: '#fff8df', fontSize: 10, fontWeight: '700' },
});
