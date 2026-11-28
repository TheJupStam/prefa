import { deal, newDeck, shuffle, sortHand, sameCard, type Card, type Suit } from './cards';
import { contractFromRank, contractRank, defenderQuotas, ALL_CONTRACTS, type Contract } from './contracts';
import {
  DEFAULT_SCORE_CONFIG,
  gameOver,
  scoreAllPass,
  scoreContract,
  type Ledger,
  type ScoreConfig,
} from './scoring';
import { legalPlays, trickWinner } from './tricks';

export type Phase = 'bidding' | 'discard' | 'defence' | 'play' | 'handOver' | 'gameOver';

export interface Hand {
  dealer: number;
  hands: Card[][]; // per seat
  talon: Card[];
  turn: number; // seat whose turn it is (for 'play', the seat whose card is played; see controller())
  passed: boolean[];
  high: Contract | null;
  holder: number | null;
  buyer: number | null;
  contract: Contract | null; // final contract (after discard), or the winning bid until then
  defence: (boolean | null)[]; // per seat: played? (null = not asked / buyer)
  trick: Card[];
  trickSeats: number[]; // seats that played into the current trick
  tricksWon: number[];
  trickNo: number;
  allPass: boolean;
  lastTrick: { cards: Card[]; seats: number[]; winner: number } | null;
  log: { seat: number; card: Card; led: Suit | null }[]; // every card played this hand, in order
  discards: Card[]; // buyer's discarded cards (known only to the buyer)
}

export interface GameState {
  phase: Phase;
  ledger: Ledger;
  hand: Hand;
  allPassStreak: number;
  config: ScoreConfig;
  message: string; // last hand summary
  handNo: number;
}

export type Action =
  | { type: 'bid'; contract: Contract }
  | { type: 'pass' }
  | { type: 'discard'; cards: [Card, Card]; contract: Contract }
  | { type: 'defend'; play: boolean }
  | { type: 'play'; card: Card }
  | { type: 'nextHand'; rng?: () => number };

const next = (s: number) => (s + 1) % 3;

export function newHand(dealer: number, rng: () => number = Math.random): Hand {
  const d = deal(shuffle(newDeck(), rng));
  return {
    dealer,
    hands: d.hands.map(sortHand),
    talon: d.talon,
    turn: next(dealer), // player to dealer's "right" starts
    passed: [false, false, false],
    high: null,
    holder: null,
    buyer: null,
    contract: null,
    defence: [null, null, null],
    trick: [],
    trickSeats: [],
    tricksWon: [0, 0, 0],
    trickNo: 0,
    allPass: false,
    lastTrick: null,
    log: [],
    discards: [],
  };
}

export function newGame(config: ScoreConfig = DEFAULT_SCORE_CONFIG, rng: () => number = Math.random): GameState {
  const dealer = Math.floor(rng() * 3);
  return {
    phase: 'bidding',
    ledger: { kasa: [config.startKasa, config.startKasa, config.startKasa], pts: [0, 0, 0] },
    hand: newHand(dealer, rng),
    allPassStreak: 0,
    config,
    message: '',
    handNo: 1,
  };
}

/** The seat that makes decisions for `hand.turn`. */
export const controller = (s: GameState): number => s.hand.turn;

/** Seats that play cards this hand: everyone in an all-pass, else the buyer plus defenders who said "play". */
export function activeSeats(h: Hand): number[] {
  if (h.allPass || h.buyer === null) return [0, 1, 2];
  return [0, 1, 2].filter((p) => p === h.buyer || h.defence[p] === true);
}

/** Next seat after `from` that is still in play (a passing defender's cards stay out of the hand). */
function nextActive(h: Hand, from: number): number {
  const act = activeSeats(h);
  let t = next(from);
  while (!act.includes(t)) t = next(t);
  return t;
}

export const firstDefender = (buyer: number) => next(buyer);

export function legalBids(h: Hand): Contract[] {
  const min = h.high ? contractRank(h.high) + 1 : 0;
  return ALL_CONTRACTS.filter((c) => contractRank(c) >= min);
}

export function legalActions(s: GameState): Action[] {
  const h = s.hand;
  switch (s.phase) {
    case 'bidding': {
      const acts: Action[] = legalBids(h).map((contract) => ({ type: 'bid', contract }));
      acts.push({ type: 'pass' });
      return acts;
    }
    case 'defence':
      return [
        { type: 'defend', play: true },
        { type: 'defend', play: false },
      ];
    case 'play':
      return legalPlays(h.hands[h.turn], h.trick, h.contract!.trump).map((card) => ({ type: 'play', card }));
    case 'handOver':
      return [{ type: 'nextHand' }];
    default:
      return [];
  }
}

function startPlay(s: GameState, h: Hand): GameState {
  // eldest hand (player after the dealer) leads trick 1; skip a defender who passed
  return { ...s, phase: 'play', hand: { ...h, turn: nextActive(h, h.dealer) } };
}

function finishBidding(s: GameState, h: Hand): GameState {
  if (h.holder === null) {
    // all pass: play in no-trump, avoid tricks
    const hh = { ...h, allPass: true, contract: { tricks: 6, trump: 'N' } as Contract };
    return startPlay(s, hh);
  }
  // buyer takes the talon
  const hands = h.hands.map((x) => x.slice());
  hands[h.holder] = sortHand([...hands[h.holder], ...h.talon]);
  return {
    ...s,
    phase: 'discard',
    hand: { ...h, hands, talon: [], buyer: h.holder, contract: h.high, turn: h.holder },
  };
}

function endHand(s: GameState, h: Hand): GameState {
  let ledger: Ledger;
  let msg: string;
  let streak = s.allPassStreak;
  if (h.allPass) {
    streak += 1;
    ledger = scoreAllPass(s.ledger, h.tricksWon, 2 ** (streak - 1));
    msg = `All pass — tricks ${h.tricksWon.join('/')}`;
  } else {
    streak = 0;
    const playing = [0, 1, 2].filter((p) => p !== h.buyer && h.defence[p]);
    const out = scoreContract(s.ledger, h.buyer!, h.contract!, firstDefender(h.buyer!), playing, h.tricksWon);
    ledger = out.ledger;
    msg = `Buyer ${out.summary}`;
  }
  const over = gameOver(ledger);
  return { ...s, ledger, allPassStreak: streak, message: msg, phase: over ? 'gameOver' : 'handOver', hand: h };
}

export function applyAction(s: GameState, a: Action): GameState {
  const h = s.hand;
  switch (a.type) {
    case 'bid': {
      if (s.phase !== 'bidding') throw new Error('not bidding');
      if (h.high && contractRank(a.contract) <= contractRank(h.high)) throw new Error('bid too low');
      const nh: Hand = { ...h, high: a.contract, holder: h.turn };
      return advanceBidding(s, nh);
    }
    case 'pass': {
      if (s.phase !== 'bidding') throw new Error('not bidding');
      const passed = h.passed.slice();
      passed[h.turn] = true;
      return advanceBidding(s, { ...h, passed });
    }
    case 'discard': {
      if (s.phase !== 'discard') throw new Error('not discarding');
      if (contractRank(a.contract) < contractRank(h.contract!)) throw new Error('contract below bid');
      const hands = h.hands.map((x) => x.slice());
      for (const c of a.cards) {
        const i = hands[h.buyer!].findIndex((x) => sameCard(x, c));
        if (i < 0) throw new Error('card not in hand');
        hands[h.buyer!].splice(i, 1);
      }
      if (hands[h.buyer!].length !== 10) throw new Error('must discard two distinct cards');
      return {
        ...s,
        phase: 'defence',
        hand: { ...h, hands, talon: [], discards: [...a.cards], contract: a.contract, turn: firstDefender(h.buyer!) },
      };
    }
    case 'defend': {
      if (s.phase !== 'defence') throw new Error('not defending');
      const defence = h.defence.slice();
      defence[h.turn] = a.play;
      const second = next(next(h.buyer!)); // the other defender
      if (h.turn === firstDefender(h.buyer!)) return { ...s, hand: { ...h, defence, turn: second } };
      const playing = [firstDefender(h.buyer!), second].filter((p) => defence[p]);
      const nh = { ...h, defence };
      if (playing.length === 0) return endHand(s, nh);
      return startPlay(s, nh);
    }
    case 'play':
      return playCard(s, a.card);
    case 'nextHand': {
      if (s.phase !== 'handOver') throw new Error('hand not over');
      const dealer = next(h.dealer);
      return { ...s, phase: 'bidding', hand: newHand(dealer, a.rng), handNo: s.handNo + 1 };
    }
  }
}

function advanceBidding(s: GameState, h: Hand): GameState {
  const live = [0, 1, 2].filter((p) => !h.passed[p]);
  if (live.length === 0) return finishBidding(s, h);
  if (live.length === 1 && h.holder === live[0]) return finishBidding(s, h);
  // next live seat after the current turn
  let t = next(h.turn);
  while (h.passed[t]) t = next(t);
  // a lone survivor with no bid must still bid or pass (handled by being asked)
  return { ...s, hand: { ...h, turn: t } };
}

function playCard(s: GameState, card: Card): GameState {
  const h = s.hand;
  if (s.phase !== 'play') throw new Error('not playing');
  const legal = legalPlays(h.hands[h.turn], h.trick, h.contract!.trump);
  if (!legal.some((c) => sameCard(c, card))) throw new Error('illegal card');
  const hands = h.hands.map((x) => x.slice());
  hands[h.turn].splice(hands[h.turn].findIndex((x) => sameCard(x, card)), 1);
  const trick = [...h.trick, card];
  const trickSeats = [...h.trickSeats, h.turn];
  const log = [...h.log, { seat: h.turn, card, led: h.trick.length ? h.trick[0].suit : null }];
  if (trick.length < activeSeats(h).length) {
    return { ...s, hand: { ...h, hands, trick, trickSeats, log, turn: nextActive(h, h.turn) } };
  }
  const w = trickSeats[trickWinner(trick, h.contract!.trump)];
  const tricksWon = h.tricksWon.slice();
  tricksWon[w] += 1;
  const nh: Hand = {
    ...h,
    hands,
    trick: [],
    trickSeats: [],
    log,
    tricksWon,
    trickNo: h.trickNo + 1,
    turn: w,
    lastTrick: { cards: trick, seats: trickSeats, winner: w },
  };
  if (nh.trickNo === 10) return endHand(s, nh);
  return { ...s, hand: nh };
}

export { contractFromRank, defenderQuotas };
