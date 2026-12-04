# Defence and Trick Play Specification

## Purpose
Defines the defenders' play/pass decision and quotas, who takes part in the play, and the rules for playing and winning tricks. Implemented in `src/engine/contracts.ts`, `src/engine/tricks.ts` and `src/engine/game.ts`.

## Requirements

### Requirement: Defence decision
After the final declaration, each defender SHALL in turn say "play" (παίζω) or "pass" (πάσο), starting with the defender immediately after the buyer.

#### Scenario: Order of decisions
- **WHEN** the buyer is seat 0
- **THEN** seat 1 decides first and seat 2 decides second

### Requirement: Defender quotas
Each playing defender SHALL have a quota of tricks to take, set by the contract's trick count: 6 → 2 and 2; 7 → 2 and 1; 8 → 1 and 1; 9 → 1 and 1; 10 → 0 and 0. The first defender (after the buyer) SHALL have the first, larger quota. When only one defender plays, that defender's quota SHALL be the sum of both.

#### Scenario: Seven-trick contract, both defend
- **WHEN** the contract is 7♥ and both defenders play
- **THEN** the first defender must take 2 tricks and the second 1

#### Scenario: Lone defender
- **WHEN** the contract is 6♣ and only one defender plays
- **THEN** that defender must take 4 tricks

### Requirement: Both defenders pass
If both defenders pass, no cards SHALL be played and the buyer SHALL score the contract as made.

#### Scenario: Defenders pass
- **WHEN** both defenders say pass
- **THEN** the hand ends immediately and the buyer's kasa is lowered by the contract value

### Requirement: Passing defender stays out of play
A defender who passes SHALL take no part in the hand: their cards stay out of play, and a lone playing defender SHALL face the buyer alone in two-card tricks. The number of cards in each trick SHALL equal the number of active players (buyer plus playing defenders).

#### Scenario: Two-card tricks
- **WHEN** exactly one defender plays
- **THEN** each trick consists of one card from the buyer and one from that defender
- **AND** the passing defender's cards are never played or counted

### Requirement: Leading
The first trick SHALL be led by the first active player after the dealer. Each later trick SHALL be led by the winner of the previous trick.

#### Scenario: Trick winner leads
- **WHEN** a player wins a trick
- **THEN** that player leads the next trick

### Requirement: Following suit
A player SHALL follow the led suit if able; otherwise a player holding a trump SHALL play a trump (unless the contract is no-trump); otherwise any card MAY be played. A player is not required to overtake.

#### Scenario: Must follow suit
- **WHEN** hearts are led and a player holds a heart
- **THEN** only the player's hearts are legal

#### Scenario: Must trump when void
- **WHEN** hearts are led, the player has no hearts, and spades are trump and the player holds spades
- **THEN** only the player's spades are legal

#### Scenario: Free discard
- **WHEN** the player is void in the led suit and holds no trump (or the contract is no-trump)
- **THEN** any card is legal

### Requirement: Trick winner
The highest trump in the trick SHALL win; if no trump was played, the highest card of the led suit SHALL win.

#### Scenario: Trump beats led suit
- **WHEN** a trick contains an ace of the led suit and a low trump
- **THEN** the trump wins

### Requirement: Hand length
A hand SHALL consist of ten tricks. The hand ends after the tenth trick, or earlier when both defenders pass.

#### Scenario: Last trick
- **WHEN** the tenth trick is completed
- **THEN** the hand is scored
