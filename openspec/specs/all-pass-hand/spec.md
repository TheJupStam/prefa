# All-Pass Hand (Μιζέρια) Specification

## Purpose
Defines what happens when all three players pass in the auction. Implemented in `src/engine/game.ts` and `src/engine/scoring.ts`. The scoring amounts are project defaults because sources are unclear.

## Requirements

### Requirement: Misery play
When all players pass, the hand SHALL be played without a talon pickup, in no-trump, with all three players active, and the goal SHALL be to avoid taking tricks. The hand is called μιζέρια and SHALL be announced as such in the interface.

#### Scenario: All pass
- **WHEN** all three players pass during the auction
- **THEN** play starts immediately in no-trump with the player after the dealer leading

### Requirement: Misery scoring
After an all-pass hand, each player's kasa SHALL rise by the number of tricks they took multiplied by the stake, and a player who took no tricks SHALL have their kasa lowered by the stake (never below zero). No kapikia change hands.

#### Scenario: Tricks add kasa
- **WHEN** a player takes 4 tricks in an all-pass hand with stake 1
- **THEN** that player's kasa rises by 4

#### Scenario: Clean hand
- **WHEN** a player takes no tricks with stake 2
- **THEN** that player's kasa drops by 2, to a minimum of 0

### Requirement: Doubling stake
The stake SHALL be 1 for the first all-pass hand and double for each consecutive all-pass hand (1, 2, 4, …). Any hand with a bidder SHALL reset the streak.

#### Scenario: Consecutive misery
- **WHEN** two all-pass hands occur in a row
- **THEN** the second is scored with stake 2

#### Scenario: Streak reset
- **WHEN** a hand with a buyer is played after an all-pass hand
- **THEN** the next all-pass hand is scored with stake 1 again
