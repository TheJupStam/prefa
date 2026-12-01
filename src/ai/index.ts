import { newDeck, shuffle, sortHand, sameCard, cardId, type Card } from '../engine/cards';
import {
  TRUMP_ORDER,
  contractFromRank,
  contractRank,
  type Contract,
  type Trump,
} from '../engine/contracts';
import {
  applyAction,
  controller,
  firstDefender,
  legalBids,
  type Action,
  type GameState,
} from '../engine/game';
import { scoreContract, type Ledger } from '../engine/scoring';
import { legalPlays } from '../engine/tricks';
import { heuristicPlay, policyOpts } from './policy';
import { determinize } from './sample';

export type Level = 'easy' | 'medium' | 'hard';

/** Experimental knobs (used by the benchmark harness; defaults are the tuned values). */
export interface Tune {
  bidMargin?: number; // required expected gain (kapikia) before bidding
  defMargin?: number; // required expected gain before choosing to defend
  sampleMul?: number; // multiplies sample counts
  pol?: number; // policy flags, see policy.ts
}

const SAMPLES: Record<Level, { bid: number; disc: number; def: number; play: number }> = {
  easy: { bid: 6, disc: 4, def: 8, play: 0 },
  medium: { bid: 20, disc: 14, def: 20, play: 12 },
  hard: { bid: 50, disc: 30, def: 50, play: 40 },
};

const next = (s: number) => (s + 1) % 3;
const rand = Math.random;

// ---------- helpers ----------

/** Value of one outcome for `seat` in kapikia: money won + 10 per kasa unit removed. */
function utility(before: Ledger, after: Ledger, seat: number): number {
  return after.pts[seat] - before.pts[seat] + 10 * (before.kasa[seat] - after.kasa[seat]);
}

function rollout(s: GameState): GameState {
  let cur = s;
  while (cur.phase === 'play') cur = applyAction(cur, { type: 'play', card: heuristicPlay(cur) });
  return cur;
}

function cardKeepValue(c: Card, hand: Card[], trump: Trump): number {
  let v = c.rank;
  if (trump !== 'N' && c.suit === trump) v += 20;
  else {
    const suit = hand.filter((x) => x.suit === c.suit);
    if (suit.length <= 2 && Math.max(...suit.map((x) => x.rank)) < 12) v -= 6; // chance to create a void
    if (c.rank === 14) v += 6;
  }
  return v;
}

/** Candidate discard pairs (best first), from the lowest-valued cards of a 12-card hand. */
export function discardCandidates(hand: Card[], trump: Trump, n = 3): [Card, Card][] {
  const low = hand
    .slice()
    .sort((a, b) => cardKeepValue(a, hand, trump) - cardKeepValue(b, hand, trump))
    .slice(0, 5);
  const pairs: [Card, Card][] = [];
  for (let i = 0; i < low.length; i++) for (let j = i + 1; j < low.length; j++) pairs.push([low[i], low[j]]);
  const val = (p: [Card, Card]) => cardKeepValue(p[0], hand, trump) + cardKeepValue(p[1], hand, trump);
  return pairs.sort((a, b) => val(a) - val(b)).slice(0, n);
}

function without(hand: Card[], cards: Card[]): Card[] {
  return hand.filter((c) => !cards.some((d) => sameCard(c, d)));
}

/** Build a ready-to-play state: buyer holds 10 cards, defenders in `playing` take part. */
function playState(
  base: GameState,
  hands: Card[][],
  buyer: number,
  contract: Contract,
  playing: number[],
): GameState {
  const defence: (boolean | null)[] = [null, null, null];
  for (let p = 0; p < 3; p++) if (p !== buyer) defence[p] = playing.includes(p);
  return {
    ...base,
    phase: 'play',
    hand: {
      ...base.hand,
      hands,
      buyer,
      contract,
      defence,
      trick: [],
      trickSeats: [],
      tricksWon: [0, 0, 0],
      trickNo: 0,
      allPass: false,
      lastTrick: null,
      log: [],
      discards: [],
      talon: [],
      turn: next(base.hand.dealer),
    },
  };
}

const unseen = (known: Card[]) => {
  const ids = new Set(known.map(cardId));
  return newDeck().filter((c) => !ids.has(cardId(c)));
};

// ---------- bidding ----------

function chooseBid(s: GameState, level: Level, tune: Tune): Action {
  const h = s.hand;
  const seat = h.turn;
  const hand = h.hands[seat];
  const pool = unseen(hand);
  const N = Math.round(SAMPLES[level].bid * (tune.sampleMul ?? 1));
  const first = firstDefender(seat);
  const defs = [first, next(first)];
  const util = new Map<number, number>(); // contract rank -> mean utility

  for (const T of TRUMP_ORDER) {
    const sums = [0, 0, 0, 0, 0];
    for (let i = 0; i < N; i++) {
      const d = shuffle(pool, rand);
      const talon = d.slice(20, 22);
      const full = [...hand, ...talon];
      const disc = discardCandidates(full, T, 1)[0];
      const hands: Card[][] = [[], [], []];
      hands[seat] = sortHand(without(full, disc));
      hands[defs[0]] = sortHand(d.slice(0, 10));
      hands[defs[1]] = sortHand(d.slice(10, 20));
      const fin = rollout(playState(s, hands, seat, { tricks: 6, trump: T }, defs));
      for (let k = 0; k < 5; k++) {
        const c: Contract = { tricks: (6 + k) as Contract['tricks'], trump: T };
        const out = scoreContract(s.ledger, seat, c, first, defs, fin.hand.tricksWon);
        sums[k] += utility(s.ledger, out.ledger, seat);
      }
    }
    for (let k = 0; k < 5; k++) util.set(contractRank({ tricks: (6 + k) as Contract['tricks'], trump: T }), sums[k] / N);
  }

  const options = legalBids(h).filter((c) => (util.get(contractRank(c)) ?? -1) > (tune.bidMargin ?? -20));
  if (!options.length) return { type: 'pass' };
  // stay in the auction as cheaply as possible
  const cheapest = options.reduce((a, b) => (contractRank(b) < contractRank(a) ? b : a));
  return { type: 'bid', contract: cheapest };
}

// ---------- discard + declaration ----------

function chooseDiscard(s: GameState, level: Level, tune: Tune): Action {
  const h = s.hand;
  const buyer = h.buyer!;
  const full = h.hands[buyer];
  const pool = unseen(full); // 20 cards
  const N = Math.round(SAMPLES[level].disc * (tune.sampleMul ?? 1));
  const first = firstDefender(buyer);
  const defs = [first, next(first)];
  const minRank = contractRank(h.contract!);
  let best: { util: number; cards: [Card, Card]; contract: Contract } | null = null;

  for (const T of TRUMP_ORDER) {
    for (const pair of discardCandidates(full, T, 3)) {
      const sums = [0, 0, 0, 0, 0];
      for (let i = 0; i < N; i++) {
        const d = shuffle(pool, rand);
        const hands: Card[][] = [[], [], []];
        hands[buyer] = sortHand(without(full, pair));
        hands[defs[0]] = sortHand(d.slice(0, 10));
        hands[defs[1]] = sortHand(d.slice(10, 20));
        const fin = rollout(playState(s, hands, buyer, { tricks: 6, trump: T }, defs));
        for (let k = 0; k < 5; k++) {
          const c: Contract = { tricks: (6 + k) as Contract['tricks'], trump: T };
          const out = scoreContract(s.ledger, buyer, c, first, defs, fin.hand.tricksWon);
          sums[k] += utility(s.ledger, out.ledger, buyer);
        }
      }
      for (let k = 0; k < 5; k++) {
        const c: Contract = { tricks: (6 + k) as Contract['tricks'], trump: T };
        if (contractRank(c) < minRank) continue;
        const u = sums[k] / N;
        if (!best || u > best.util) best = { util: u, cards: pair, contract: c };
      }
    }
  }
  if (!best) {
    // fallback: keep the bid, discard the two lowest
    const pair = discardCandidates(full, h.contract!.trump, 1)[0];
    return { type: 'discard', cards: pair, contract: h.contract! };
  }
  return { type: 'discard', cards: best.cards, contract: best.contract };
}

// ---------- defence decision ----------

function chooseDefend(s: GameState, level: Level, tune: Tune): Action {
  const h = s.hand;
  const me = h.turn;
  const buyer = h.buyer!;
  const first = firstDefender(buyer);
  const other = me === first ? next(first) : first;
  const hand = h.hands[me];
  const pool = unseen(hand); // 22 cards: buyer 12 (incl. talon) + other defender 10
  const N = Math.round(SAMPLES[level].def * (tune.sampleMul ?? 1));
  const contract = h.contract!;
  // who plays: me, plus the first defender if he already said yes, plus the other (assumed yes) if undecided
  const otherPlays = me === first ? true : h.defence[first] === true;
  const playing = [me, ...(otherPlays ? [other] : [])].sort((a, b) => a - b);
  let sum = 0;
  for (let i = 0; i < N; i++) {
    const d = shuffle(pool, rand);
    const bFull = d.slice(0, 12);
    const disc = discardCandidates(bFull, contract.trump, 1)[0];
    const hands: Card[][] = [[], [], []];
    hands[buyer] = sortHand(without(bFull, disc));
    hands[other] = sortHand(d.slice(12, 22));
    hands[me] = hand;
    const fin = rollout(playState(s, hands, buyer, contract, playing));
    const out = scoreContract(s.ledger, buyer, contract, first, playing, fin.hand.tricksWon);
    sum += utility(s.ledger, out.ledger, me);
  }
  return { type: 'defend', play: sum / N > (tune.defMargin ?? 10) };
}

// ---------- card play (determinised Monte-Carlo) ----------

function choosePlay(s: GameState, level: Level, tune: Tune): Action {
  const h = s.hand;
  const viewer = controller(s);
  const legal = legalPlays(h.hands[h.turn], h.trick, h.contract!.trump);
  if (legal.length === 1) return { type: 'play', card: legal[0] };
  const N = Math.round(SAMPLES[level].play * (tune.sampleMul ?? 1));
  if (N === 0) {
    const card = Math.random() < 0.2 ? legal[Math.floor(Math.random() * legal.length)] : heuristicPlay(s);
    return { type: 'play', card };
  }
  const totals = new Array(legal.length).fill(0);
  for (let i = 0; i < N; i++) {
    const world = determinize(s, viewer, rand);
    legal.forEach((card, j) => {
      const fin = rollout(applyAction(world, { type: 'play', card }));
      totals[j] += utility(s.ledger, fin.ledger, viewer);
    });
  }
  let bi = 0;
  for (let j = 1; j < legal.length; j++) if (totals[j] > totals[bi]) bi = j;
  return { type: 'play', card: legal[bi] };
}

// ---------- entry point ----------

/** Decide the next action for whoever must act in state `s`. */
export function chooseAction(s: GameState, level: Level = 'medium', tune: Tune = {}): Action {
  policyOpts.flags = tune.pol ?? 2;
  switch (s.phase) {
    case 'bidding':
      return chooseBid(s, level, tune);
    case 'discard':
      return chooseDiscard(s, level, tune);
    case 'defence':
      return chooseDefend(s, level, tune);
    case 'play':
      return choosePlay(s, level, tune);
    case 'handOver':
      return { type: 'nextHand' };
    default:
      throw new Error('game over');
  }
}

export { contractFromRank };
