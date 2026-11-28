import { describe, expect, it } from 'vitest';
import { makeRng } from './cards';
import { applyAction, controller, legalActions, newGame, type GameState } from './game';
import { cloneLedger, scoreAllPass, scoreContract } from './scoring';

const ledger = (kasa = [40, 40, 40]) => ({ kasa: kasa.slice(), pts: [0, 0, 0] });

describe('scoring', () => {
  const c6h = { tricks: 6 as const, trump: 'H' as const }; // value 5
  it('both defenders pass: buyer drops kasa, no money', () => {
    const o = scoreContract(ledger(), 0, c6h, 1, [], [0, 0, 0]);
    expect(o.ledger.kasa).toEqual([35, 40, 40]);
    expect(o.ledger.pts).toEqual([0, 0, 0]);
  });
  it('made contract pays defenders per trick', () => {
    const o = scoreContract(ledger(), 0, c6h, 1, [1, 2], [6, 2, 2]);
    expect(o.ledger.kasa[0]).toBe(35);
    expect(o.ledger.pts).toEqual([-20, 10, 10]);
  });
  it('one down (μέσα) raises kasa', () => {
    const o = scoreContract(ledger(), 0, c6h, 1, [1, 2], [5, 3, 2]);
    expect(o.made).toBe(false);
    expect(o.ledger.kasa[0]).toBe(45);
    expect(o.ledger.pts).toEqual([-25, 15, 10]);
  });
  it('two down doubles', () => {
    const o = scoreContract(ledger(), 0, c6h, 1, [1, 2], [4, 3, 3]);
    expect(o.ledger.kasa[0]).toBe(50);
    expect(o.ledger.pts[0]).toBe(-(3 * 5 * 2) * 2);
  });
  it('defender short of quota pays buyer', () => {
    // 6♣ value 2; defender 2 took 1 (quota 2) -> pays 20 - 2 = 18
    const o = scoreContract(ledger(), 0, { tricks: 6, trump: 'C' }, 1, [1, 2], [6, 3, 1]);
    expect(o.ledger.pts).toEqual([-6 + 18, 6, -18]);
  });
  it('γλύφω: buyer at zero licks largest kasa', () => {
    const o = scoreContract(ledger([0, 12, 6]), 0, { tricks: 6, trump: 'D' }, 1, [], [0, 0, 0]);
    expect(o.ledger.kasa).toEqual([0, 8, 6]);
    expect(o.ledger.pts).toEqual([40, -40, 0]);
  });
  it('all pass', () => {
    const l = scoreAllPass(ledger(), [0, 4, 6], 1);
    expect(l.kasa).toEqual([39, 44, 46]);
    expect(cloneLedger(l)).toEqual(l);
  });
});

function playRandomHands(seed: number, hands: number): GameState {
  const rng = makeRng(seed);
  let s = newGame(undefined, rng);
  let done = 0;
  let guard = 0;
  while (done < hands && s.phase !== 'gameOver' && guard++ < 100000) {
    if (s.phase === 'handOver') {
      done++;
      s = applyAction(s, { type: 'nextHand', rng });
      continue;
    }
    if (s.phase === 'discard') {
      const h = s.hand;
      const hand = h.hands[h.buyer!];
      s = applyAction(s, { type: 'discard', cards: [hand[0], hand[1]], contract: h.contract! });
      continue;
    }
    const acts = legalActions(s);
    // bias bidding toward passing so hands finish quickly but all paths are exercised
    const pick =
      s.phase === 'bidding' && rng() < 0.6
        ? acts[acts.length - 1]
        : acts[Math.floor(rng() * acts.length)];
    expect([0, 1, 2]).toContain(controller(s));
    s = applyAction(s, pick);
    // a defender who passed stays out of play: cards untouched, no tricks, trick never has 3 cards
    const h = s.hand;
    if (s.phase === 'play' && h.buyer !== null && !h.allPass) {
      for (const p of [0, 1, 2]) {
        if (p !== h.buyer && h.defence[p] === false) {
          expect(h.hands[p].length).toBe(10);
          expect(h.tricksWon[p]).toBe(0);
          expect(h.trick.length).toBeLessThanOrEqual(1);
          expect(h.turn).not.toBe(p);
        }
      }
    }
  }
  return s;
}

describe('full hands', () => {
  it('random games terminate and stay zero-sum', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = playRandomHands(seed, 30);
      expect(s.ledger.pts.reduce((a, b) => a + b, 0)).toBe(0);
      expect(s.ledger.kasa.every((k) => k >= 0)).toBe(true);
    }
  });
});
