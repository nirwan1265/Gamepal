import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, ScrollView } from 'react-native';
import { measureAnchor, type CardAnchor } from '../CardTransfer';
import type { MarriageCard } from '@/src/games/marriage/deck';
import type { DiscardSpot as Point } from '@/src/games/marriage/discardLayout';
import { edgeScroll } from '@/src/games/marriage/dragLayout';
import type { Bounds } from '@/src/games/handLayout';

export type CardDragSource =
  | { pile?: undefined; card: MarriageCard; cards?: MarriageCard[]; groupIndex?: number }
  | { pile: 'stock' }
  | { pile: 'discard'; card: MarriageCard };
type Drag = { source: CardDragSource; point: Point; root?: Bounds };

export function useMarriageDrag(anchors: Map<string, CardAnchor>, cardSize: { width: number; height: number }) {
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
    if (drag.root) position.setValue({ x: drag.point.x - drag.root.x - cardSize.width / 2, y: drag.point.y - drag.root.y - cardSize.height / 2 });
  }

  function move(card: CardDragSource, point: Point) {
    const existing = active.current;
    if (existing) {
      if (existing.source.pile !== card.pile || (!existing.source.pile && !card.pile && existing.source.card.id !== card.card.id)) return;
      existing.point = point;
      moveGhost(existing);
      return;
    }
    const drag: Drag = { source: card, point };
    version.current += 1;
    active.current = drag;
    void Promise.all(['table', 'scroll-area', 'final-strip', 'groups-tray-body'].map(key => measureAnchor(anchors.get(key)))).then(([root, viewport, strip, tray]) => {
      if (active.current !== drag) return;
      drag.root = root;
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
        if (strip && tray && drag.point.y >= Math.max(strip.y, tray.y) && drag.point.y <= Math.min(strip.y + strip.h, tray.y + tray.h)) {
          const nextX = Math.max(0, Math.min(offsets.contentWidth - strip.w, offsets.x + edgeScroll(drag.point.x, strip.x, strip.w)));
          if (Math.abs(nextX - offsets.x) > 0.5) {
            offsets.x = nextX;
            horizontal.current?.scrollTo({ x: nextX, animated: false });
          }
        }
        frame.current = requestAnimationFrame(scrollNearEdge);
      }
      frame.current = requestAnimationFrame(scrollNearEdge);
    });
  }

  return { source, position, vertical, horizontal, scroll, version, move, stop };
}
