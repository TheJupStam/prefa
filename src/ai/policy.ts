import { sameCard, type Card } from '../engine/cards';
import type { Trump } from '../engine/contracts';
import { activeSeats, type GameState } from '../engine/game';
import { legalPlays, trickWinner } from '../engine/tricks';

const lowest = (cs: Card[], trump: Trump): Card =>
  cs.reduce((a, b) => (strength(b, trump) < strength(a, trump) ? b : a));
const highest = (cs: Card[], trump: Trump): Card =>
  cs.reduce((a, b) => (strength(b, trump) > strength(a, trump) ? b : a));

/** Ordering value: trumps outrank everything, then by rank. */
const strength = (c: Card, trump: Trump) => c.rank + (trump !== 'N' && c.suit === trump ? 100 : 0);

/** Experimental policy switches (bit 1: lead from long suit, bit 2: discard from short suits). */
export const policyOpts = { flags: 0 };

/** Fast heuristic card choice used for rollouts and as the "easy" AI. Acts for seat `s.hand.turn`. */
export function heuristicPlay(s: GameState): Card {
  const h = s.hand;
  const seat = h.turn;
  const hand = h.hands[seat];
  const trump = h.contract!.trump;
  const legal = legalPlays(hand, h.trick, trump);
  if (legal.length === 1) return legal[0];

  const avoid = h.allPass;
  const buyer = h.buyer;
  const isDefender = !avoid && seat !== buyer;
  const mine = (p: number) => p === seat || (isDefender && p !== buyer && controllerShares(s, seat, p));

  // ---- leading ----
  if (h.trick.length === 0) {
    if (avoid) return lowest(legal, trump);
    const score = (c: Card) => {
      const isTrump = trump !== 'N' && c.suit === trump;
      if (!isTrump && c.rank === 14) return 100;
      const sameSuit = hand.filter((x) => x.suit === c.suit);
      if (!isTrump && c.rank === 13 && sameSuit.some((x) => x.rank === 14)) return 90;
      if (isTrump && c.rank >= 13) return seat === buyer ? 80 : 30;
      if (!isTrump && c.rank === 13 && sameSuit.length >= 2) return 40;
      if (policyOpts.flags & 1 && !isTrump) {
        // lead low from the longest side suit
        return -c.rank + sameSuit.length * 3;
      }
      return -c.rank - (isTrump ? 10 : 0);
    };
    return legal.reduce((a, b) => (score(b) > score(a) ? b : a));
  }

  // ---- following ----
  const winIdx = trickWinner(h.trick, trump);
  const winCard = h.trick[winIdx];
  const winSeat = h.trickSeats[winIdx];
  const beats = (c: Card) => strength(c, trump) > strength(winCard, trump) && (c.suit === winCard.suit || (trump !== 'N' && c.suit === trump));
  const winners = legal.filter(beats);
  const last = h.trick.length === activeSeats(h).length - 1;

  if (avoid) {
    const losers = legal.filter((c) => !beats(c));
    if (losers.length) return highest(losers, trump);
    return last ? highest(legal, trump) : lowest(legal, trump);
  }

  if (isDefender && mine(winSeat) && winSeat !== seat) return lowest(legal, trump); // partner winning
  if (isDefender && winSeat === seat) return lowest(legal, trump);
  if (winners.length) return lowest(winners, trump);
  // cannot win: dump lowest (prefer non-trump)
  const nonTrump = legal.filter((c) => trump === 'N' || c.suit !== trump);
  if (policyOpts.flags & 2 && nonTrump.length > 1) {
    // throw away from the shortest side suit (keeps long suits and honours)
    const len = (c: Card) => hand.filter((x) => x.suit === c.suit).length;
    return nonTrump.reduce((a, b) => (len(b) < len(a) || (len(b) === len(a) && b.rank < a.rank) ? b : a));
  }
  return lowest(nonTrump.length ? nonTrump : legal, trump);
}

/** Both defenders count as partners; a lone defender also controls the passer's hand. */
function controllerShares(_s: GameState, _seat: number, _other: number): boolean {
  return true; // defenders always cooperate against the buyer
}

export { sameCard };
