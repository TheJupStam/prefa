# Prefa (Πρέφα) – Browser Game: Plan & Status

Status: **Playable and deployed** at https://prefa.vercel.app. Now in polish / playtesting. Last updated 2026-12-02.

## 1. What the game is

Trick-taking game for 3 players. 32-card deck (7–A), 10 cards each + 2 face-down talon. Greek Prefa is a relative of
Russian Preferans and Austrian Préférence. Sources on Greek rules are patchy; the rules we implemented, with our choices
where sources conflict, are in [RULES.md](RULES.md).

## 2. Architecture (as built)

- **Stack:** TypeScript + Vite + React, no backend. State autosaved to localStorage. Hosted on Vercel (with Web Analytics).
- **Engine** (`src/engine`, pure TS, Vitest): `cards`, `contracts`, `tricks`, `scoring`, `game` state machine
  (deal → bidding → talon/discard → declare → defence → play → score).
- **AI** (`src/ai`, pure TS, tested): heuristic bidding/discard/defence plus determinized sampling for card play.
  Three difficulty levels (easy / medium / hard). Defend margin tuned 30 → 10 so the AI defends ~30% of contracts.
- **UI** (`src/ui`, `src/App.tsx`): 3-seat table, fanned hand, prompts in the middle of the table, score sheet,
  EL/EN i18n, player profile (name, avatar, random Greek opponent names), new-game dialog, mobile layout.
- **Bench** (`bench/`, `npm run bench`): full-game AI benchmarks for balancing.

## 3. Milestones

| # | Milestone | Status |
|---|---|---|
| 1 | Engine: cards, deal, trick play, legal moves + tests | ✅ Done |
| 2 | Bidding, talon, declaration, defence choices | ✅ Done |
| 3 | Scoring (kasa/kapikia), full-game loop, settlement | ✅ Done |
| 4 | Heuristic AI, end-to-end playable | ✅ Done |
| 5 | UI: table, hand, bidding panel, score sheet | ✅ Done |
| 6 | Stronger AI (determinized sampling), difficulty levels | ✅ Done (still being tuned) |
| 7 | Polish: EL/EN, autosave, rules, mobile, animations | ✅ Mostly done (see below) |
| 8 | Playtest, balance AI, bug-fix | 🔄 In progress (issues via GitHub) |

### Recent work
- Deal animation from the dealer's seat with a labelled dealer tag; only runs right after a deal.
- End-of-hand result + recap (tricks vs needed, kasa/kapikia change) as a table overlay.
- Bidding / discard / defence prompts moved to the middle of the table so the hand stays visible.
- Declaration pane sized so opponents' name plates stay visible.
- Options: see opponents' cards, play both defenders yourself.
- Defence rules: a passing defender's cards stay out of play; a lone defender plays 2-card tricks vs the buyer.
- Player customisation, README, issue forms, Vercel Analytics.

## 4. Decisions
- Scoring: Greek kasa/kapikia (ruleset kept pluggable internally).
- House rules unknown → best-documented defaults, configurable where sensible (e.g. starting kasa 30/40/50).
- Stack: TypeScript + Vite + React, no backend.
- UI: Greek + English; AI with difficulty levels.

## 5. Open items / next steps
- **Rules still unverified** (defaults chosen in RULES.md): γλύφω payout, all-pass scoring amounts, who pays when buyer and
  defender both fail, overtricks, starting kasa.
- **Not in v1** (deliberately): "Πρέφα" bid, "και οι άσοι" bonus, κόντρα, τεμπέλης (4th player), "τα παίρνω".
- Continue AI balancing with `npm run bench`, especially the hard level.
- Triage player-reported issues (rule differences are welcome; Prefa has many house variants).
- Keep this plan and RULES.md in sync when rules or defaults change.
