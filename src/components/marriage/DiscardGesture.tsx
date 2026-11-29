import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { PanResponder, Platform, View } from 'react-native';
import type { DiscardSpot } from '@/src/games/marriage/discardLayout';

export function DiscardGesture({ enabled, onTap, onRelease, children }: {
  enabled: boolean;
  onTap: () => void;
  onRelease: (point: DiscardSpot) => void;
  children: ReactNode;
}) {
  const host = useRef<ComponentRef<typeof View>>(null);
  const live = useRef({ enabled, onTap, onRelease });
  live.current = { enabled, onTap, onRelease };
  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponderCapture: () => live.current.enabled,
    onPanResponderTerminationRequest: () => false,
    onPanResponderRelease: (event, gesture) => {
      if (!live.current.enabled) return;
      if (gesture.dy < -9) {
        live.current.onRelease({ x: event.nativeEvent.pageX, y: event.nativeEvent.pageY });
      } else if (Math.hypot(gesture.dx, gesture.dy) < 9) {
        live.current.onTap();
      }
    },
  })).current;

  useEffect(() => {
    if (!enabled || Platform.OS !== 'web' || !host.current) return;
    const card = host.current as unknown as HTMLElement;
    let pointer: { id: number; y: number; dragged: boolean } | undefined;
    let suppressClick = false;

    function down(event: PointerEvent) {
      if (event.button !== 0) return;
      pointer = { id: event.pointerId, y: event.pageY, dragged: false };
      suppressClick = false;
    }

    function move(event: PointerEvent) {
      if (pointer?.id === event.pointerId && event.pageY < pointer.y - 9) pointer.dragged = true;
    }

    function up(event: PointerEvent) {
      if (pointer?.id !== event.pointerId) return;
      const dragged = pointer.dragged;
      pointer = undefined;
      if (!dragged || !live.current.enabled) return;
      suppressClick = true;
      live.current.onRelease({ x: event.pageX, y: event.pageY });
    }

    function cancel() {
      pointer = undefined;
    }

    function click(event: MouseEvent) {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }

    card.addEventListener('pointerdown', down);
    card.addEventListener('click', click, true);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      card.removeEventListener('pointerdown', down);
      card.removeEventListener('click', click, true);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
  }, [enabled]);

  return <View ref={host} collapsable={false} {...(Platform.OS === 'web' ? {} : responder.panHandlers)}
    style={Platform.OS === 'web' && enabled ? { touchAction: 'none', userSelect: 'none' } as object : undefined}>
    {children}
  </View>;
}
