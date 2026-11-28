import { newDeck, shuffle, sortHand, cardId, SUITS, type Card, type Suit } from '../engine/cards';
import type { GameState, Hand } from '../engine/game';

/** Seats whose hands the decision-maker can see (own + the passing defender's exposed hand). */
export function visibleSeats(s: GameState, viewer: number): number[] {
  const h = s.hand;
  const seats = new Set<number>([viewer]);
  if ((s.phase === 'play') && h.buyer !== null && !h.allPass) {
    const defs = [0, 1, 2].filter((p) => p !== h.buyer);
    const active = defs.filter((d) => h.defence[d]);
    if (active.length === 1) defs.forEach((d) => seats.add(d)); // open hand: everyone sees both defender hands
  }
  return [...seats];
}

/**
 * Create a "perfect information" state consistent with what `viewer` knows: unknown hands are filled by
 * randomly dealing the unseen cards, respecting inferred voids.
 */
export function determinize(s: GameState, viewer: number, rng: () => number): GameState {
  const h = s.hand;
  const trump = h.contract?.trump ?? 'N';
  const known = visibleSeats(s, viewer);
  const unknownSeats = [0, 1, 2].filter((p) => !known.includes(p));
  if (unknownSeats.length === 0) return s;

  const seen = new Set<string>();
  for (const p of known) h.hands[p].forEach((c) => seen.add(cardId(c)));
  h.log.forEach((e) => seen.add(cardId(e.card)));
  if (viewer === h.buyer) h.discards.forEach((c) => seen.add(cardId(c)));
  const pool = newDeck().filter((c) => !seen.has(cardId(c)));

  const voids: Set<Suit>[] = [new Set(), new Set(), new Set()];
  for (const e of h.log) {
    if (e.led && e.card.suit !== e.led) {
      voids[e.seat].add(e.led);
      if (trump !== 'N' && e.card.suit !== trump) voids[e.seat].add(trump);
    }
  }

  const need = new Map<number, number>(unknownSeats.map((p) => [p, h.hands[p].length]));
  const assigned = new Map<number, Card[]>(unknownSeats.map((p) => [p, []]));
  // most-constrained suits first
  const constrained = (suit: Suit) => unknownSeats.filter((p) => voids[p].has(suit)).length;
  const ordered = shuffle(pool, rng).sort((a, b) => constrained(b.suit) - constrained(a.suit));
  for (const c of ordered) {
    const open = unknownSeats.filter((p) => assigned.get(p)!.length < need.get(p)!);
    if (!open.length) break; // remaining cards are the buyer's unseen discards
    const ok = open.filter((p) => !voids[p].has(c.suit));
    const cand = ok.length ? ok : open;
    // weight by remaining capacity
    const weights = cand.map((p) => need.get(p)! - assigned.get(p)!.length);
    let r = rng() * weights.reduce((a, b) => a + b, 0);
    let pick = cand[0];
    for (let i = 0; i < cand.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        pick = cand[i];
        break;
      }
    }
    assigned.get(pick)!.push(c);
  }
  const hands = h.hands.map((x, p) => (assigned.has(p) ? sortHand(assigned.get(p)!) : x));
  const nh: Hand = { ...h, hands };
  return { ...s, hand: nh };
}

export { SUITS };
