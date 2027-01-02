// Where things are on the screen, so that the tutorial can put a ring round them. Any view can
// be a target: give it `ref={target('name')}`. Nothing is measured unless a step asks for it.
import type { View } from 'react-native';
import type { ComponentRef } from 'react';

type Node = ComponentRef<typeof View>;
const nodes = new Map<string, Node>();
const refs = new Map<string, (node: Node | null) => void>();
/** The same function each time for the same name, so that React does not attach it again. */
export function target(name?: string) {
  if (!name) return undefined;
  let ref = refs.get(name);
  if (!ref) {
    let mine: Node | null = null;
    ref = (node) => {
      if (node) nodes.set(name, node);
      else if (nodes.get(name) === mine) nodes.delete(name);
      mine = node;
    };
    refs.set(name, ref);
  }
  return ref;
}
export type Box = { x: number; y: number; width: number; height: number };
export function measure(name: string, done: (box?: Box) => void) {
  // 'a|b' is a, or b while a is not on the screen.
  const node = name.split('|').map((n) => nodes.get(n)).find(Boolean);
  if (!node) return done();
  node.measureInWindow((x, y, width, height) => done(width && height && Number.isFinite(x) ? { x, y, width, height } : undefined));
}
