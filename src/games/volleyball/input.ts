import type { Action } from './engine';

export const bindings: Record<string, Action | 'left' | 'right' | 'up' | 'down'> = {
  KeyA: 'dive',
  ArrowLeft: 'left',
  KeyD: 'spike',
  ArrowRight: 'right',
  KeyW: 'jump',
  ArrowUp: 'up',
  KeyS: 'pass',
  ArrowDown: 'down',
  KeyJ: 'pass',
  KeyK: 'jump',
  Space: 'jump',
  KeyL: 'spike',
  KeyI: 'dive',
};
