import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { chooseAction, type Level, type Tune } from '../src/ai';
import { applyAction, controller, newGame, type GameState } from '../src/engine/game';

type Player = { level: Level; tune?: Tune; label: string };

/** Play `hands` hands per rotation with the given players; returns mean utility (kapikia) per hand per label. */
function run(players: Player[], hands: number) {
  const totals: Record<string, number> = {};
  const counts: Record<string, number> = {};
  let allPass = 0, played = 0;
  for (let rot = 0; rot < 3; rot++) {
    const seatPlayers = [0, 1, 2].map((i) => players[(i + rot) % 3]);
    let s: GameState = newGame();
    let n = 0;
    let before = { kasa: s.ledger.kasa.slice(), pts: s.ledger.pts.slice() };
    while (n < hands) {
      if (s.phase === 'gameOver') { s = newGame(); before = { kasa: s.ledger.kasa.slice(), pts: s.ledger.pts.slice() }; continue; }
      if (s.phase === 'handOver') {
        for (let p = 0; p < 3; p++) {
          const u = s.ledger.pts[p] - before.pts[p] + 10 * (before.kasa[p] - s.ledger.kasa[p]);
          const k = seatPlayers[p].label;
          totals[k] = (totals[k] ?? 0) + u; counts[k] = (counts[k] ?? 0) + 1;
        }
        if (s.hand.allPass) allPass++;
        played++; n++;
        before = { kasa: s.ledger.kasa.slice(), pts: s.ledger.pts.slice() };
        s = applyAction(s, { type: 'nextHand' });
        continue;
      }
      const seat = s.phase === 'play' ? controller(s) : s.phase === 'discard' ? s.hand.buyer! : s.hand.turn;
      const p = seatPlayers[seat];
      s = applyAction(s, chooseAction(s, p.level, p.tune));
    }
  }
  const out: Record<string, number> = {};
  for (const k in totals) out[k] = +(totals[k] / counts[k]).toFixed(2);
  return { mean: out, allPassRate: +(allPass / played).toFixed(3) };
}

it('bench', () => {
  const spec = (import.meta.env.VITE_LINEUP as string) || 'hard,medium,easy';
  const hands = Number(import.meta.env.VITE_BENCH || 100);
  const players: Player[] = spec.split(',').map((x, i) => {
    const [level, ...kv] = x.split(':');
    const tune: Record<string, number> = {};
    kv.forEach((e) => { const [k, v] = e.split('='); tune[k] = Number(v); });
    return { level: level as Level, tune, label: `${i}:${x}` };
  });
  const res = run(players, hands);
  writeFileSync('bench/last.json', JSON.stringify(res, null, 1));
}, 3_000_000);
