# Streamed public notes

This folder is a public transparency package for [Streamed](https://streamed.finance).
It is not the Streamed application. The MIT license in [LICENSE](LICENSE)
covers only the files in this folder.

Streamed is a Solana interface for launching tokens. Holdback is its optional
commitment feature: eligible locked holdings can receive a proportional share
of designated trading fees, and claiming a reward is separate from unlocking.
The user-facing rules are in [docs/holdback.md](docs/holdback.md).

Rewards in SOL, WBTC, USDC, ETH, CRCLX, and TSLAX on current reward pools are
paid automatically once they reach a minimum, and settled after a lock
unlocks. Rewards in other assets, and on older reward pools, are claimed
manually. Minimums and conditions are in
[docs/holdback.md](docs/holdback.md#how-rewards-are-paid).

## Deployed program

The rewards program on mainnet-beta is upgradeable:

`4697JPDRfKdrBTpwjNAJe8Gx5XR2Us6iLWfGei6y9RfH`

The current release was deployed at slot `479629036` on 2026-12-10. Its
executable SHA-256 is:

`1dfcb105d8ed1c6da1205c5515adaa6f9d1c94a23d6abe7ab8e8dbbdb809162b`

The reported upgrade authority is a single address, not a multisig. It has
upgraded the program three times since the original deployment. Deployment
records, the upgrade history, and the authority risk are in
[docs/deployments.md](docs/deployments.md) and
[docs/authority.md](docs/authority.md).

Holdback transactions also use two frozen address lookup tables. Their
addresses, including the 14 entries of the Holdback setup table, are in
[docs/deployments.md](docs/deployments.md#address-lookup-tables).

This program has not been described here as audited, immutable, or risk-free.
An upgrade can change behavior for existing accounts. Holdback setup, locking,
fee collection, and automatic SOL payouts after unlock have completed on
mainnet. Other functions, including automatic payouts in the other assets and
manual claims on current reward pools, have not yet been verified on mainnet.
The list is in [docs/holdback.md](docs/holdback.md#mainnet-status).

## Check the deployment

The verifier only reads accounts from the public mainnet RPC
`https://api.mainnet-beta.solana.com`. It does not take a private key, sign,
or send a transaction. It does not need a paid RPC or any credential.

```bash
npm install
npm test
npm run verify
```

`npm test` checks the public account parsers locally. `npm run verify`
prints ownership, executable status, the upgradeable loader, the program-data
address, and the upgrade authority. It checks that both lookup tables are
frozen, active, and hold exactly the documented addresses in order. It also
reports the current slot, executable length, and executable SHA-256 beside the
recorded release, and the slot and length beside the original deployment. A
difference there is a change requiring review. It does not by itself fail the
current check, and it is not proof of compromise. If the network, account,
owner, authority, or lookup table check fails, the script exits unverified. It
does not fill in missing chain data.

A successful run confirms public account data only. A hash match shows that
the deployed bytes are the recorded release. The program source is not
public, so it does not show what that code does. It is not a smart-contract
audit and it does not prove that rewards behave as described.

## What is public

Anyone can read the program account, the program-data account, the upgrade
authority, the lookup tables, and every Holdback transaction on mainnet. This
package documents those records and how to read them again.

## What stays private

Publishing this package does not license or open the private Streamed
codebase. The following remain proprietary and are not included:

- Streamed application source code
- Rewards program source code
- Internal transaction infrastructure
- Keeper software
- Operational infrastructure

## Risks

The program uses the upgradeable BPF loader. Whoever controls the upgrade
authority can replace the program. The reported authority is one key. Users
who need the current authority should run the verifier rather than rely on a
copied address. Nothing here removes smart-contract, upgrade, or market risk.

Automatic payouts depend on Streamed's keeper, which is private software
operated by Streamed. If it stops, payouts stop. Rewards stay recorded on
chain and claimable.

Security reports for this package are described in [SECURITY.md](SECURITY.md).
