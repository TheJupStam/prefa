# Prefa (Πρέφα) – Browser Game: Research & Plan

Status: DRAFT – awaiting answers to open questions (bottom).

## 1. What the game is

Trick-taking game for 3 players (a 4th may sit out as dealer, "τεμπέλης"). 32-card deck (7–A), 10 cards each + 2 face-down talon.
Greek Prefa is a relative of Russian Preferans and Austrian Préférence. Sources on Greek rules are patchy; details below are
marked **[confirmed]** (sources agree) or **[?]** (sources conflict / unclear).

## 2. Rules we understand

### Deal
- 32 cards, rank 7<8<9<10<J<Q<K<A. Dealt in 2s, 10 each, 2 to the talon. [confirmed]

### Bidding
- Contract = number of tricks (6–10) + trump suit or no-trump (άχρωμα). [confirmed]
- Suit ladder, low→high (Greek): ♣ < ♠ < ♦ < ♥ < NT. (Russian is ♠<♣<♦<♥.) [confirmed in Greek sources]
- Each bid must outrank the previous; pass is final. [confirmed]
- Winner takes talon (12 cards), discards 2, and may raise the contract. [confirmed]
- Special: "Πρέφα" highest bid (ends auction), "και οι άσοι" (4 aces bonus). [? only Greek Wikipedia]
- All pass → hand played with reversed goal (avoid tricks). Scoring [?]. (Russian: "raspasy")

### Defence
- Defenders must jointly take 10 − contract tricks. Minimum quotas: 6 → 2+2, 7 → 2+1, 8/9 → 1+1. [confirmed]
- Each defender may play or pass (Russian terms: whist / pass / half-whist). Exact Greek options [?]

### Trick play
- Must follow suit; if void, must trump if able; highest trump wins, else highest of led suit. [confirmed]
- Not forced to overtake. Winner leads next.

### Scoring – two competing systems
**Greek (κάσα / καπίκια):** each player starts with a kasa of 30 or 40 [?]; making a contract reduces your kasa by its value,
failing raises it ("μέσα"); defenders are paid in kapikia per trick; goal: reach 0. Many details unclear (γλύφω, penalties,
overtricks, all-pass).
Value table (unverified, possibly garbled): 6 tricks → 2/3/4/5/6 for ♣/♠/♦/♥/NT; 7 → 7,7,7,7,8; 8 → 8,8,8,8,9; 9 → 9..10; 10 → 10.

**Russian (pool / mountain / whist):** fully specified (see pagat/Wikipedia "Preferans", Sochi scoring): contract values 6→2, 7→4,
8→6, 9→8, 10→10, misère→10; pool/dump/whist with 10:1 ratio; settlement with "American aid". Well documented, easy to implement.

## 3. Proposed architecture

- **Stack:** TypeScript + Vite, framework-free or React for UI; no backend; state in localStorage.
- **Engine (pure TS, no DOM, fully unit-tested – Vitest):**
  - `cards` (deck, shuffle w/ seedable RNG, ranks/suits)
  - `rules` (legal plays, trick winner, bid ladder, quotas)
  - `game` state machine: Deal → Bidding → Talon/Discard → Declare → Defence choice → Play → Score
  - `scoring` (pluggable ruleset: greek | sochi | leningrad)
- **AI (pure TS):**
  - Bidding: hand evaluation (trump length, high cards, sure tricks) → max bid
  - Discard: void/short-suit heuristics
  - Play: Monte-Carlo / determinized sampling (sample opponents' hidden cards consistent with play so far, simulate with a
    heuristic policy) – the standard approach for imperfect-info trick games; difficulty = number of samples
  - Defender decision (play/pass) via same simulation
- **UI:** table with 3 seats, your hand fanned at the bottom, bidding panel, score sheet view, card SVGs/CSS, animations,
  Greek/English language toggle, rules help page.

## 4. Milestones
1. Engine: cards, deal, trick play, legal-move rules + tests
2. Bidding + talon + contract declaration + defence choices
3. Scoring (chosen ruleset) + full-game loop + settlement
4. Basic AI (heuristic) → playable end-to-end in console/test harness
5. UI: table, hand, trick animation, bidding panel, score sheet
6. Stronger AI (Monte-Carlo), difficulty levels
7. Polish: i18n (EL/EN), save/resume, undo-hint, rules page, mobile layout
8. Playtest, balance AI, bug-fix

## 5. Decisions (from user)
- Scoring: Greek kasa/kapikia (ruleset kept pluggable internally).
- House rules: unknown – use best-documented defaults, make them configurable options.
- Stack: TypeScript + Vite + React, no backend.
- UI: Greek + English toggle; strong AI with difficulty levels.

## 6. Still to resolve during implementation
Exact kasa-scoring details (starting kasa 30 vs 40, penalty for down 2+, overtricks, γλύφω, all-pass scoring, κόντρα,
verified contract-value table). Plan: fetch Greek Wikipedia raw text + Stratosgear remaining parts, then fix defaults in a
`RULES.md` and expose as settings.
