import { contractValue, defenderQuotas, type Contract } from './contracts';

export interface Ledger {
  kasa: number[]; // kasa units per seat (goal: 0)
  pts: number[]; // net kapikia per seat (zero-sum)
}

export interface ScoreConfig {
  startKasa: number;
}
export const DEFAULT_SCORE_CONFIG: ScoreConfig = { startKasa: 40 };

export const cloneLedger = (l: Ledger): Ledger => ({ kasa: l.kasa.slice(), pts: l.pts.slice() });

function pay(l: Ledger, from: number, to: number, amount: number) {
  l.pts[from] -= amount;
  l.pts[to] += amount;
}

/** Lower buyer's kasa by `value`; leftover beyond zero "licks" the largest opponent kasa (γλύφω). */
function lowerKasa(l: Ledger, buyer: number, value: number) {
  const own = Math.min(l.kasa[buyer], value);
  l.kasa[buyer] -= own;
  let rest = value - own;
  while (rest > 0) {
    const opps = [0, 1, 2].filter((p) => p !== buyer && l.kasa[p] > 0);
    if (!opps.length) break;
    const victim = opps.reduce((a, b) => (l.kasa[b] > l.kasa[a] ? b : a));
    const take = Math.min(l.kasa[victim], rest);
    l.kasa[victim] -= take;
    rest -= take;
    pay(l, victim, buyer, take * 10);
  }
}

export interface HandOutcome {
  ledger: Ledger;
  made: boolean;
  summary: string;
}

/**
 * Score a played/declined contract hand.
 * defenders: seats that PLAYED (empty => both passed). tricks: tricks won per seat.
 * quotaSeats = [firstDefender, secondDefender].
 */
export function scoreContract(
  ledger: Ledger,
  buyer: number,
  contract: Contract,
  firstDefender: number,
  playing: number[],
  tricks: number[],
): HandOutcome {
  const l = cloneLedger(ledger);
  const v = contractValue(contract);
  if (playing.length === 0) {
    lowerKasa(l, buyer, v);
    return { ledger: l, made: true, summary: 'defenders passed' };
  }
  const taken = tricks[buyer];
  const short = Math.max(0, contract.tricks - taken);
  const made = short === 0;
  const mult = short >= 2 ? 2 : 1;
  if (made) lowerKasa(l, buyer, v);
  else l.kasa[buyer] += v * mult;

  const [q1, q2] = defenderQuotas(contract.tricks);
  const second = [0, 1, 2].find((p) => p !== buyer && p !== firstDefender)!;
  const quota = new Map<number, number>();
  if (playing.length === 2) {
    quota.set(firstDefender, q1);
    quota.set(second, q2);
  } else {
    quota.set(playing[0], q1 + q2);
  }
  for (const d of playing) {
    const t = tricks[d];
    const miss = Math.max(0, quota.get(d)! - t);
    if (miss === 0) pay(l, buyer, d, t * v * mult);
    else {
      const owed = miss === 1 ? 10 * v - t * v : 20 * v;
      pay(l, d, buyer, owed);
    }
  }
  return { ledger: l, made, summary: made ? 'made' : short >= 2 ? 'solo down' : 'down' };
}

/** All-pass hand: each trick taken = +1 kasa; zero tricks = -1 kasa. `stake` doubles on consecutive all-passes. */
export function scoreAllPass(ledger: Ledger, tricks: number[], stake: number): Ledger {
  const l = cloneLedger(ledger);
  for (let p = 0; p < 3; p++) {
    if (tricks[p] === 0) l.kasa[p] = Math.max(0, l.kasa[p] - stake);
    else l.kasa[p] += tricks[p] * stake;
  }
  return l;
}

export const gameOver = (l: Ledger) => l.kasa.every((k) => k === 0);
