import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { chooseAction } from '../src/ai';
import { applyAction, controller, newGame, type GameState } from '../src/engine/game';

it('full games', () => {
  const out: unknown[] = [];
  for (let g = 0; g < 4; g++) {
    let s: GameState = newGame();
    let hands = 0;
    while (s.phase !== 'gameOver' && hands < 600) {
      if (s.phase === 'handOver') { hands++; s = applyAction(s, { type: 'nextHand' }); continue; }
      const seat = s.phase === 'play' ? controller(s) : s.phase === 'discard' ? s.hand.buyer! : s.hand.turn;
      void seat;
      s = applyAction(s, chooseAction(s, 'medium'));
    }
    out.push({ hands, phase: s.phase, kasa: s.ledger.kasa, pts: s.ledger.pts });
  }
  writeFileSync('bench/full.json', JSON.stringify(out));
}, 900000);
