import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { PanResponder, Platform, View, type StyleProp, type ViewStyle } from 'react-native';
export type CardDragPoint = { x: number; y: number };

const DRAG_DISTANCE = 8;

export function CardDragGesture({ enabled, vertical, onTap, onPointerTap, onDrag, onEnd, onNudge, onContact, style, children }: {
  enabled: boolean;
  vertical?: boolean;
  onTap: () => void;
  onPointerTap?: () => void;
  onDrag: (point: CardDragPoint, start: CardDragPoint) => void;
  onEnd: (point?: CardDragPoint) => void;
  onNudge?: (direction: -1 | 1) => void;
  onContact?: (active: boolean, start?: CardDragPoint) => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const host = useRef<ComponentRef<typeof View>>(null);
  const live = useRef({ enabled, vertical, onTap, onPointerTap, onDrag, onEnd, onNudge, onContact });
  live.current = { enabled, vertical, onTap, onPointerTap, onDrag, onEnd, onNudge, onContact };
  const nativeDrag = useRef(false);
  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponderCapture: () => live.current.enabled && !live.current.vertical,
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
      !!live.current.vertical && live.current.enabled && Math.abs(dy) >= DRAG_DISTANCE && Math.abs(dy) > Math.abs(dx),
    onPanResponderGrant: (_, gesture) => {
      live.current.onContact?.(true, { x: gesture.x0, y: gesture.y0 });
      nativeDrag.current = !!live.current.vertical;
      if (nativeDrag.current) {
        const point = { x: gesture.x0, y: gesture.y0 };
        live.current.onDrag(point, point);
      }
    },
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderMove: (_, gesture) => {
      if (!live.current.enabled) return;
      if (!nativeDrag.current && Math.hypot(gesture.dx, gesture.dy) < DRAG_DISTANCE) return;
      nativeDrag.current = true;
      live.current.onDrag({ x: gesture.moveX, y: gesture.moveY }, { x: gesture.x0, y: gesture.y0 });
    },
    onPanResponderRelease: (event) => {
      live.current.onContact?.(false);
      const wasDragging = nativeDrag.current;
      nativeDrag.current = false;
      if (wasDragging) {
        const { pageX, pageY } = event.nativeEvent;
        live.current.onEnd(live.current.enabled ? { x: pageX, y: pageY } : undefined);
      } else if (live.current.enabled) (live.current.onPointerTap ?? live.current.onTap)();
    },
    onPanResponderTerminate: () => {
      live.current.onContact?.(false);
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
      if (pointer) live.current.onContact?.(false);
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
      live.current.onContact?.(true, { x: pointer.x, y: pointer.y });
      suppressClick = false;
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', cancel);
      window.addEventListener('blur', cancel);
    }

    function move(event: PointerEvent) {
      if (!pointer || pointer.id !== event.pointerId || !live.current.enabled) return;
      if (!pointer.dragged) {
        const dx = event.clientX - pointer.x;
        const dy = event.clientY - pointer.y;
        if (Math.hypot(dx, dy) < DRAG_DISTANCE) return;
        if (live.current.vertical && event.pointerType === 'touch' && Math.abs(dx) >= Math.abs(dy)) {
          suppressClick = true;
          end();
          return;
        }
      }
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
      // Leave keyboard and assistive activations to the child control.
      if (event.detail === 0) return;
      const tap = !suppressClick && live.current.enabled ? live.current.onPointerTap : undefined;
      if (!suppressClick && !tap) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
      tap?.();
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
    style={[style, Platform.OS === 'web' && enabled ? { touchAction: vertical ? 'pan-x' : 'none', userSelect: 'none' } as object : undefined]}>
    {children}
  </View>;
}
