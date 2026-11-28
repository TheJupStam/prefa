// Suits ordered low -> high (Greek order). NT is only used for contracts.
export const SUITS = ['C', 'S', 'D', 'H'] as const; // ♣ ♠ ♦ ♥
export type Suit = (typeof SUITS)[number];
export const RANKS = [7, 8, 9, 10, 11, 12, 13, 14] as const; // 11=J 12=Q 13=K 14=A
export type Rank = (typeof RANKS)[number];

export interface Card {
  suit: Suit;
  rank: Rank;
}

export const cardId = (c: Card) => `${c.suit}${c.rank}`;
export const sameCard = (a: Card, b: Card) => a.suit === b.suit && a.rank === b.rank;

export function newDeck(): Card[] {
  return SUITS.flatMap((suit) => RANKS.map((rank) => ({ suit, rank })));
}

/** mulberry32 seedable RNG, returns [0,1) */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: readonly T[], rng: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface Deal {
  hands: [Card[], Card[], Card[]];
  talon: Card[];
}

/** Deal in 2-card batches: 2 to each of 3 players, 2 to talon, then 2,2,2 ... until 10 each. */
export function deal(deck: Card[]): Deal {
  const hands: [Card[], Card[], Card[]] = [[], [], []];
  const talon: Card[] = [];
  let i = 0;
  const take = () => [deck[i++], deck[i++]];
  for (let round = 0; round < 5; round++) {
    for (let p = 0; p < 3; p++) hands[p].push(...take());
    if (round === 0) talon.push(...take());
  }
  return { hands, talon };
}

const BLACK: Suit[] = ['C', 'S'];
const RED: Suit[] = ['D', 'H'];

/** Suit display order that alternates black / red as far as the suits present allow (e.g. ♣ ♦ ♠ ♥). */
export function alternatingSuitOrder(present: Suit[]): Suit[] {
  const blacks = BLACK.filter((s) => present.includes(s));
  const reds = RED.filter((s) => present.includes(s));
  const [first, second] = blacks.length >= reds.length ? [blacks, reds] : [reds, blacks];
  const out: Suit[] = [];
  for (let i = 0; i < Math.max(first.length, second.length); i++) {
    if (first[i]) out.push(first[i]);
    if (second[i]) out.push(second[i]);
  }
  return out;
}

/** Hand order for display: suits alternate black/red, high cards first within a suit. */
export const sortHand = (hand: Card[]): Card[] => {
  const order = alternatingSuitOrder([...new Set(hand.map((c) => c.suit))]);
  return hand.slice().sort((a, b) => order.indexOf(a.suit) - order.indexOf(b.suit) || b.rank - a.rank);
};
