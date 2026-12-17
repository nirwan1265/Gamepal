import type { MarriageCard } from './marriage/deck';
import type { FlashCard } from './flash/engine';

export type PlayedTrickCard = { playerId: number; card: FlashCard };

export type CardFlight = {
  from: string;
  to: string;
  card?: MarriageCard;
  spreadX?: number;
  spreadY?: number;
  endScale?: number;
  fromPoint?: { x: number; y: number };
};

export type CardMotion = {
  label: string;
  flights: CardFlight[];
  flightGroupSize?: number;
};

export const handCardAnchor = (id: string) => `hand:${id}`;
