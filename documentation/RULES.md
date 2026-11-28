# Prefa – Implemented Rules (defaults)

Based on Greek Wikipedia (Πρέφα) and cross-checks. Everything marked ⚙ is a configurable option; the default is our choice
where sources are silent or conflict.

## Setup
- 32 cards, rank 7<8<9<10<J<Q<K<A. 3 players. Deal 2-2-… : 10 each, 2 to the talon (κάτω), in two-card batches.
- First to bid: player to dealer's right; play proceeds in one fixed direction. Dealer rotates.

## Suits (low→high): Μπαστούνια ♣ (Πρώτα) < Σπαθιά ♠ (Δεύτερα) < Καρά ♦ (Τρίτα) < Κούπες ♥ (Τέταρτα) < Άχροα (no trump)

## Contract value table (kasa units; also kapikia per defender trick)
| Tricks | ♣ | ♠ | ♦ | ♥ | Άχροα |
|---|---|---|---|---|---|
| 6 | 2 | 3 | 4 | 5 | 6 |
| 7 | 7 | 7 | 7 | 7 | 8 |
| 8 | 8 | 8 | 8 | 8 | 9 |
| 9 | 9 | 9 | 9 | 9 | 10 |
| 10 | 10 | 10 | 10 | 10 | 10 |

## Bidding
- Ladder: 6♣ < 6♠ < 6♦ < 6♥ < 6NT < 7♣ … < 10NT. Each bid must be higher than the previous. Pass is final.
- Winner (αγοραστής) takes the talon (12 cards), discards 2 (σκάρτα), then declares final contract ≥ winning bid.
- ⚙ Not in v1: "Πρέφα" bid, "και οι άσοι" bonus, κόντρα, τεμπέλης (4th player), "τα παίρνω".

## Defence
- Starting with the player to the buyer's right, each defender says παίζω (play) or πάσο (pass).
- Quotas (tricks each playing defender must take): 6 → 2+2, 7 → 2+1, 8 → 1+1, 9 → 1+1, 10 → 0+0 (defenders need none... buyer must take all).
  First defender has the larger quota.
- Both pass: buyer scores contract (kasa − value), no payments, no play.
- One defender plays alone: he must take the whole combined quota (sum) – other defender's cards stay hidden.
- A defender who passes takes no further part: his cards stay out of play, and the playing defender faces the buyer alone (tricks of 2 cards).
- All-pass hands are led by the player to the dealer's right; the winning bid holder leads nothing special (eldest leads trick 1 in every hand).

## Trick play
- Must follow suit; if void, must trump if holding trump; not forced to overtake. Highest trump wins, else highest card of led suit.
- Player to dealer's right leads trick 1; winner leads next.

## Scoring (κάσα / καπίκια) – 1 kasa unit = 10 kapikia
- ⚙ Starting kasa: 40 (30/50 selectable).
- Buyer makes ≥ declared tricks: kasa −= value (overtricks give nothing extra); buyer pays each playing defender
  (tricks taken × value) kapikia. (Defenders that passed receive nothing.)
- Μέσα (1 short): kasa += value; buyer pays defenders tricks × value.
- Σόλο μέσα (2+ short): kasa += 2×value; payments doubled.
- Defender short of quota by 1: pays buyer (10 × value) − (own tricks × value) kapikia. Short by 2+: pays 20 × value (no deduction).
  Buyer's kasa unaffected.
- Floor: kasa never below 0 from a win; once a player's kasa is 0, a successful contract "γλύφει": takes the value off the
  largest kasa among opponents instead, and the licker is credited 10 kapikia per kasa unit moved (⚙ amount, sources unclear).
- All pass (no bidder): ⚙ played in no-trump, goal = avoid tricks. Default: each trick taken adds 1 to that player's kasa
  (penalty "τσουχτερό"); a player who takes 0 tricks reduces own kasa by 1. Consecutive all-passes double the stake.
- Game end: all three kasa reach 0. Final settlement from kapikia ledger (sum of what each player is owed/owes), zero-sum.

## Known gaps in sources (decided by us)
Starting kasa 30 vs 40; who pays when both buyer and defender fail; overtricks; all-pass amounts; γλύφω payout.
