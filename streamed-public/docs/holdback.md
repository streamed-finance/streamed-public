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

## Not yet verified

Mainnet end-to-end financial functionality is not yet fully verified.
The description above is the intended design, not a completed production
trial. Nothing here is a guarantee of fees, rewards, or unlock timing.
