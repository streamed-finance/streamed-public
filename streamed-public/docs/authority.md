# Upgrade authority

The reported upgrade authority is one Solana address:

`CrwmKugavriroPSu71fckic6hSXeucSrZZ1bNeDR47vb`

It is a single key in the deployment reported here, not a multisig. The
public record of the authority change is transaction
`65A2yP6cqZuzNqwgVv1hTbk5TMWYFkBM4NLEyjxcaqFLVmrhcADvRYPmEHxPq3XzKfUJrk9ZxJnJx14Zi5YukLee`.
Anyone can inspect that transaction on a Solana explorer. This document does
not prove who controls the key.

## What the authority can do

The upgradeable loader lets this authority replace the program, clear the
authority, or assign it to another address. A replacement can change how the
program behaves for accounts that already exist. The program is not immutable
while an upgrade authority is set.

This authority has used that power. It upgraded the program on 2026-11-22,
2026-11-28, and 2026-12-10. Before each upgrade the program data account was
extended to fit the larger program. An extension adds space and does not
change the code. Each transaction is listed in
[deployments.md](deployments.md#upgrade-history).

## What to check

`npm run verify` reads the program-data account and prints the authority it
finds. If that address differs from the address above, this page is stale.
If the authority field is empty, the program can no longer be upgraded
through this loader.

The verifier does not sign. It cannot show whether a future upgrade will
happen, and a matching authority is not a security audit.
