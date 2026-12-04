# Table User Interface Specification

## Purpose
Defines the on-screen game: the table, the player's hand and prompts, recap, score sheet, trick history and playing aids. Implemented in `src/App.tsx` and `src/ui/`.

## Requirements

### Requirement: Three-seat table
The interface SHALL show a three-seat table with the human at the bottom, name plates with avatars for all players, the dealer marked with a labelled tag, the current contract and buyer in the header, each player's status (bid, pass, defends, passes), and the current hand number.

#### Scenario: Contract shown
- **WHEN** the buyer has declared a contract
- **THEN** the header shows the contract and the buyer's name

### Requirement: Dealing animation
A deal animation from the dealer's seat SHALL run only immediately after a deal, and SHALL NOT replay on reload or on later re-renders.

#### Scenario: No re-deal
- **WHEN** the game state changes mid-hand
- **THEN** cards do not vanish and re-deal

### Requirement: Player hand
The player's hand SHALL be shown as a fanned row of cards (fitting 12 cards on a phone), with only legal cards selectable during play. Opponents' hands SHALL be shown as card backs unless cards are made visible by a setting or by the hand rules.

#### Scenario: Illegal card
- **WHEN** it is the player's turn to play
- **THEN** cards that are not legal are disabled

### Requirement: Prompts at the table centre
Bidding, discard/declaration and defence prompts SHALL appear in the middle of the table in compact form so the hand stays visible. The bid grid SHALL show the 25 contracts with tricks and trump and the kasa value, disabling bids that are not higher than the current high bid.

#### Scenario: Disabled bids
- **WHEN** the high bid is 7♦
- **THEN** all contracts at or below 7♦ are disabled in the player's bid grid

### Requirement: Defence quota hint
When asked to defend, the player SHALL see their quota, including the larger quota that applies if the other defender passes.

#### Scenario: Hint shown
- **WHEN** the contract is 7♥ and the player is the second defender
- **THEN** the prompt shows their quota of 1 and the alternative of 3 if the other defender passes

### Requirement: Follow-suit hints
During the player's turn the interface SHALL explain the obligation: follow the led suit, play a trump when void, or play any card.

#### Scenario: Must trump
- **WHEN** the player has no card of the led suit but holds a trump
- **THEN** the hint says a trump must be played

### Requirement: Last trick and trick history
The table SHALL keep showing the last completed trick until the next card is played, and the header SHALL offer a button listing every trick played so far in the current hand with its winner, available during play and after the hand.

#### Scenario: Browsing tricks
- **WHEN** the player opens the trick list after three tricks
- **THEN** three tricks are listed with their cards and winners

### Requirement: End-of-hand recap
When a hand ends, the interface SHALL show an overlay on the table with the result and a recap table per player: tricks taken, tricks needed (for contract hands, per role), and the kasa and kapikia change. A γλύφω explanation SHALL be shown when a non-buyer's kasa was reduced by the buyer. An all-pass hand SHALL be labelled μιζέρια.

#### Scenario: Recap content
- **WHEN** a contract hand ends
- **THEN** each player's row shows tricks taken, target, and kasa/kapikia deltas, with passing defenders marked

### Requirement: Score sheet
A "Score sheet" (Κιτάπι) panel SHALL list every hand of the game with hand number, buyer and contract (or μιζέρια), outcome, tricks, and running kasa and kapikia, and the game-over screen SHALL show the final kapikia.

#### Scenario: Opening the sheet
- **WHEN** the player opens the score sheet after two hands
- **THEN** two rows are listed with running totals

### Requirement: Open-hand and both-defenders options
The game SHALL let the player enable "see opponents' cards" and "play both defenders". When enabled and the player defends with both defenders playing, the player chooses the cards for both; otherwise the computer plays the other defender.

#### Scenario: Both defenders
- **WHEN** the option is on and both defenders play against a computer buyer
- **THEN** the player chooses the cards for both defending seats

### Requirement: New game
Starting a new game SHALL open a dialog showing two randomly picked opponents (with a way to re-roll them) and the option to play both defenders, then reset the ledger, history and hand.

#### Scenario: Starting over
- **WHEN** the player confirms the new-game dialog
- **THEN** a fresh game starts with all kasa at the starting value and an empty score sheet

### Requirement: Rules and language
The interface SHALL provide a Rules dialog and SHALL be available in Greek (default) and English; the choice SHALL persist.

#### Scenario: Switching language
- **WHEN** the player switches to English
- **THEN** all labels, hints and rules text appear in English and the choice survives a reload

### Requirement: Sound and haptics
The game MAY play synthesized sound effects (deal, card, trick won, trick lost, your turn), generated without audio files, and MAY vibrate when it becomes the player's turn. Sound SHALL default to off and vibration to on, and neither SHALL fire when loading a saved game.

#### Scenario: Sound off
- **WHEN** sound is disabled
- **THEN** no audio plays when cards are played
