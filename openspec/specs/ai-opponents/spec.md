# AI Opponents Specification

## Purpose
Defines how the two computer players bid, discard, decide on defence and play cards, and the three difficulty levels. Implemented in `src/ai/` and benchmarked in `bench/`.

## Requirements

### Requirement: Difficulty levels
The game SHALL offer three AI levels (easy, medium, hard). Higher levels SHALL use more Monte-Carlo samples per decision. The selected level SHALL apply to both computer opponents and persist between sessions (default medium).

#### Scenario: Level change
- **WHEN** the player selects "hard"
- **THEN** subsequent AI decisions use the hard sample counts and the choice is remembered on reload

### Requirement: Decisions use only visible information
The AI SHALL decide from its own hand and publicly known information (cards played, inferred voids, and its own discards when it is the buyer), by sampling plausible deals of the unseen cards ("determinization"), and SHALL NOT read other players' hidden cards.

#### Scenario: Inferred void
- **WHEN** a player failed to follow suit earlier in the hand
- **THEN** sampled deals give that player no cards of that suit (and no trump if they also failed to trump)

### Requirement: Bidding
The AI SHALL estimate, per trump and trick count, the expected result in kapikia (money plus 10 per kasa unit removed) by simulating sampled deals, and SHALL bid the cheapest legal contract whose expected result exceeds a margin (−20 kapikia), otherwise pass.

#### Scenario: Weak hand
- **WHEN** no legal contract has expected value above the margin
- **THEN** the AI passes

### Requirement: Discard and declaration
As buyer, the AI SHALL evaluate candidate discard pairs (chosen from its lowest-valued cards, favouring short side suits and keeping trumps and aces) for each trump, and SHALL discard the pair and declare the contract (not below its winning bid) with the best expected result.

#### Scenario: Discard pair
- **WHEN** the AI wins the auction
- **THEN** it discards two cards and declares a contract at least as high as its bid

### Requirement: Defence choice
The AI SHALL choose to defend when the expected result of defending exceeds a margin of 10 kapikia, otherwise pass. The margin is tuned so that the AI defends roughly 30% of contracts.

#### Scenario: Profitable defence
- **WHEN** simulated defence yields an expected result above 10 kapikia
- **THEN** the AI says "play"

### Requirement: Card play
On medium and hard levels the AI SHALL choose the legal card with the best average result over sampled deals completed by a fast heuristic policy. On easy level it SHALL use the heuristic policy directly, with a 20% chance of a random legal card. When only one card is legal, the AI SHALL play it without simulation.

#### Scenario: Forced card
- **WHEN** exactly one card is legal
- **THEN** the AI plays it immediately

### Requirement: Heuristic policy
The rollout/easy policy SHALL lead aces and king-with-ace first, win cheaply when following, play low when a partner (defenders cooperate) is already winning, shed from the shortest side suit when unable to win, and in an all-pass hand lead low and avoid winning tricks.

#### Scenario: Partner winning
- **WHEN** a defender follows and the other defender is currently winning the trick
- **THEN** the defender plays the lowest legal card

### Requirement: Pacing
The game SHALL delay computer moves (about 0.7 s, and 1.4 s after a trick completes) so the player can follow the play, and SHALL lock the board briefly after each trick so its animation can finish.

#### Scenario: Trick animation
- **WHEN** a trick completes
- **THEN** input is locked for about 1.3 s before play continues

### Requirement: Benchmark harness
The repository SHALL include automated AI benchmarks (`npm run bench`) that play full games for balancing, separate from the normal test run.

#### Scenario: Running benchmarks
- **WHEN** `npm run bench` is run
- **THEN** full-game AI benchmarks execute using the benchmark configuration
