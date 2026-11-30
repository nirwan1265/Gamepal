import { useCallback, useRef, useState, type RefObject } from 'react';
import { Animated } from 'react-native';

import { contains, type Bounds } from '@/src/games/handLayout';
import type { CardDragPoint } from './CardDragGesture';
import { measureAnchor, type CardAnchor } from './CardTransfer';

type Drag<Source> = { source: Source; turn: object; point: CardDragPoint; root?: Bounds; ending?: boolean };

export function useTableDrag<Source>(turn: object | undefined, getRoot: () => CardAnchor | undefined,
  target: RefObject<CardAnchor | null>, size: { width: number; height: number }) {
  const [source, setSource] = useState<Source>();
  const [position] = useState(() => new Animated.ValueXY());
  const active = useRef<Drag<Source> | undefined>(undefined);
  const liveTurn = useRef(turn);
  liveTurn.current = turn;

  const cancel = useCallback(() => {
    if (!active.current) return;
    active.current = undefined;
    setSource(undefined);
  }, []);

  function positionPreview(drag: Drag<Source>) {
    if (!drag.root) return;
    position.setValue({
      x: drag.point.x - drag.root.x - size.width / 2,
      y: drag.point.y - drag.root.y - size.height / 2,
    });
  }

  function move(source: Source, point: CardDragPoint) {
    if (!turn) return;
    const current = active.current;
    if (current && !current.ending) {
      if (current.source !== source) return;
      current.point = point;
      positionPreview(current);
      return;
    }
    const started: Drag<Source> = { turn, source, point };
    active.current = started;
    void measureAnchor(getRoot()).then(root => {
      if (active.current !== started || started.ending || !root) return;
      started.root = root;
      positionPreview(started);
      setSource(source);
    });
  }

  async function drop(source: Source, point?: CardDragPoint,
    measureTarget = () => measureAnchor(target.current ?? undefined)) {
    const current = active.current;
    if (!current || current.source !== source || current.ending) return;
    if (!point) { cancel(); return; }
    current.ending = true;
    const bounds = await measureTarget();
    if (active.current !== current) return;
    cancel();
    if (liveTurn.current === current.turn && bounds && contains(bounds, point)) return { point, bounds };
  }

  return { source, position, move, drop, cancel };
}
