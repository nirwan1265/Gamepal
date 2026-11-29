import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, ScrollView } from 'react-native';
import { measureAnchor, type CardAnchor } from '../CardTransfer';
import type { MarriageCard } from '@/src/games/marriage/deck';
import type { DiscardSpot as Point } from '@/src/games/marriage/discardLayout';
import { contains, edgeScroll, type Bounds } from '@/src/games/marriage/dragLayout';

export type CardDragSource = { card: MarriageCard; cards?: MarriageCard[]; groupIndex?: number };
type Drag = { source: CardDragSource; point: Point; root?: Bounds; viewport?: Bounds; strip?: Bounds; initialY: number };

export function useMarriageDrag(anchors: Map<string, CardAnchor>) {
  const [source, setSource] = useState<CardDragSource>();
  const [position] = useState(() => new Animated.ValueXY());
  const vertical = useRef<ComponentRef<typeof ScrollView>>(null);
  const horizontal = useRef<ComponentRef<typeof ScrollView>>(null);
  const scroll = useRef({ x: 0, y: 0, contentWidth: 0, contentHeight: 0 });
  const version = useRef(0);
  const active = useRef<Drag | undefined>(undefined);
  const frame = useRef<number | undefined>(undefined);

  const stop = useCallback(() => {
    version.current += 1;
    const dragged = active.current?.source;
    active.current = undefined;
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    frame.current = undefined;
    if (dragged) setSource(undefined);
    return dragged;
  }, []);

  useEffect(() => () => {
    active.current = undefined;
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
  }, []);

  function moveGhost(drag: Drag) {
    if (drag.root) position.setValue({ x: drag.point.x - drag.root.x - 25, y: drag.point.y - drag.root.y - 35 });
  }

  function move(card: CardDragSource, point: Point) {
    const existing = active.current;
    if (existing) {
      if (existing.source.card.id !== card.card.id) return;
      existing.point = point;
      moveGhost(existing);
      return;
    }
    const drag: Drag = { source: card, point, initialY: scroll.current.y };
    version.current += 1;
    active.current = drag;
    void Promise.all(['table', 'scroll-area', 'final-strip'].map(key => measureAnchor(anchors.get(key)))).then(([root, viewport, strip]) => {
      if (active.current !== drag) return;
      Object.assign(drag, { root, viewport, strip });
      moveGhost(drag);
      setSource(card);

      function scrollNearEdge() {
        if (active.current !== drag) return;
        const offsets = scroll.current;
        if (viewport && drag.point.x >= viewport.x && drag.point.x <= viewport.x + viewport.w) {
          const nextY = Math.max(0, Math.min(offsets.contentHeight - viewport.h, offsets.y + edgeScroll(drag.point.y, viewport.y, viewport.h)));
          if (Math.abs(nextY - offsets.y) > 0.5) {
            offsets.y = nextY;
            vertical.current?.scrollTo({ y: nextY, animated: false });
          }
        }
        if (strip && contains(viewport, drag.point)) {
          const currentStripY = strip.y - (offsets.y - drag.initialY);
          if (drag.point.y >= currentStripY && drag.point.y <= currentStripY + strip.h) {
            const nextX = Math.max(0, Math.min(offsets.contentWidth - strip.w, offsets.x + edgeScroll(drag.point.x, strip.x, strip.w)));
            if (Math.abs(nextX - offsets.x) > 0.5) {
              offsets.x = nextX;
              horizontal.current?.scrollTo({ x: nextX, animated: false });
            }
          }
        }
        frame.current = requestAnimationFrame(scrollNearEdge);
      }
      frame.current = requestAnimationFrame(scrollNearEdge);
    });
  }

  return { source, position, vertical, horizontal, scroll, version, move, stop };
}
