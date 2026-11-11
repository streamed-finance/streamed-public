# Streamed public notes

This folder is a public transparency package for [Streamed](https://streamed.finance).
It is not the Streamed application. The MIT license in [LICENSE](LICENSE)
covers only the files in this folder.

Streamed is a Solana interface for launching tokens. Holdback is its optional
commitment feature: eligible locked holdings can receive a proportional share
of designated trading fees, and claiming a reward is separate from unlocking.
The user-facing rules are in [docs/holdback.md](docs/holdback.md).

## Deployed program

The rewards program on mainnet-beta is upgradeable:

`4697JPDRfKdrBTpwjNAJe8Gx5XR2Us6iLWfGei6y9RfH`

The reported upgrade authority is a single address, not a multisig. Deployment
records and the authority risk are in [docs/deployments.md](docs/deployments.md)
and [docs/authority.md](docs/authority.md).

This program has not been described here as audited, immutable, or risk-free.
An upgrade can change behavior for existing accounts. Mainnet end-to-end
financial functionality has not been fully verified.

## Check the deployment

The verifier only reads accounts from the public mainnet RPC
`https://api.mainnet-beta.solana.com`. It does not take a private key, sign,
or send a transaction. It does not need a paid RPC or any credential.

```bash
npm install
npm test
npm run verify
```

`npm test` checks the public account-metadata parser locally. `npm run verify`
prints ownership, executable status, the upgradeable loader, the program-data
address, and the upgrade authority. It also reports the current slot and
executable length beside the originally reported values. A difference there is
a change requiring review. It does not by itself fail the current check, and
it is not proof of compromise. If the network, account, owner, or authority
check fails, the script exits unverified. It does not fill in missing chain data.

A successful run confirms public deployment metadata only. It does not prove
the program code is unchanged. It is not a smart-contract audit and it does
not prove that rewards behave as described.

## What is public

Anyone can read the program account, the program-data account, and the
upgrade authority on mainnet. This package documents those records and how
to read them again.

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

Security reports for this package are described in [SECURITY.md](SECURITY.md).
