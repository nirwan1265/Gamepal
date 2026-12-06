import { describe, expect, it } from 'vitest';

import type { MarriageCard, MarriageRank, MarriageSuit } from './deck';
import { createRound, playMarriage, type OpeningGroup } from './engine';
import { DUBLI_WIN_BONUS, scoreMaal, scoreMaalBreakdown, scorePlayerMaal, settleRound } from './scoring';

function card(rank: MarriageRank, suit: MarriageSuit, deck: 1 | 2 | 3 = 1): MarriageCard {
  return { id: `${deck}-${suit}-${rank}`, rank, suit, deck };
}

describe('scoreMaal', () => {
  const tiplu = card('A', 'hearts');

  it('scores single maal and a marriage using Pagat values', () => {
    expect(scoreMaal([card('A', 'hearts', 2)], tiplu)).toBe(3);
    expect(scoreMaal([card('K', 'hearts'), card('A', 'hearts', 2), card('2', 'hearts')], tiplu)).toBe(10);
  });

  it('scores a double marriage as 30', () => {
    expect(scoreMaal([
      card('K', 'hearts', 1), card('K', 'hearts', 2),
      card('A', 'hearts', 2), card('A', 'hearts', 3),
      card('2', 'hearts', 1), card('2', 'hearts', 2),
    ], tiplu)).toBe(30);
  });

  it('scores duplicate alters and opening tunnellas', () => {
    const alters = [card('A', 'diamonds', 1), card('A', 'diamonds', 2), card('A', 'diamonds', 3)];
    expect(scoreMaalBreakdown(alters, tiplu, 1).total).toBe(30);
    expect(scoreMaalBreakdown([], tiplu, 2).total).toBe(15);
    expect(scoreMaalBreakdown([], tiplu, 3).total).toBe(25);
  });
});

describe('Opening Marriage', () => {
  const tiplu = card('8', 'clubs', 3);
  const run = [card('7', 'clubs'), card('8', 'clubs'), card('9', 'clubs')];
  const opening: OpeningGroup = { cards: run, kind: 'pure-sequence', isInitialTunnella: false };
  const player = { ...createRound(['A', 'B'], () => 0).players[0], hand: [], hasSeenMaal: true };

  it('scores one natural run in a starting group as 15, with no points for the same individual cards', () => {
    const cards = [card('10', 'clubs'), run[2], run[1], run[0]];
    expect(scorePlayerMaal({ ...player, openingGroups: [{ ...opening, cards }] }, tiplu)).toEqual({
      total: 15, items: [{ key: 'opening-marriage', label: 'Opening Marriage', count: 1, points: 15 }],
    });
  });

  it('scores later and split runs as 10 and rejects an off-suit replacement', () => {
    const finalGroups = [{ cards: run, kind: 'pure-sequence' as const }];
    expect(scorePlayerMaal({ ...player, finalGroups }, tiplu).total).toBe(10);
    const cards = [card('5', 'clubs'), card('6', 'clubs'), run[0]];
    expect(scorePlayerMaal({ ...player, hand: run.slice(1), openingGroups: [{ ...opening, cards }] }, tiplu).total).toBe(10);
    expect(scoreMaal([run[0], card('8', 'hearts'), run[2]], tiplu)).toBe(4);
  });

  it('scores each copy once when there are two Marriages', () => {
    const second = (['7', '8', '9'] as const).map(rank => card(rank, 'clubs', 2));
    expect(scorePlayerMaal({ ...player, openingGroups: [opening, { ...opening, cards: second }] }, tiplu).total).toBe(35);
    expect(scorePlayerMaal({ ...player, openingGroups: [opening], hand: second }, tiplu)).toMatchObject({
      total: 25, items: [{ points: 15 }, { points: 10 }],
    });
  });

  it('keeps a run shown after switching back from Dubli at the later value', () => {
    const round = createRound(['A', 'B'], () => 0);
    const before = { ...round, maalCard: tiplu, players: [{ ...player, hand: run, dubli: true }, round.players[1]] };
    const switched = playMarriage(before, { type: 'toggle-dubli' });
    const grouped = playMarriage(switched, { type: 'group', ids: run.map(card => card.id) });
    expect(scorePlayerMaal(grouped.players[0], tiplu).total).toBe(10);
  });
});

describe('settleRound', () => {
  it('creates a zero-sum play-money settlement', () => {
    const rows = settleRound([
      { id: 0, name: 'Winner', balance: 1000, hasSeenMaal: true, maalPoints: 10, breakdown: [] },
      { id: 1, name: 'Seen', balance: 1000, hasSeenMaal: true, maalPoints: 2, breakdown: [] },
      { id: 2, name: 'Unseen', balance: 1000, hasSeenMaal: false, maalPoints: 0, breakdown: [] },
    ], 0, 2);

    expect(rows.map((row) => row.change)).toEqual([62, -18, -44]);
    expect(rows.reduce((total, row) => total + row.change, 0)).toBe(0);
  });

  it('shows each part of the reported four-seat Dubli result before converting points to money', () => {
    const players = [7, 5, 0, 0].map((maalPoints, id) => ({
      id, maalPoints, name: `Player ${id + 1}`, balance: 1000, hasSeenMaal: id < 2, breakdown: [],
    }));
    const rows = settleRound(players, 0, 1, DUBLI_WIN_BONUS);
    expect(rows.map(row => [row.maalExchangePoints, row.winPoints, row.dubliPoints, row.change])).toEqual([
      [16, 23, 15, 54], [8, -3, -5, 0], [-12, -10, -5, -27], [-12, -10, -5, -27],
    ]);
    expect(settleRound(players, 0, 1).map(row => row.change)).toEqual([39, 5, -22, -22]);
    expect(settleRound(players, 0, 0.25, DUBLI_WIN_BONUS).map(row => row.change)).toEqual([13.5, 0, -6.75, -6.75]);
  });
});
