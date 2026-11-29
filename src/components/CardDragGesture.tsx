import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { PanResponder, Platform, View } from 'react-native';
export type CardDragPoint = { x: number; y: number };

const DRAG_DISTANCE = 8;

export function CardDragGesture({ enabled, onTap, onDrag, onEnd, onNudge, children }: {
  enabled: boolean;
  onTap: () => void;
  onDrag: (point: CardDragPoint, start: CardDragPoint) => void;
  onEnd: (point?: CardDragPoint) => void;
  onNudge?: (direction: -1 | 1) => void;
  children: ReactNode;
}) {
  const host = useRef<ComponentRef<typeof View>>(null);
  const live = useRef({ enabled, onTap, onDrag, onEnd, onNudge });
  live.current = { enabled, onTap, onDrag, onEnd, onNudge };
  const nativeDrag = useRef(false);
  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponderCapture: () => live.current.enabled,
    onPanResponderGrant: () => { nativeDrag.current = false; },
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderMove: (_, gesture) => {
      if (!live.current.enabled) return;
      if (!nativeDrag.current && Math.hypot(gesture.dx, gesture.dy) < DRAG_DISTANCE) return;
      nativeDrag.current = true;
      live.current.onDrag({ x: gesture.moveX, y: gesture.moveY }, { x: gesture.x0, y: gesture.y0 });
    },
    onPanResponderRelease: (event) => {
      const wasDragging = nativeDrag.current;
      nativeDrag.current = false;
      if (wasDragging) {
        const { pageX, pageY } = event.nativeEvent;
        live.current.onEnd(live.current.enabled ? { x: pageX, y: pageY } : undefined);
      } else if (live.current.enabled) live.current.onTap();
    },
    onPanResponderTerminate: () => {
      if (nativeDrag.current) live.current.onEnd();
      nativeDrag.current = false;
    },
  })).current;

  useEffect(() => {
    if (!enabled || Platform.OS !== 'web' || !host.current) return;
    const card = host.current as unknown as HTMLElement;
    let pointer: { id: number; x: number; y: number; dragged: boolean } | undefined;
    let suppressClick = false;

    function end(point?: CardDragPoint) {
      const dragged = pointer?.dragged;
      pointer = undefined;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', cancel);
      if (dragged) live.current.onEnd(point);
    }

    function down(event: PointerEvent) {
      if (event.button !== 0 || !event.isPrimary || pointer) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dragged: false };
      suppressClick = false;
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', cancel);
      window.addEventListener('blur', cancel);
    }

    function move(event: PointerEvent) {
      if (!pointer || pointer.id !== event.pointerId || !live.current.enabled) return;
      if (!pointer.dragged && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) < DRAG_DISTANCE) return;
      pointer.dragged = true;
      live.current.onDrag({ x: event.clientX, y: event.clientY }, { x: pointer.x, y: pointer.y });
    }

    function up(event: PointerEvent) {
      if (pointer?.id !== event.pointerId) return;
      suppressClick = pointer.dragged;
      end(live.current.enabled ? { x: event.clientX, y: event.clientY } : undefined);
    }

    function cancel() {
      end();
    }

    function click(event: MouseEvent) {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }

    function keydown(event: KeyboardEvent) {
      if (!live.current.onNudge || !event.altKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      live.current.onNudge(event.key === 'ArrowLeft' ? -1 : 1);
    }

    card.addEventListener('pointerdown', down);
    card.addEventListener('click', click, true);
    card.addEventListener('keydown', keydown);
    return () => {
      card.removeEventListener('pointerdown', down);
      card.removeEventListener('click', click, true);
      card.removeEventListener('keydown', keydown);
      end();
    };
  }, [enabled]);

  return <View ref={host} collapsable={false} {...(Platform.OS === 'web' ? {} : responder.panHandlers)}
    style={Platform.OS === 'web' && enabled ? { touchAction: 'none', userSelect: 'none' } as object : undefined}>
    {children}
  </View>;
}
