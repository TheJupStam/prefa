import type { Suit } from './cards';

export type Trump = Suit | 'N'; // N = άχρωμα (no trump)
export const TRUMP_ORDER: Trump[] = ['S', 'C', 'D', 'H', 'N']; // ♠ < ♣ < ♦ < ♥ < NT

export interface Contract {
  tricks: 6 | 7 | 8 | 9 | 10;
  trump: Trump;
}

// rows: tricks 6..10 ; columns: S C D H N (by ladder position) (see documentation/RULES.md)
const VALUES: Record<number, number[]> = {
  6: [2, 3, 4, 5, 6],
  7: [7, 7, 7, 7, 8],
  8: [8, 8, 8, 8, 9],
  9: [9, 9, 9, 9, 10],
  10: [10, 10, 10, 10, 10],
};

export const contractValue = (c: Contract): number => VALUES[c.tricks][TRUMP_ORDER.indexOf(c.trump)];

/** position on the bid ladder: 0 (6C) … 24 (10N) */
export const contractRank = (c: Contract): number => (c.tricks - 6) * 5 + TRUMP_ORDER.indexOf(c.trump);

export function contractFromRank(rank: number): Contract {
  return { tricks: (6 + Math.floor(rank / 5)) as Contract['tricks'], trump: TRUMP_ORDER[rank % 5] };
}

export const ALL_CONTRACTS: Contract[] = Array.from({ length: 25 }, (_, i) => contractFromRank(i));

/** Defenders' quotas: [first defender, second defender] (first = player to buyer's right). */
export function defenderQuotas(tricks: number): [number, number] {
  switch (tricks) {
    case 6:
      return [2, 2];
    case 7:
      return [2, 1];
    case 8:
    case 9:
      return [1, 1];
    default:
      return [0, 0];
  }
}
