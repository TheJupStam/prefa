export interface Profile {
  name: string;
  avatar: string;
}

export interface Opponent {
  name: string;
  avatar: string;
}

export const MAX_NAME = 16;

/** Avatars the human can pick from. */
export const AVATARS = [
  '🧑', '👨', '👩', '🧔', '👴', '👵', '🧓', '🥸',
  '😎', '🤠', '🎩', '🕶️', '🦊', '🐻', '🐼', '🦁',
  '🐯', '🐸', '🦉', '🐙', '🦄', '🐺', '🐵', '🐧',
];

type Gender = 'm' | 'f';
interface NameEntry {
  n: string;
  g: Gender;
}

// Short nicknames, plus the old guys and ladies of the kafeneio.
const NAMES: NameEntry[] = [
  { n: 'Τάκης', g: 'm' },
  { n: 'Σάκης', g: 'm' },
  { n: 'Μάκης', g: 'm' },
  { n: 'Λάκης', g: 'm' },
  { n: 'Φώτης', g: 'm' },
  { n: 'Στέλιος', g: 'm' },
  { n: 'Θανάσης', g: 'm' },
  { n: 'Μπάμπης', g: 'm' },
  { n: 'Κυρ Νίκος', g: 'm' },
  { n: 'Κυρ Γιάννης', g: 'm' },
  { n: 'Κυρ Στάθης', g: 'm' },
  { n: 'Κύριος Βαγγέλης', g: 'm' },
  { n: 'Μάστρο Μιχάλης', g: 'm' },
  { n: 'Μπάρμπα Θανάσης', g: 'm' },
  { n: 'Καπετάν Αργύρης', g: 'm' },
  { n: 'Καπετάν Μπάμπης', g: 'm' },
  { n: 'Παππούς Λευτέρης', g: 'm' },
  { n: 'Γερο-Δήμος', g: 'm' },
  { n: 'Σούλα', g: 'f' },
  { n: 'Κούλα', g: 'f' },
  { n: 'Βούλα', g: 'f' },
  { n: 'Τούλα', g: 'f' },
  { n: 'Ρούλα', g: 'f' },
  { n: 'Κική', g: 'f' },
  { n: 'Λίτσα', g: 'f' },
  { n: 'Μαίρη', g: 'f' },
  { n: 'Κυρά Δέσποινα', g: 'f' },
  { n: 'Κυρία Ελένη', g: 'f' },
  { n: 'Γιαγιά Κατίνα', g: 'f' },
];

const MALE_AVATARS = ['👴', '🧔', '🥸', '🧓', '🎩', '🤠'];
const FEMALE_AVATARS = ['👵', '👩', '🧓'];

const pick = <T,>(arr: readonly T[], rng: () => number): T => arr[Math.floor(rng() * arr.length)];

/** Two different random opponents. */
export function randomOpponents(rng: () => number = Math.random): [Opponent, Opponent] {
  const first = pick(NAMES, rng);
  let second = pick(NAMES, rng);
  while (second.n === first.n) second = pick(NAMES, rng);
  const toOpp = (e: NameEntry, avoid?: string): Opponent => {
    const pool = (e.g === 'f' ? FEMALE_AVATARS : MALE_AVATARS).filter((a) => a !== avoid);
    return { name: e.n, avatar: pick(pool.length ? pool : MALE_AVATARS, rng) };
  };
  const a = toOpp(first);
  return [a, toOpp(second, a.avatar)];
}

export const cleanName = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);

export const ALL_OPPONENT_NAMES = NAMES.map((e) => e.n);
