import type { Card, Suit } from './cards';
import type { Trump } from './contracts';

/** Legal cards: follow suit; else trump if able; else anything. (No obligation to overtake.) */
export function legalPlays(hand: Card[], trick: Card[], trump: Trump): Card[] {
  if (trick.length === 0) return hand.slice();
  const led = trick[0].suit;
  const follow = hand.filter((c) => c.suit === led);
  if (follow.length) return follow;
  if (trump !== 'N') {
    const trumps = hand.filter((c) => c.suit === trump);
    if (trumps.length) return trumps;
  }
  return hand.slice();
}

/** Index (within the trick array) of the winning card. */
export function trickWinner(trick: Card[], trump: Trump): number {
  const led: Suit = trick[0].suit;
  let best = 0;
  for (let i = 1; i < trick.length; i++) {
    const c = trick[i];
    const b = trick[best];
    const cT = trump !== 'N' && c.suit === trump;
    const bT = trump !== 'N' && b.suit === trump;
    if (cT && !bT) best = i;
    else if (cT === bT && c.suit === b.suit && c.rank > b.rank) best = i;
    else if (!cT && !bT && b.suit !== led && c.suit === led) best = i; // unreachable guard
  }
  return best;
}
