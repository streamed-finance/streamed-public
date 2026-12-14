# Holdback

Holdback is Streamed's optional commitment feature. A holder can voluntarily
commit tokens. This page describes the intended user-facing rules. It does
not promise that a particular token has Holdback enabled, and it is not a
specification of the deployed program.

## Commitments

A commitment is voluntary. The minimum commitment duration is 30 minutes.
Only eligible locked holdings qualify. Liquid tokens do not qualify.

Eligible locked holdings receive proportional shares of the designated
trading fees. A new commitment does not receive rewards from before it
was made.

## Claims and unlocking

Claiming a reward is separate from unlocking the committed tokens.
Unlocking follows the applicable lock schedule. A claim does not release
the committed tokens, and unlocking does not by itself pay a reward.

## How rewards are paid

Rewards accumulate the same way in every reward asset. What differs is how
they reach the holder's wallet. The token page shows which applies.

| Reward asset | Mint | How it is paid | Minimum automatic payout |
| --- | --- | --- | --- |
| SOL | `So11111111111111111111111111111111111111112` | Automatic payouts | 0.001 SOL (1,000,000 lamports) |
| WBTC | `3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh` | Automatic payouts | 0.00001 WBTC (1,000 base units) |
| USDC | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` | Automatic payouts | 1 USDC (1,000,000 base units) |
| ETH | `7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs` | Automatic payouts | 0.0007 ETH (70,000 base units) |
| CRCLX | `XsueG8BtpquVJX9LVLLEGuViXUungE6WmK5YZ3p3bd1` | Automatic payouts | 0.022 CRCLX (2,200,000 base units) |
| TSLAX | `XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB` | Automatic payouts | 0.0029 TSLAX (290,000 base units) |
| Any other supported pair asset | | Manual claims | None |

Automatic payouts apply only to current (version 3) reward pools. Tokens on
an older reward pool are always claimed manually, whatever the reward asset.

### Automatic payouts

- Eligible locked holders accumulate their proportional share of creator fees.
- Once a position's unpaid reward reaches the minimum for its asset,
  Streamed's automation service (the keeper) sends it directly to the wallet
  that locked.
- The keeper checks for payouts about every 15 minutes. A busy pool can take
  more than one pass.
- Below the minimum, rewards keep accumulating. Nothing is forfeited.
- After a lock reaches its unlock time, any smaller outstanding reward is
  settled automatically, subject to successful keeper processing.
- The keeper pays the network fees for payouts, and the rent for a recipient
  token account it has to create.
- A final balance below the minimum that would need a new token account in
  the holder's wallet is left for the holder to claim.
- Holders can still claim available rewards manually at any time.

The program sends a payout only to the wallet recorded on the position when
the lock was registered. The keeper cannot choose a different recipient.
The minimums and the 15-minute interval are settings of the keeper, not
rules enforced by the program, and can change.

### Manual claims

For every other supported pair asset, and for every older reward pool,
rewards accumulate normally but are not sent automatically. The holder
claims them on the token page with Claim rewards. The wallet that locked signs
the claim and pays its network fee. Automatic payouts cover an asset only
once they are configured for it.

### Payouts are not instant or guaranteed

Automatic payouts depend on the keeper running and on Solana processing its
transactions, so timing can vary and a payout can be delayed. If the keeper
stops, payouts stop, but rewards stay recorded on chain and claimable. The
keeper's source code and configuration are private. Its payouts are public
transactions that anyone can inspect.

## Mainnet status

Reviewed on 2026-12-14 from public mainnet data for the current release
(slot `479629036` onward). Verified means a successful mainnet transaction
exists. It does not mean every case of that function has been exercised.

### Verified on mainnet

| Function | Result |
| --- | --- |
| Program upgrade to the current release | Signed by the upgrade authority. Deployed hash `1dfcb105…` matches. [Transaction](https://explorer.solana.com/tx/5mYoSZGW4XGiquR3hXwbpAaLjdowiUeFBioJHuu28b9bsgRe9uf4KqRSP1yfeak4qTmhaf3Zx7QHf3CW8ouCeS7o) |
| Holdback setup for a token, including Pump creator-fee sharing | 5 successful setups |
| Lock with Holdback registration in one transaction | 4 successful locks |
| Creator fee collection and reward checkpoint | 10 successful |
| Processing of expired locks | 4 successful. 2 more attempts were rejected by the program's ordering checks and changed nothing |
| Automatic payout of SOL after lock expiry | 3 successful, see below |

The three automatic payouts, all in SOL, each within four minutes of the
lock's unlock time:

| Lock unlocked (UTC) | Paid (UTC) | Amount |
| --- | --- | --- |
| 2026-12-13 04:30 | 04:33 | 0.000034727 SOL |
| 2026-12-13 07:00 | 07:01 | 0.000111954 SOL |
| 2026-12-13 21:30 | 21:31 | 0.000148232 SOL |

Each payout equals the position's whole recorded reward, and each pool's
total paid equals the sum of its payouts. A fourth expired lock had earned no
reward and was paid nothing. All of these are public transactions of the
program `4697JPDRfKdrBTpwjNAJe8Gx5XR2Us6iLWfGei6y9RfH`, so anyone can find
them in its transaction history.

### Not yet verified on mainnet

- A payout triggered by reaching the minimum while a lock is still active.
  All three payouts so far were settlements after unlock, below the minimum.
- Automatic payouts in WBTC, USDC, ETH, CRCLX, or TSLAX. None has been paid
  yet, and no current reward pool uses USDC.
- A payout for which the keeper creates the recipient's token account.
- A manual claim on a current reward pool. None has completed on mainnet.
- Manual claims on older reward pools, and unlocking after expiry, were not
  re-checked in this review.

Token launches with Phantom and Solflare, and buying and selling, completed
in Streamed's own production testing. This review did not re-check those
transactions.

Nothing here is a guarantee of fees, rewards, payout timing, or unlock
timing.
