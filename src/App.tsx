import { useEffect, useMemo, useRef, useState } from 'react';
import { chooseAction, type Level } from './ai';
import { visibleSeats } from './ai/sample';
import type { Card } from './engine/cards';
import { sameCard } from './engine/cards';
import { contractRank, defenderQuotas, type Contract } from './engine/contracts';
import { applyAction, controller, firstDefender, newGame, type Action, type GameState } from './engine/game';
import { legalPlays, trickWinner } from './engine/tricks';
import { CardBacks, CardView, ContractGrid, HandView, TrickHistory, contractLabel, trumpSymbol, type DealFrom, type PlayedTrick } from './ui/components';
import { getDict, type Lang } from './ui/i18n';
import { buzz, playSfx } from './ui/sound';
import { APP_VERSION } from './pwa';
import { applyTheme, loadTheme, type Theme } from './ui/theme';
import { ProfileDialog } from './ui/ProfileDialog';
import { randomOpponents, type Opponent, type Profile } from './ui/players';

const HUMAN = 0;
const SAVE_KEY = 'prefa-save-v1';

interface HistoryEntry {
  no: number;
  buyer: number | null;
  contract: Contract | null;
  outcome: string; // 'made' | 'down' | 'solo down' | 'defenders passed' | 'allpass'
  tricks: number[];
  kasa: number[];
  pts: number[];
  dk?: number[]; // kasa change this hand (negative = good)
  dp?: number[]; // kapikia change this hand
  defence?: (boolean | null)[];
}

interface Saved {
  game: GameState;
  status: string[];
  history: HistoryEntry[];
  opponents?: [Opponent, Opponent];
}

function loadSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Saved;
    if (!v.game?.hand?.hands || v.game.hand.hands.length !== 3) return null;
    return v;
  } catch {
    return null;
  }
}
// seat -> screen position (clockwise from the bottom)
const POS = ['bottom', 'left', 'right'] as const;

const PROFILE_KEY = 'prefa-profile';
function loadProfile(): Profile | null {
  try {
    const v = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
    return v && typeof v.name === 'string' && typeof v.avatar === 'string' ? v : null;
  } catch {
    return null;
  }
}

interface Settings {
  showOpen: boolean;
  controlBoth: boolean;
  sound: boolean;
  vibrate: boolean;
  hints: boolean;
}
const SETTINGS_KEY = 'prefa-settings';
function loadSettings(): Settings {
  try {
    return { showOpen: false, controlBoth: false, sound: false, vibrate: true, hints: false, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
  } catch {
    return { showOpen: false, controlBoth: false, sound: false, vibrate: true, hints: false };
  }
}

/** Defender seat the human also plays when "I play both defenders" is on (else null). */
function partnerSeat(g: GameState, controlBoth: boolean): number | null {
  const h = g.hand;
  if (!controlBoth || h.buyer === null || h.buyer === HUMAN || h.allPass) return null;
  if (g.phase !== 'play' || !h.defence[HUMAN]) return null;
  const other = [0, 1, 2].find((p) => p !== h.buyer && p !== HUMAN)!;
  return h.defence[other] ? other : null;
}

function actor(g: GameState, controlBoth: boolean): number {
  switch (g.phase) {
    case 'bidding':
    case 'defence':
      return g.hand.turn;
    case 'discard':
      return g.hand.buyer!;
    case 'play': {
      const partner = partnerSeat(g, controlBoth);
      if (partner !== null && g.hand.turn === partner) return HUMAN;
      return controller(g);
    }
    default:
      return -1;
  }
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(loadTheme);
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('prefa-lang') as Lang) || 'el');
  const [level, setLevel] = useState<Level>(() => (localStorage.getItem('prefa-level') as Level) || 'medium');
  const [saved] = useState(loadSaved);
  const [game, setGame] = useState<GameState>(() => saved?.game ?? newGame());
  const [status, setStatus] = useState<string[]>(saved?.status ?? ['', '', '']);
  const [history, setHistory] = useState<HistoryEntry[]>(saved?.history ?? []);
  const [showHistory, setShowHistory] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showTricks, setShowTricks] = useState(false);
  const [picked, setPicked] = useState<Card[]>([]);
  const [finalContract, setFinalContract] = useState<Contract | null>(null);
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [showSettings, setShowSettings] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(loadProfile);
  const [opponents, setOpponents] = useState<[Opponent, Opponent]>(() => saved?.opponents ?? randomOpponents());
  const [dialog, setDialog] = useState<'edit' | 'newgame' | null>(null);
  const [pending, setPending] = useState<[Opponent, Opponent]>(opponents);
  const [locked, setLocked] = useState(false);
  const d = getDict(lang);
  const h = game.hand;
  const who = actor(game, settings.controlBoth);

  const name = (s: number) => (s === HUMAN ? (profile?.name ?? d.you) : opponents[s - 1].name);
  const avatarOf = (s: number) => (s === HUMAN ? (profile?.avatar ?? '🧑') : opponents[s - 1].avatar);

  function dispatch(a: Action) {
    const g = game;
    if (a.type === 'bid') setStatus((st) => st.map((x, i) => (i === g.hand.turn ? `${d.bid} ${contractLabel(a.contract, d)}` : x)));
    else if (a.type === 'pass' && g.phase === 'bidding') setStatus((st) => st.map((x, i) => (i === g.hand.turn ? d.pass : x)));
    else if (a.type === 'defend') setStatus((st) => st.map((x, i) => (i === g.hand.turn ? (a.play ? d.defenderPlays : d.defenderPasses) : x)));
    else if (a.type === 'nextHand') setStatus(['', '', '']);
    if (a.type === 'discard') {
      setPicked([]);
      setFinalContract(null);
    }
    const ng = applyAction(g, a);
    if ((ng.phase === 'handOver' || ng.phase === 'gameOver') && g.phase !== 'handOver' && g.phase !== 'gameOver') {
      const hh = ng.hand;
      setHistory((hs) => [
        ...hs,
        {
          no: ng.handNo,
          buyer: hh.allPass ? null : hh.buyer,
          contract: hh.allPass ? null : hh.contract,
          outcome: hh.allPass ? 'allpass' : ng.message.replace('Buyer ', ''),
          tricks: hh.tricksWon.slice(),
          kasa: ng.ledger.kasa.slice(),
          pts: ng.ledger.pts.slice(),
          dk: ng.ledger.kasa.map((k, i) => k - g.ledger.kasa[i]),
          dp: ng.ledger.pts.map((p, i) => p - g.ledger.pts[i]),
          defence: hh.defence.slice(),
        },
      ]);
    }
    setGame(ng);
  }

  function resetGame(opps: [Opponent, Opponent]) {
    setGame(newGame());
    setStatus(['', '', '']);
    setHistory([]);
    setOpponents(opps);
    setPicked([]);
    setFinalContract(null);
  }

  function openNewGame() {
    setPending(randomOpponents());
    setDialog('newgame');
    setShowSettings(false);
  }

  function saveProfile(p: Profile) {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
    setProfile(p);
  }

  // ---- AI driver ----
  useEffect(() => {
    if (!profile || game.phase === 'handOver' || game.phase === 'gameOver' || who === HUMAN || who < 0) return;
    const justFinishedTrick = game.phase === 'play' && h.trick.length === 0 && h.trickNo > 0;
    const delay = justFinishedTrick ? 1400 : 700;
    const t = setTimeout(() => dispatch(chooseAction(game, level)), delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, level, profile]);

  useEffect(() => {
    if (import.meta.env.DEV) (window as unknown as { __game: GameState }).__game = game;
  }, [game]);
  useEffect(() => {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ game, status, history, opponents } satisfies Saved));
  }, [game, status, history, opponents]);
  useEffect(() => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)), [settings]);
  useEffect(() => localStorage.setItem('prefa-lang', lang), [lang]);
  useEffect(() => applyTheme(theme), [theme]);
  useEffect(() => localStorage.setItem('prefa-level', level), [level]);

  // briefly lock the board after a trick so the win animation can play
  useEffect(() => {
    if (!h.lastTrick || h.trick.length !== 0 || h.trickNo === 0) {
      setLocked(false);
      return;
    }
    setLocked(true);
    const t = setTimeout(() => setLocked(false), 1300);
    return () => clearTimeout(t);
  }, [h.lastTrick]); // eslint-disable-line react-hooks/exhaustive-deps

  const partner = partnerSeat(game, settings.controlBoth);
  const visible = useMemo(() => {
    const v = new Set(visibleSeats(game, HUMAN));
    if (partner !== null) v.add(partner);
    if (settings.showOpen) [0, 1, 2].forEach((p) => v.add(p));
    return [...v];
  }, [game, partner, settings.showOpen]);
  const buyer = h.buyer;
  const trickToShow = h.trick.length ? h.trick : h.trickNo > 0 ? (h.lastTrick?.cards ?? []) : [];
  const trickSeats = h.trick.length ? h.trickSeats : h.trickNo > 0 ? (h.lastTrick?.seats ?? []) : [];
  const stale = h.trick.length === 0;

  const myTurn = who === HUMAN;
  const legalNow: Card[] | undefined =
    game.phase === 'play' && myTurn ? legalPlays(h.hands[h.turn], h.trick, h.contract!.trump) : undefined;

  // Tricks played so far this hand, rebuilt from the card log (so older saves work too).
  const playedTricks = useMemo<PlayedTrick[]>(() => {
    if (!h.contract && !h.allPass) return [];
    const trump = h.contract?.trump ?? 'N';
    const n = h.allPass ? 3 : 1 + h.defence.filter((x, i) => i !== h.buyer && x === true).length;
    const out: PlayedTrick[] = [];
    for (let i = 0; i + n <= h.log.length; i += n) {
      const chunk = h.log.slice(i, i + n);
      const cards = chunk.map((e) => e.card);
      const seats = chunk.map((e) => e.seat);
      out.push({ cards, seats, winner: seats[trickWinner(cards, trump)] });
    }
    return out;
  }, [h.log, h.contract, h.allPass, h.defence, h.buyer]);

  // Sound effects and haptics. Refs hold the previous values so nothing fires on load.
  const prev = useRef({ cards: h.log.length, tricks: h.trickNo, turn: false, hand: game.handNo });
  useEffect(() => {
    const p = prev.current;
    if (p.hand !== game.handNo) {
      p.hand = game.handNo;
      p.cards = h.log.length;
      p.tricks = h.trickNo;
      p.turn = false;
      if (settings.sound) playSfx('deal');
    }
    if (h.log.length > p.cards && settings.sound) playSfx('card');
    if (h.trickNo > p.tricks && h.lastTrick && settings.sound) {
      setTimeout(() => playSfx(h.lastTrick!.winner === HUMAN ? 'win' : 'lose'), 250);
    }
    const nowTurn = myTurn && game.phase !== 'handOver' && game.phase !== 'gameOver';
    if (nowTurn && !p.turn) {
      if (settings.sound) setTimeout(() => playSfx('turn'), 350);
      if (settings.vibrate) buzz();
    }
    p.cards = h.log.length;
    p.tricks = h.trickNo;
    p.turn = nowTurn;
  }, [game, myTurn]); // eslint-disable-line react-hooks/exhaustive-deps

  // What the rules ask of the human right now (follow suit / must trump / free choice).
  const playHint = (() => {
    if (!settings.hints || game.phase !== 'play' || !myTurn || !h.contract || h.trick.length === 0) return null;
    const led = h.trick[0].suit;
    const hand = h.hands[h.turn];
    const suitName = `${trumpSymbol(led, d)} ${d.suits[led]}`;
    if (hand.some((c) => c.suit === led)) return d.hintFollow.replace('{s}', suitName);
    const tr = h.contract.trump;
    if (tr !== 'N' && hand.some((c) => c.suit === tr))
      return d.hintTrump.replace('{s}', suitName).replace('{t}', `${trumpSymbol(tr, d)} ${d.suits[tr]}`);
    return d.hintFree.replace('{s}', suitName);
  })();

  function togglePick(c: Card) {
    setPicked((p) => (p.some((x) => sameCard(x, c)) ? p.filter((x) => !sameCard(x, c)) : p.length < 2 ? [...p, c] : p));
  }

  const passerSeat = [0, 1, 2].find((p) => p !== buyer && h.defence[p] === false);
  const passerName = passerSeat === undefined ? '' : name(passerSeat);
  const lonePlayer =
    game.phase === 'play' && buyer !== null && !h.allPass && [0, 1, 2].filter((p) => p !== buyer && h.defence[p]).length === 1;
  // Quota shown when asking the human to defend. If the first defender already passed, the human would defend alone
  // and owes the combined quota (same as the end-of-hand recap target).
  const defenceQuota = (() => {
    if (game.phase !== 'defence' || buyer === null || !h.contract) return 0;
    const q = defenderQuotas(h.contract.tricks);
    const first = firstDefender(buyer);
    if (h.turn === first) return q[0];
    return h.defence[first] === false ? q[0] + q[1] : q[1];
  })();
  // human is first to answer: the other defender may still pass, which would raise the human's quota to the combined one
  const defenceAloneQuota =
    game.phase === 'defence' && buyer !== null && h.contract && h.turn === firstDefender(buyer)
      ? defenderQuotas(h.contract.tricks)[0] + defenderQuotas(h.contract.tricks)[1]
      : null;
  const showAloneQuota = defenceAloneQuota !== null && defenceAloneQuota !== defenceQuota;
  const isOut = (s: number) => game.phase === 'play' && buyer !== null && !h.allPass && h.defence[s] === false;

  /** Where seat `s`'s cards fly in from: the dealer's seat, dealt clockwise starting after the dealer. */
  const dealFrom = (s: number): DealFrom => {
    const dl = h.dealer;
    const o = (s - dl + 2) % 3;
    const V: Record<string, [string, string]> = {
      '0-1': ['22vw', '45vh'], '0-2': ['-22vw', '45vh'],
      '1-0': ['-30vw', '-45vh'], '1-2': ['-40vw', '0px'],
      '2-0': ['30vw', '-45vh'], '2-1': ['40vw', '0px'],
    };
    const [fx, fy] = s === dl ? ['0px', '-80px'] : V[`${dl}-${s}`];
    return { fx, fy, o };
  };

  const seatView = (s: number) => {
    const showFaces = visible.includes(s);
    const isTurn = who >= 0 && h.turn === s && game.phase !== 'handOver' && game.phase !== 'gameOver';
    const cards = h.hands[s];
    const clickPlay = game.phase === 'play' && myTurn && h.turn === s && !locked;
    const winner = stale && h.trickNo > 0 ? h.lastTrick?.winner : undefined;
    return (
      <div key={s} className={`seat ${POS[s]} ${isTurn ? 'turn' : ''}`}>
        <div className={`plate ${winner === s ? 'pulse' : ''}`} key={winner === s ? `w${h.trickNo}` : 'p'}>
          <span className="avatar">{avatarOf(s)}</span>
          <div className="who">
            <strong>{name(s)}</strong>
            {h.dealer === s && (
              <span key={`dl${game.handNo}`} className="tag dealer">
                {d.dealer}
              </span>
            )}
            {buyer === s && <span className="tag buyer">{d.buyer}</span>}
            {status[s] && game.phase !== 'play' && <span className="tag status">{status[s]}</span>}
            {partner === s && <span className="tag partner">{d.partnerHand}</span>}
          </div>
          {winner === s && <span className="plus">+1</span>}
          <div className="nums">
            {d.kasa}: <b>{game.ledger.kasa[s]}</b> · {d.kapikia}: <b>{game.ledger.pts[s]}</b>
          </div>
          {(game.phase === 'play' || game.phase === 'handOver') && !h.allPass && buyer !== null && (
            <div className="nums">
              {d.tricksWon}: <b key={h.tricksWon[s]} className="bump">{h.tricksWon[s]}</b>
            </div>
          )}
          {h.allPass && game.phase !== 'bidding' && (
            <div className="nums">
              {d.tricksWon}: <b key={h.tricksWon[s]} className="bump">{h.tricksWon[s]}</b>
            </div>
          )}
        </div>
        {isOut(s) && s !== HUMAN ? (
          <CardBacks key={game.handNo} count={cards.length} out deal={dealFrom(s)} />
        ) : showFaces || s === HUMAN ? (
          <HandView
            dealKey={game.handNo}
            deal={dealFrom(s)}
            cards={game.phase === 'discard' && s === buyer && myTurn ? h.hands[s] : cards}
            legal={isOut(s) ? [] : clickPlay ? legalNow : undefined}
            selected={game.phase === 'discard' && s === HUMAN ? picked : undefined}
            onPick={
              game.phase === 'discard' && s === HUMAN && myTurn
                ? togglePick
                : clickPlay
                  ? (c) => dispatch({ type: 'play', card: c })
                  : undefined
            }
            small={s !== HUMAN}
          />
        ) : (
          <CardBacks key={game.handNo} count={cards.length} deal={dealFrom(s)} />
        )}
      </div>
    );
  };

  const last = history[history.length - 1];
  const recap = (game.phase === 'handOver' || game.phase === 'gameOver') && last && last.no === game.handNo && last.dk ? last : null;
  const Recap = () => {
    if (!recap) return null;
    const sgn = (n: number) => (n > 0 ? `+${n}` : `${n}`);
    const cls = (n: number, goodWhenNegative: boolean) => (n === 0 ? '' : (n < 0) === goodWhenNegative ? 'good' : 'bad');
    const quotas = recap.contract && recap.buyer !== null ? defenderQuotas(recap.contract.tricks) : null;
    const fd = recap.buyer !== null ? firstDefender(recap.buyer) : -1;
    const role = (p: number) => {
      if (recap.buyer === null) return '';
      if (p === recap.buyer) return d.buyer;
      return recap.defence?.[p] === false ? d.recapPassed : d.recapDefender;
    };
    const target = (p: number) => {
      if (!recap.contract || recap.buyer === null) return '';
      if (p === recap.buyer) return String(recap.contract.tricks);
      if (recap.defence?.[p] === false || !quotas) return '–';
      const lone = recap.defence?.filter((x, i) => i !== recap.buyer && x === true).length === 1;
      return String(lone ? quotas[0] + quotas[1] : p === fd ? quotas[0] : quotas[1]);
    };
    return (
      <table className="recap">
        <thead>
          <tr>
            <th />
            <th>{d.tricksWon}</th>
            {recap.buyer !== null && <th>{d.recapTarget}</th>}
            <th>{d.kasa}</th>
            <th>{d.kapikia}</th>
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2].map((p) => (
            <tr key={p}>
              <td>
                {avatarOf(p)} {name(p)} <small>{role(p)}</small>
              </td>
              <td>{recap.tricks[p]}</td>
              {recap.buyer !== null && <td>{target(p)}</td>}
              <td className={cls(recap.dk![p], true)}>{recap.dk![p] === 0 ? '–' : sgn(recap.dk![p])}</td>
              <td className={cls(recap.dp![p], false)}>{recap.dp![p] === 0 ? '–' : sgn(recap.dp![p])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };
  // γλύφω: in a contract hand a non-buyer's kasa only drops when the buyer (kasa 0) licks it.
  const licks =
    recap && recap.buyer !== null
      ? [0, 1, 2]
          .filter((p) => p !== recap.buyer && recap.dk![p] < 0)
          .map((p) => d.lick.replace('{buyer}', name(recap.buyer!)).replace('{n}', String(-recap.dk![p])).replace('{name}', name(p)))
      : [];

  const result = game.phase === 'handOver' || game.phase === 'gameOver' ? describeResult(game, d, name) : null;

  return (
    <div className="app">
      <header>
        <h1>
          <span className="logo">♠</span> {d.title}
        </h1>
        <div className="info">
          <span className="chip">
            {d.handNo} {game.handNo}
          </span>
          {h.contract && buyer !== null && game.phase !== 'discard' && (
            <span className="chip gold">
              {d.contract}: <b>{contractLabel(h.contract, d)}</b> · {name(buyer)}
            </span>
          )}
          {h.allPass && game.phase === 'play' && <span className="chip">{d.allPass}</span>}
          {(game.phase === 'play' || game.phase === 'handOver') && playedTricks.length > 0 && (
            <button className="chip tricks-btn" onClick={() => setShowTricks(true)}>
              ↺ {d.playedTricks} ({playedTricks.length})
            </button>
          )}
        </div>
        <div className="controls">
          <button onClick={() => setShowHistory((v) => !v)}>{d.history}</button>
          <button onClick={() => setShowRules(true)}>{d.rules}</button>
          <button onClick={() => setShowSettings((v) => !v)} aria-label={d.settings}>
            ⚙ {d.settings}
          </button>
        </div>
        {showSettings && (
          <div className="settings">
            <label className="row">
              <span>{d.level}</span>
              <select value={level} onChange={(e) => setLevel(e.target.value as Level)}>
                <option value="easy">{d.easy}</option>
                <option value="medium">{d.medium}</option>
                <option value="hard">{d.hard}</option>
              </select>
            </label>
            <label className="row">
              <span>Language / Γλώσσα</span>
              <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
                <option value="el">Ελληνικά</option>
                <option value="en">English</option>
              </select>
            </label>
            <label className="row">
              <span>{d.theme}</span>
              <select value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
                <option value="kafeneio">{d.themeKafeneio}</option>
                <option value="aegean">{d.themeAegean}</option>
              </select>
            </label>
            <label className="row toggle">
              <span>
                {d.showOpen}
                <small>{d.showOpenHint}</small>
              </span>
              <input type="checkbox" checked={settings.showOpen} onChange={(e) => setSettings({ ...settings, showOpen: e.target.checked })} />
            </label>
            <label className="row toggle">
              <span>
                {d.controlBoth}
                <small>{d.controlBothHint}</small>
              </span>
              <input type="checkbox" checked={settings.controlBoth} onChange={(e) => setSettings({ ...settings, controlBoth: e.target.checked })} />
            </label>
            <label className="row toggle">
              <span>
                {d.hints}
                <small>{d.hintsHint}</small>
              </span>
              <input type="checkbox" checked={settings.hints} onChange={(e) => setSettings({ ...settings, hints: e.target.checked })} />
            </label>
            <label className="row toggle">
              <span>{d.sound}</span>
              <input type="checkbox" checked={settings.sound} onChange={(e) => setSettings({ ...settings, sound: e.target.checked })} />
            </label>
            <label className="row toggle">
              <span>{d.vibrate}</span>
              <input type="checkbox" checked={settings.vibrate} onChange={(e) => setSettings({ ...settings, vibrate: e.target.checked })} />
            </label>
            <div className="row">
              <small>
                {d.version}: {APP_VERSION}
              </small>
            </div>
            <div className="row">
              <button
                onClick={() => {
                  setDialog('edit');
                  setShowSettings(false);
                }}
              >
                {profile?.avatar ?? '🧑'} {d.editPlayer}
              </button>
            </div>
            <div className="row">
              <button onClick={openNewGame}>{d.newGame}</button>
              <button onClick={() => setShowSettings(false)}>{d.close}</button>
            </div>
          </div>
        )}
      </header>

      <main className="table">
        {[1, 2, 0].map(seatView)}
        <div className="center">
          <div className="decl">
        {game.phase === 'bidding' && myTurn && (
          <>
            <h3>{d.yourBid}</h3>
            <p className="hint">{d.gridHint}</p>
            <ContractGrid d={d} minRank={h.high ? contractRank(h.high) + 1 : 0} onPick={(c) => dispatch({ type: 'bid', contract: c })} />
            <button className="primary" onClick={() => dispatch({ type: 'pass' })}>
              {d.pass}
            </button>
          </>
        )}
        {game.phase === 'discard' && myTurn && (
          <>
            <p>{d.discardPrompt}</p>
            <p className="hint">{d.gridHint}</p>
            <ContractGrid
              d={d}
              minRank={contractRank(h.contract!)}
              selected={finalContract ?? h.contract}
              onPick={setFinalContract}
            />
            <button
              className="primary"
              disabled={picked.length !== 2}
              onClick={() => dispatch({ type: 'discard', cards: [picked[0], picked[1]], contract: finalContract ?? h.contract! })}
            >
              {d.confirm}: {contractLabel(finalContract ?? h.contract!, d)}
            </button>
          </>
        )}
        {game.phase === 'defence' && myTurn && buyer !== null && (
          <>
            <p>
              {d.defendPrompt} {d.contract} {contractLabel(h.contract!, d)} ({name(buyer)}).{' '}
              {d.quota}: {defenceQuota}
              {showAloneQuota && ` (${d.quotaAlone.replace('{n}', String(defenceAloneQuota))})`}
            </p>
            <button className="primary" onClick={() => dispatch({ type: 'defend', play: true })}>
              {d.play}
            </button>
            <button onClick={() => dispatch({ type: 'defend', play: false })}>{d.pass}</button>
          </>
        )}
          </div>
          <div className="trick">
            {trickToShow.map((c, i) => {
              const isWin = stale && h.lastTrick?.winner === trickSeats[i];
              return (
                <div
                  key={`${h.trickNo}-${i}`}
                  className={`played ${POS[trickSeats[i]]} ${stale ? `sweep to-${POS[h.lastTrick?.winner ?? 0]}` : ''}`}
                >
                  <CardView card={c} win={isWin} />
                </div>
              );
            })}
          </div>
          {lonePlayer && (
            <div className="note">
              {d.lonePlay.replace('{name}', passerName)}
            </div>
          )}
          {game.phase === 'play' && myTurn && (
            <div className="note yourturn">
              <b>{d.yourTurn}</b> · {playHint ?? d.playCard}
            </div>
          )}
          {who >= 0 && !myTurn && game.phase !== 'handOver' && (
            <div className="note">
              {name(who)} {d.waiting}
            </div>
          )}
        </div>
        {result && (
          <div className="result-wrap">
            <div className="result-card">
            <h3>{game.phase === 'gameOver' ? d.gameOver : d.handOver}</h3>
            <p>{result}</p>
            {recap && <Recap />}
            {licks.map((t) => (
              <p key={t} className="lick-note">
                {t}
              </p>
            ))}
            {game.phase === 'gameOver' && (
              <p>
                <b>{d.finalScore}:</b>{' '}
                {[0, 1, 2]
                  .slice()
                  .sort((a, b) => game.ledger.pts[b] - game.ledger.pts[a])
                  .map((p, i) => `${i === 0 ? '🏆 ' : ''}${name(p)} ${game.ledger.pts[p] > 0 ? '+' : ''}${game.ledger.pts[p]}`)
                  .join(' · ')}
              </p>
            )}
            {game.phase === 'handOver' ? (
              <button className="primary" onClick={() => dispatch({ type: 'nextHand' })}>
                {d.nextHand}
              </button>
            ) : (
              <button className="primary" onClick={openNewGame}>
                {d.newGame}
              </button>
            )}
          </div>
          </div>
        )}
      </main>

      {showHistory && (
        <section className="panel history">
          <h3>{d.history}</h3>
          {history.length === 0 ? (
            <p>—</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>{d.contract}</th>
                  <th>{d.result}</th>
                  <th>{d.tricksWon}</th>
                  <th>{d.kasa}</th>
                  <th>{d.kapikia}</th>
                </tr>
              </thead>
              <tbody>
                {history.slice().reverse().map((e) => (
                  <tr key={e.no}>
                    <td>{e.no}</td>
                    <td>{e.contract && e.buyer !== null ? `${contractLabel(e.contract, d)} (${name(e.buyer)})` : d.allPassResult}</td>
                    <td>{outcomeWord(e.outcome, d)}</td>
                    <td>{e.tricks.join(' / ')}</td>
                    <td>{e.kasa.join(' / ')}</td>
                    <td>{e.pts.join(' / ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {!profile && (
        <ProfileDialog
          d={d}
          mode="welcome"
          initial={{ name: '', avatar: '🧑' }}
          controlBoth={settings.controlBoth}
          opponents={opponents}
          onReroll={() => setOpponents(randomOpponents())}
          onSave={(p, both) => {
            saveProfile(p);
            setSettings((st) => ({ ...st, controlBoth: both }));
          }}
        />
      )}
      {profile && dialog === 'newgame' && (
        <ProfileDialog
          d={d}
          mode="newgame"
          initial={profile}
          controlBoth={settings.controlBoth}
          opponents={pending}
          onReroll={() => setPending(randomOpponents())}
          onCancel={() => setDialog(null)}
          onSave={(p, both) => {
            saveProfile(p);
            setSettings((st) => ({ ...st, controlBoth: both }));
            resetGame(pending);
            setDialog(null);
          }}
        />
      )}
      {profile && dialog === 'edit' && (
        <ProfileDialog
          d={d}
          mode="edit"
          initial={profile}
          controlBoth={settings.controlBoth}
          onCancel={() => setDialog(null)}
          onSave={(p) => {
            saveProfile(p);
            setDialog(null);
          }}
        />
      )}

      {showTricks && (
        <TrickHistory d={d} tricks={playedTricks} trump={h.contract?.trump ?? 'N'} name={name} onClose={() => setShowTricks(false)} />
      )}

      {showRules && (
        <div className="modal" onClick={() => setShowRules(false)}>
          <div className="modal-body" onClick={(e) => e.stopPropagation()}>
            <h2>{d.rules}</h2>
            <ul>{d.rulesText.map((t) => <li key={t}>{t}</li>)}</ul>
            <p className="suits">
              {(['S', 'C', 'D', 'H', 'N'] as const).map((t) => `${trumpSymbol(t, d)} ${d.suits[t]}`).join('  ·  ')}
            </p>
            <button onClick={() => setShowRules(false)}>{d.closeRules}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function outcomeWord(key: string, d: ReturnType<typeof getDict>): string {
  return key === 'made' ? d.made : key === 'solo down' ? d.solo : key === 'down' ? d.down : key === 'allpass' ? d.allPassResult : d.defendersPassed;
}

function describeResult(g: GameState, d: ReturnType<typeof getDict>, name: (s: number) => string): string {
  const h = g.hand;
  const tricks = h.tricksWon.map((t, i) => `${name(i)}: ${t}`).join(', ');
  if (h.allPass) return `${d.allPassResult} — ${tricks}`;
  const key = g.message.replace('Buyer ', '');
  const word =
    key === 'made' ? d.made : key === 'solo down' ? d.solo : key === 'down' ? d.down : d.defendersPassed;
  return `${name(h.buyer!)} ${contractLabel(h.contract!, d)}: ${word}. ${key === 'defenders passed' ? '' : tricks}`;
}
