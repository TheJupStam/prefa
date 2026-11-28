import { describe, expect, it } from 'vitest';
import { makeRng } from '../engine/cards';
import { ALL_OPPONENT_NAMES, MAX_NAME, cleanName, randomOpponents } from './players';

describe('players', () => {
  it('always returns two different opponents from the pool', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const [a, b] = randomOpponents(makeRng(seed));
      expect(a.name).not.toBe(b.name);
      expect(ALL_OPPONENT_NAMES).toContain(a.name);
      expect(ALL_OPPONENT_NAMES).toContain(b.name);
      expect(a.avatar).not.toBe(b.avatar);
    }
  });
  it('cleans and limits names', () => {
    expect(cleanName('  Γιώργος   Κ  ')).toBe('Γιώργος Κ');
    expect(cleanName('x'.repeat(40)).length).toBe(MAX_NAME);
  });
});
