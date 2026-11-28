import { describe, expect, it } from 'vitest';
import { applyAction, legalActions, newGame, type GameState } from '../engine/game';
import { chooseAction, type Level } from './index';

/** Play `hands` hands with the given level per seat; returns final state and stats. */
export function simulate(levels: Level[], hands: number) {
  let s: GameState = newGame();
  let played = 0;
  let allPass = 0;
  let contracts = 0;
  let guard = 0;
  while (played < hands && s.phase !== 'gameOver' && guard++ < 20000) {
    if (s.phase === 'handOver') {
      if (s.hand.allPass) allPass++;
      else contracts++;
      played++;
      s = applyAction(s, { type: 'nextHand' });
      continue;
    }
    const seat = s.phase === 'play' ? controllerSeat(s) : s.hand.turn;
    const a = chooseAction(s, levels[seat]);
    // action must be legal
    if (s.phase === 'bidding' || s.phase === 'play' || s.phase === 'defence') {
      const key = JSON.stringify(a);
      expect(legalActions(s).some((x) => JSON.stringify(x) === key)).toBe(true);
    }
    s = applyAction(s, a);
  }
  return { s, played, allPass, contracts };
}

import { controller } from '../engine/game';
const controllerSeat = controller;

describe('AI', () => {
  it('plays legal full hands at every level and stays zero-sum', () => {
    const r = simulate(['easy', 'medium', 'hard'], 6);
    expect(r.s.ledger.pts.reduce((a, b) => a + b, 0)).toBe(0);
    expect(r.played).toBeGreaterThan(0);
  }, 120000);
});

describe.skipIf(!import.meta.env.VITE_BENCH)('benchmark', () => {
  it('hard/medium vs easy', () => {
    const n = Number(import.meta.env.VITE_BENCH);
    const r = simulate(['hard', 'easy', 'easy'], n);
    console.log(JSON.stringify({played: r.played, allPass: r.allPass, contracts: r.contracts, pts: r.s.ledger.pts, kasa: r.s.ledger.kasa}));
  }, 1_800_000);
});
