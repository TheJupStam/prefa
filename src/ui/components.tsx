import { useEffect, useState, type CSSProperties } from 'react';
import type { Card, Suit } from '../engine/cards';
import { sameCard, sortHand } from '../engine/cards';
import { TRUMP_ORDER, contractRank, contractValue, type Contract, type Trump } from '../engine/contracts';
import type { Dict } from './i18n';

export const SUIT_SYMBOL: Record<Suit, string> = { C: '♣', S: '♠', D: '♦', H: '♥' };
const RANK_LABEL: Record<number, string> = { 7: '7', 8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
const SUIT_FILE: Record<Suit, string> = { C: 'club', S: 'spade', D: 'diamond', H: 'heart' };
const RANK_FILE: Record<number, string> = { 7: '7', 8: '8', 9: '9', 10: '10', 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' };

export const trumpSymbol = (t: Trump, d: Dict) => (t === 'N' ? d.nt : SUIT_SYMBOL[t]);
export const shortTrump = (t: Trump, d: Dict) => (t === 'N' ? d.ntShort : SUIT_SYMBOL[t]);
export const contractLabel = (c: Contract, d: Dict) => `${c.tricks}${shortTrump(c.trump, d)}`;

const base = import.meta.env.BASE_URL;
const faceUrl = (c: Card) => `${base}cards/${SUIT_FILE[c.suit]}${RANK_FILE[c.rank]}.svg`;
const backUrl = `${base}cards/back.svg`;

export function CardView({
  card,
  onClick,
  disabled,
  selected,
  small,
  dim,
  win,
  style,
}: {
  card: Card;
  onClick?: () => void;
  disabled?: boolean;
  selected?: boolean;
  small?: boolean;
  dim?: boolean;
  win?: boolean;
  style?: CSSProperties;
}) {
  const cls = ['card', small ? 'small' : '', selected ? 'selected' : '', dim ? 'dim' : '', win ? 'win' : '', onClick && !disabled ? 'clickable' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <button
      className={cls}
      style={style}
      onClick={onClick}
      disabled={disabled || !onClick}
      aria-label={`${RANK_LABEL[card.rank]}${SUIT_SYMBOL[card.suit]}`}
    >
      <span className="face">
        <img src={faceUrl(card)} alt="" draggable={false} />
      </span>
    </button>
  );
}

export interface PlayedTrick {
  cards: Card[];
  seats: number[];
  winner: number;
}

/** Every trick played so far this hand, newest first, with the winning card highlighted. */
export function TrickHistory({
  d,
  tricks,
  trump,
  name,
  onClose,
}: {
  d: Dict;
  tricks: PlayedTrick[];
  trump: Trump;
  name: (seat: number) => string;
  onClose: () => void;
}) {
  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-body tricklog" onClick={(e) => e.stopPropagation()}>
        <h2>{d.playedTricks}</h2>
        <p className="suits">
          {d.trump}: {trumpSymbol(trump, d)}
        </p>
        {tricks.length === 0 ? (
          <p>—</p>
        ) : (
          <ol className="tricks">
            {tricks
              .map((t, i) => ({ t, no: i + 1 }))
              .reverse()
              .map(({ t, no }) => (
                <li key={no}>
                  <span className="no">{no}</span>
                  <span className="cards">
                    {t.cards.map((c, i) => (
                      <span key={i} className={`mini${t.seats[i] === t.winner ? ' won' : ''}`}>
                        <img src={faceUrl(c)} alt={`${RANK_LABEL[c.rank]}${SUIT_SYMBOL[c.suit]}`} draggable={false} />
                        <small>{name(t.seats[i])}</small>
                      </span>
                    ))}
                  </span>
                  <span className="winner">🏆 {name(t.winner)}</span>
                </li>
              ))}
          </ol>
        )}
        <button onClick={onClose}>{d.close}</button>
      </div>
    </div>
  );
}

export interface DealFrom {
  fx: string;
  fy: string;
  o: number; // 0 = dealt first
}

const dealStyle = (deal?: DealFrom) =>
  deal ? ({ '--fx': deal.fx, '--fy': deal.fy, '--o': deal.o } as CSSProperties) : undefined;

/** True only for the first moments after mount (the deal). Deal animations must not replay when a card's
 *  position changes later (e.g. after a play or a re-sort), so they are switched off once the deal is over. */
function useDealing(): boolean {
  const [dealing, setDealing] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setDealing(false), 2200);
    return () => clearTimeout(t);
  }, []);
  return dealing;
}

export function CardBacks({ count, out, deal }: { count: number; out?: boolean; deal?: DealFrom }) {
  const dealing = useDealing();
  return (
    <div className={`backs${out ? ' out' : ''}${dealing ? ' dealing' : ''}`} style={dealStyle(deal)}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="card back small" style={{ ['--i' as string]: i }}>
          <img src={backUrl} alt="" draggable={false} />
        </span>
      ))}
    </div>
  );
}

export function HandView(props: HandProps) {
  return <HandInner key={props.dealKey} {...props} />;
}

interface HandProps {
  cards: Card[];
  legal?: Card[]; // if given, only these are clickable
  selected?: Card[];
  onPick?: (c: Card) => void;
  small?: boolean;
  dealKey?: number;
  deal?: DealFrom;
}

function HandInner({
  cards,
  legal,
  selected,
  onPick,
  small,
  deal,
}: HandProps) {
  const sorted = sortHand(cards);
  const mid = (sorted.length - 1) / 2;
  const dealing = useDealing();
  return (
    <div className={`hand${dealing ? ' dealing' : ''}${!small && sorted.length > 10 ? ' many' : ''}`} style={dealStyle(deal)}>
      {sorted.map((c, i) => {
        const ok = !legal || legal.some((l) => sameCard(l, c));
        const off = i - mid;
        const style = {
          '--rot': small ? '0deg' : `${off * 2.2}deg`,
          '--lift': small ? '0px' : `${Math.abs(off) * Math.abs(off) * 0.9}px`,
          '--i': i,
        } as CSSProperties;
        return (
          <CardView
            key={c.suit + c.rank}
            card={c}
            small={small}
            style={style}
            onClick={onPick ? () => onPick(c) : undefined}
            disabled={!ok}
            dim={!!legal && !ok}
            selected={selected?.some((s) => sameCard(s, c))}
          />
        );
      })}
    </div>
  );
}

/** 5x5 grid of all contracts. `minRank`: lowest selectable. */
export function ContractGrid({
  d,
  minRank,
  selected,
  onPick,
}: {
  d: Dict;
  minRank: number;
  selected?: Contract | null;
  onPick: (c: Contract) => void;
}) {
  return (
    <table className="grid">
      <thead>
        <tr>
          <th />
          {TRUMP_ORDER.map((t) => (
            <th key={t} className={t === 'D' || t === 'H' ? 'red' : ''}>
              {trumpSymbol(t, d)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {[6, 7, 8, 9, 10].map((k) => (
          <tr key={k}>
            <th>{k}</th>
            {TRUMP_ORDER.map((t) => {
              const c: Contract = { tricks: k as Contract['tricks'], trump: t };
              const ok = contractRank(c) >= minRank;
              const sel = selected && contractRank(selected) === contractRank(c);
              return (
                <td key={t}>
                  <button
                    className={`${sel ? 'sel' : ''} ${t === 'D' || t === 'H' ? 'redsuit' : ''}`}
                    disabled={!ok}
                    onClick={() => onPick(c)}
                    title={`${contractLabel(c, d)} — ${contractValue(c)}`}
                  >
                    <span className="bidname">
                      {k}
                      {shortTrump(t, d)}
                    </span>
                    <small className="bidval">{contractValue(c)}</small>
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
