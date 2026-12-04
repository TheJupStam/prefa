# Deck and Dealing Specification

## Purpose
Defines the 32-card deck, how a hand is dealt, and how seats and the dealer rotate. Implemented in `src/engine/cards.ts` and `src/engine/game.ts`.

## Requirements

### Requirement: Deck composition
The game SHALL use a 32-card deck made of four suits (spades, clubs, diamonds, hearts) with ranks 7, 8, 9, 10, J, Q, K, A, where rank order is 7 < 8 < 9 < 10 < J < Q < K < A.

#### Scenario: Fresh deck
- **WHEN** a new deck is created
- **THEN** it contains exactly 32 distinct cards, 8 per suit

### Requirement: Deal in two-card batches
Each hand SHALL be dealt to three players in batches of two cards, with the talon (κάτω) receiving its two cards after the first round, so that each player ends with 10 cards and the talon holds 2.

#### Scenario: Deal sizes
- **WHEN** a hand is dealt
- **THEN** each of the three hands has 10 cards, the talon has 2 cards, and no card appears twice

### Requirement: Seeded shuffling
Shuffling SHALL accept an injectable random source so that games and tests can be reproduced from a seed.

#### Scenario: Same seed, same deal
- **WHEN** two hands are created with the same seeded RNG
- **THEN** both deals are identical

### Requirement: Seats and dealer rotation
The game SHALL have three seats (the human at seat 0 and two computer opponents). Play SHALL proceed in one fixed direction, the first player to act in a hand SHALL be the player after the dealer, and the dealer SHALL advance one seat after each hand. The first dealer of a new game SHALL be chosen at random.

#### Scenario: Dealer advances
- **WHEN** a hand ends and the next hand is started
- **THEN** the dealer is the next seat in order and the hand number increases by one

### Requirement: Hand display order
Cards in a hand SHALL be sorted for display with suits alternating black and red as far as the suits present allow, and higher ranks first within a suit.

#### Scenario: Alternating suits
- **WHEN** a hand contains clubs, spades, diamonds and hearts
- **THEN** no two adjacent suit groups share a colour where avoidable
