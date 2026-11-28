import { useRef } from 'react';
import { PanResponder, Platform, StyleSheet, View } from 'react-native';
import { backwardPower, baselineOffset, localPoint, strikerDragMode, type Point } from '@/src/games/carrom/controls';

type Props = {
  side: number;
  position: Point;
  angle: number;
  disabled: boolean;
  onPlace: (offset: number) => void;
  onAim: (angle: number) => void;
  onPower: (power: number) => void;
  onShoot: (power: number) => void;
  onDragging: (active: boolean) => void;
};

type Gesture = {
  start: Point;
  mode: 'striker' | 'place' | 'aim' | 'pull';
  angle: number;
  power: number;
  width: number;
};

export function CarromBoardControls(props: Props) {
  const live = useRef(props);
  live.current = props;
  const layoutWidth = useRef(0);
  const gesture = useRef<Gesture | null>(null);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => !live.current.disabled,
    onStartShouldSetPanResponderCapture: () => !live.current.disabled,
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderGrant: event => {
      // Web can resize the board before React Native Web reports onLayout.
      const width = Platform.OS === 'web'
        ? (event.currentTarget as unknown as HTMLElement).getBoundingClientRect().width
        : layoutWidth.current;
      if (width <= 0) return;

      const { position, side, angle, onPlace, onAim, onPower, onDragging } = live.current;
      const point: Point = [event.nativeEvent.locationX / width * 1000, event.nativeEvent.locationY / width * 1000];
      const distanceToStriker = Math.hypot(point[0] - position[0], point[1] - position[1]) * width / 1000;
      const [, localY] = localPoint(point, side);
      const mode = distanceToStriker <= 26 ? 'striker' : Math.abs(localY - 850) < 60 ? 'place' : 'aim';

      gesture.current = { start: point, mode, angle, power: 0, width };
      onPower(0);
      onDragging(true);
      if (mode === 'place') onPlace(baselineOffset(point, side));
      if (mode === 'aim') onAim(Math.atan2(point[1] - position[1], point[0] - position[0]));
    },
    onPanResponderMove: (_, { dx, dy }) => {
      const { disabled, side, position, onPlace, onAim, onPower } = live.current;
      const active = gesture.current;
      if (!active || disabled) return;

      if (active.mode === 'striker') {
        const mode = strikerDragMode(dx, dy, side);
        if (!mode) return;
        active.mode = mode;
      }
      if (active.mode === 'pull') {
        active.power = backwardPower(dx, dy, active.angle);
        onPower(active.power);
        return;
      }

      const point: Point = [
        active.start[0] + dx / active.width * 1000,
        active.start[1] + dy / active.width * 1000,
      ];
      if (active.mode === 'place') onPlace(baselineOffset(point, side));
      else onAim(Math.atan2(point[1] - position[1], point[0] - position[0]));
    },
    onPanResponderRelease: () => {
      const { disabled, onDragging, onShoot, onPower } = live.current;
      const active = gesture.current;
      gesture.current = null;
      onDragging(false);
      if (!disabled && active?.mode === 'pull' && active.power >= .02) onShoot(active.power);
      else onPower(0);
    },
    onPanResponderTerminate: () => {
      gesture.current = null;
      live.current.onPower(0);
      live.current.onDragging(false);
    },
  })).current;

  return <View
    {...pan.panHandlers}
    onLayout={event => { layoutWidth.current = event.nativeEvent.layout.width; }}
    accessibilityLabel="Drag striker along the baseline to position. Tap board to aim. Pull striker backward and release to shoot."
    style={[StyleSheet.absoluteFill, Platform.OS === 'web' && { touchAction: 'none', userSelect: 'none' } as object]}
  />;
}
