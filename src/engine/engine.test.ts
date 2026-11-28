import { describe, expect, it } from 'vitest';
import { cardId, deal, makeRng, newDeck, shuffle } from './cards';
import { ALL_CONTRACTS, contractFromRank, contractRank, contractValue } from './contracts';
import { legalPlays, trickWinner } from './tricks';

const c = (suit: 'C' | 'S' | 'D' | 'H', rank: 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14) => ({ suit, rank });

describe('cards', () => {
  it('has 32 unique cards and deals 10/10/10 + 2', () => {
    const deck = shuffle(newDeck(), makeRng(1));
    expect(new Set(deck.map(cardId)).size).toBe(32);
    const d = deal(deck);
    expect(d.hands.map((h) => h.length)).toEqual([10, 10, 10]);
    expect(d.talon.length).toBe(2);
    expect(new Set([...d.hands.flat(), ...d.talon].map(cardId)).size).toBe(32);
  });
});

describe('contracts', () => {
  it('ladder is ordered and round-trips', () => {
    expect(ALL_CONTRACTS.length).toBe(25);
    ALL_CONTRACTS.forEach((k, i) => expect(contractRank(k)).toBe(i));
    expect(contractFromRank(24)).toEqual({ tricks: 10, trump: 'N' });
  });
  it('values match table', () => {
    expect(contractValue({ tricks: 6, trump: 'H' })).toBe(5);
    expect(contractValue({ tricks: 7, trump: 'N' })).toBe(8);
    expect(contractValue({ tricks: 9, trump: 'N' })).toBe(10);
  });
});

describe('tricks', () => {
  it('must follow suit, then trump, then anything', () => {
    const hand = [c('H', 9), c('S', 10), c('D', 7)];
    expect(legalPlays(hand, [c('H', 14)], 'S')).toEqual([c('H', 9)]);
    expect(legalPlays(hand, [c('C', 14)], 'S')).toEqual([c('S', 10)]);
    expect(legalPlays(hand, [c('C', 14)], 'N')).toEqual(hand);
    expect(legalPlays(hand, [], 'S')).toEqual(hand);
  });
  it('highest trump wins, else highest of led suit', () => {
    expect(trickWinner([c('H', 14), c('S', 7), c('H', 13)], 'S')).toBe(1);
    expect(trickWinner([c('H', 10), c('D', 14), c('H', 12)], 'S')).toBe(2);
    expect(trickWinner([c('H', 10), c('S', 14), c('H', 9)], 'N')).toBe(0);
  });
});
