# Scoring and Game End Specification

## Purpose
Defines the kasa/kapikia ledger, how contract and all-pass hands are scored, γλύφω, and when the game ends. Implemented in `src/engine/scoring.ts` and `src/engine/game.ts`. Several amounts are the project's own defaults where sources conflict (see `documentation/RULES.md`).

## Requirements

### Requirement: Ledger
Each player SHALL have a kasa (units, goal 0) and a net kapikia balance. One kasa unit is worth 10 kapikia. The kapikia balances across the three players SHALL always sum to zero. Every player's kasa SHALL start at 40 by default; the starting value is a configuration parameter of the engine (30 and 50 are supported) but is not exposed in the user interface.

#### Scenario: New game
- **WHEN** a game starts with the default configuration
- **THEN** all three kasa are 40 and all kapikia balances are 0

### Requirement: Contract made
If the buyer takes at least the declared number of tricks, the contract SHALL be made: the buyer's kasa is lowered by the contract value (extra tricks give nothing more), and the buyer pays each playing defender tricks-taken × contract value kapikia.

#### Scenario: Made contract
- **WHEN** the buyer makes a contract of value 4 and a playing defender took 3 tricks
- **THEN** the buyer's kasa drops by 4 and the buyer pays that defender 12 kapikia

### Requirement: Contract failed (μέσα)
If the buyer takes one trick fewer than declared, the buyer's kasa SHALL rise by the contract value. If the buyer is two or more tricks short (σόλο μέσα), the kasa SHALL rise by twice the value and all payments to defenders SHALL be doubled.

#### Scenario: One short
- **WHEN** the buyer takes 6 tricks on a 7-trick contract of value 7
- **THEN** the buyer's kasa rises by 7

#### Scenario: Two or more short
- **WHEN** the buyer takes 5 tricks on a 7-trick contract of value 7
- **THEN** the buyer's kasa rises by 14 and defender payments are doubled

### Requirement: Defender short of quota
A playing defender who takes fewer tricks than their quota SHALL pay the buyer instead of being paid: if short by one, (10 × value) − (own tricks × value) kapikia; if short by two or more, 20 × value kapikia. This is independent of whether the buyer made the contract, and does not change the buyer's kasa.

#### Scenario: Short by one
- **WHEN** a defender with quota 2 takes 1 trick against a contract of value 7
- **THEN** the defender pays the buyer 70 − 7 = 63 kapikia

#### Scenario: Short by two
- **WHEN** a defender with quota 2 takes no tricks against a contract of value 7
- **THEN** the defender pays the buyer 140 kapikia

### Requirement: Both defenders pass
When both defenders pass, the buyer's kasa SHALL be lowered by the contract value and no kapikia change hands.

#### Scenario: Declined contract
- **WHEN** both defenders pass on a contract of value 6
- **THEN** the buyer's kasa drops by 6 and all kapikia are unchanged

### Requirement: Kasa floor and γλύφω
A made contract SHALL never push the buyer's kasa below zero. Any part of the value that exceeds the buyer's remaining kasa SHALL be taken from the opponent with the largest kasa (repeating while value remains and opponents have kasa), and the buyer SHALL receive 10 kapikia per unit taken, paid by the opponent who lost the kasa.

#### Scenario: Licking
- **WHEN** a buyer with kasa 0 makes a contract of value 5 and an opponent has kasa 12
- **THEN** that opponent's kasa drops to 7 and the buyer receives 50 kapikia from that opponent

#### Scenario: Partial lick
- **WHEN** a buyer with kasa 2 makes a contract of value 5
- **THEN** the buyer's kasa drops to 0 and the remaining 3 units are taken from the largest opposing kasa

### Requirement: Game end and settlement
The game SHALL end when all three kasa reach zero. The final result SHALL be the kapikia ledger, which is zero-sum and shown to the player as the final score.

#### Scenario: Game over
- **WHEN** a hand is scored and every kasa equals 0
- **THEN** the game enters the game-over phase and the final kapikia are displayed

### Requirement: Hand result messages
After each scored hand the game SHALL record whether the buyer made the contract, went down (μπήκε μέσα), went down by two or more (σόλο μέσα), or whether the defenders passed.

#### Scenario: Result recorded
- **WHEN** a contract hand is scored
- **THEN** the hand result is one of made, down, solo down, or defenders passed
