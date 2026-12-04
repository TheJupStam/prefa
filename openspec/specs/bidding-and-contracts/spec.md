# Bidding and Contracts Specification

## Purpose
Defines the contract ladder, contract values, the auction, and the buyer's talon pickup, discard and final declaration. Implemented in `src/engine/contracts.ts` and `src/engine/game.ts`.

## Requirements

### Requirement: Contract ladder
A contract SHALL consist of a trick count (6 to 10) and a trump (spades, clubs, diamonds, hearts, or no-trump "Άχροα"). Suits SHALL rank spades < clubs < diamonds < hearts < no-trump, and the bid ladder SHALL order contracts first by trick count and then by trump rank, giving 25 contracts from 6♠ (lowest) to 10NT (highest).

#### Scenario: Ladder order
- **WHEN** contracts are compared
- **THEN** 6♠ < 6♣ < 6♦ < 6♥ < 6NT < 7♠ and 10NT is the highest

### Requirement: Contract values
Each contract SHALL have a value in kasa units, used both for the kasa change and as the kapikia rate per trick:

| Tricks | ♠ | ♣ | ♦ | ♥ | NT |
|---|---|---|---|---|---|
| 6 | 2 | 3 | 4 | 5 | 6 |
| 7 | 7 | 7 | 7 | 7 | 8 |
| 8 | 8 | 8 | 8 | 8 | 9 |
| 9 | 9 | 9 | 9 | 9 | 10 |
| 10 | 10 | 10 | 10 | 10 | 10 |

#### Scenario: Value lookup
- **WHEN** the value of 6♦ is requested
- **THEN** it is 4
- **AND** the value of 9NT is 10

### Requirement: Auction
Bidding SHALL start with the player after the dealer and proceed in seat order. A player MAY bid any contract strictly higher on the ladder than the current high bid, or pass. A pass SHALL be final for that hand. The auction SHALL end when the high-bid holder is the only player who has not passed, or when all three players have passed.

#### Scenario: Bid must be higher
- **WHEN** the high bid is 7♥ and a player attempts to bid 7♦
- **THEN** the action is rejected

#### Scenario: Auction won
- **WHEN** one player has bid and both others have passed
- **THEN** that player becomes the buyer (αγοραστής) and the hand moves to the discard phase

#### Scenario: Everyone passes
- **WHEN** all three players pass without any bid
- **THEN** the hand is played as an all-pass hand (see the all-pass-hand capability)

### Requirement: Talon pickup and discard
The buyer SHALL take the two talon cards into their hand (12 cards) and SHALL discard exactly two distinct cards (σκάρτα) from them, leaving 10. The discarded cards SHALL be known only to the buyer.

#### Scenario: Discard two cards
- **WHEN** the buyer discards two cards from the 12-card hand
- **THEN** the buyer holds 10 cards and the discards are recorded for the buyer only

#### Scenario: Card not in hand
- **WHEN** a discard names a card the buyer does not hold
- **THEN** the action is rejected

### Requirement: Final declaration
After discarding, the buyer SHALL declare the final contract, which MUST be at least as high on the ladder as the winning bid; the buyer MAY raise it in trick count and/or trump.

#### Scenario: Declaring below the bid
- **WHEN** the winning bid was 8♦ and the buyer declares 7♥ (lower on the ladder)
- **THEN** the action is rejected

#### Scenario: Raising the contract
- **WHEN** the winning bid was 6♠ and the buyer declares 8♥
- **THEN** the final contract is 8♥ and the hand moves to the defence phase

### Requirement: Out-of-scope bidding variants
The game SHALL NOT implement the "Πρέφα" bid, the "και οι άσοι" bonus, κόντρα, the fourth-player τεμπέλης, or "τα παίρνω".

#### Scenario: Not offered
- **WHEN** the bidding panel is shown
- **THEN** only ladder bids and pass are offered
