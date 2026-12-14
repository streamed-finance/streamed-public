# Deployment

Network: Solana mainnet-beta.

| Record | Reported value |
| --- | --- |
| Program ID | `4697JPDRfKdrBTpwjNAJe8Gx5XR2Us6iLWfGei6y9RfH` |
| Program data account | `E8hQddSnL9vHKXxE9QnZLv2g2448tRcjXXRApd7cJHwR` |
| Upgrade authority | `CrwmKugavriroPSu71fckic6hSXeucSrZZ1bNeDR47vb` |
| Authority transfer | `65A2yP6cqZuzNqwgVv1hTbk5TMWYFkBM4NLEyjxcaqFLVmrhcADvRYPmEHxPq3XzKfUJrk9ZxJnJx14Zi5YukLee` |

The program is upgradeable. A later upgrade can change the deployed bytes
and the authority without this file changing. Run `npm run verify` and treat
its output as the current chain reading.

Confirm the same accounts in a public explorer:

- [Program](https://explorer.solana.com/address/4697JPDRfKdrBTpwjNAJe8Gx5XR2Us6iLWfGei6y9RfH)
- [Program data](https://explorer.solana.com/address/E8hQddSnL9vHKXxE9QnZLv2g2448tRcjXXRApd7cJHwR)
- [Authority transfer](https://explorer.solana.com/tx/65A2yP6cqZuzNqwgVv1hTbk5TMWYFkBM4NLEyjxcaqFLVmrhcADvRYPmEHxPq3XzKfUJrk9ZxJnJx14Zi5YukLee)

The verifier reports the current deployment slot and executable length next
to the originally reported slot `466549640` and executable length `434312`
bytes. A difference is a change requiring review. It does not by itself fail
the ownership and authority checks, and it is not proof of compromise.
Matching metadata does not prove the program code is unchanged, and it does
not prove how rewards behave.

## Current release

Read from mainnet on 2026-12-14 with `npm run verify`.

| Record | Value |
| --- | --- |
| Deployed at slot | `479629036` (2026-12-10 02:19 UTC) |
| Upgrade transaction | [`5mYoSZGW4XGiquR3hXwbpAaLjdowiUeFBioJHuu28b9bsgRe9uf4KqRSP1yfeak4qTmhaf3Zx7QHf3CW8ouCeS7o`](https://explorer.solana.com/tx/5mYoSZGW4XGiquR3hXwbpAaLjdowiUeFBioJHuu28b9bsgRe9uf4KqRSP1yfeak4qTmhaf3Zx7QHf3CW8ouCeS7o) |
| Signed by | The upgrade authority `CrwmKugavriroPSu71fckic6hSXeucSrZZ1bNeDR47vb` |
| Executable length | `606376` bytes |
| Executable SHA-256 | `1dfcb105d8ed1c6da1205c5515adaa6f9d1c94a23d6abe7ab8e8dbbdb809162b` |
| Program data account length | `606421` bytes: a 45-byte header and the executable, with no padding |

`npm run verify` hashes the executable bytes in the program data account and
compares them with this SHA-256. A match shows that the deployed bytes are this
release. The program source is not published, so a match does not show what
the code does. It is not an audit.

## Upgrade history

Every change to the program data account, read from mainnet. Hashes for
earlier releases were recorded when each release was live. They cannot be
read again now, because each upgrade replaced the previous bytes.

| Date (UTC) | Slot | Change | Executable | Transaction |
| --- | --- | --- | --- | --- |
| 2026-11-07 | `466549640` | Original deployment | `434312` bytes, SHA-256 `00cf51fb5300b75c74124efef4d45eb24694e87c0dcaf7afde2b10245d1c180c` | [`3msSrgMq…`](https://explorer.solana.com/tx/3msSrgMqYScE239DD5QYWZ7W4Q6iExQaEuyrApDhSYJguiJC98KCAHtFKFeTcjyevZ6e5svXPyxpK1zjhCKLUKYN) |
| 2026-11-08 | `466728908` | Upgrade authority transferred to `CrwmKuga…` | Unchanged | [`65A2yP6c…`](https://explorer.solana.com/tx/65A2yP6cqZuzNqwgVv1hTbk5TMWYFkBM4NLEyjxcaqFLVmrhcADvRYPmEHxPq3XzKfUJrk9ZxJnJx14Zi5YukLee) |
| 2026-11-16 | `469949178` | Program data account extended | Unchanged | [`5eqce1ky…`](https://explorer.solana.com/tx/5eqce1kypENgVfSrAMHhQZn5XyWyVj5TJHGgYjBuMtuuMsAQQuGhnqQ2syGvp1moANgUMmMGBvkWijMkpJpCep9B) |
| 2026-11-22 | `472671717` | Upgrade: reward accounting corrections | `441152` bytes, SHA-256 `1f292d51c6ac697144e1fcc57baee73b175227831089794231d3a05211fca703` | [`2uuUzecj…`](https://explorer.solana.com/tx/2uuUzecjXQ7YJP1gpoUv5sYjcTn8voM5wMgEEwQpYYG2i52AAJHDsjJ7y1uaJUaj1JyEsAPrHETQ21Gs6VR5G3fE) |
| 2026-11-27 | `474734224` | Program data account extended | Unchanged | [`3NdJe3Gx…`](https://explorer.solana.com/tx/3NdJe3Gx6r7tgJDwTQ1pntXm94EKBt5snygPr5m4e73QWRZR8L6ptZihH8XrdJgwV7PraQGGEUdDz4JkdT1rmibU) |
| 2026-11-28 | `474994913` | Upgrade | `588960` bytes, SHA-256 `b2dab6437283fab8945c38a178fd7859923c04fc43b6e5012f36839df30ea6f6` | [`1DAYLQ9k…`](https://explorer.solana.com/tx/1DAYLQ9kYC3eqFPfgdw6KTrUcHVj2YYuBvU4AhVL94XYTQgMysvs8KKq9mCYsaD4cb8MGcHc7gC7tEytGSQkujj) |
| 2026-12-09 | `479586049` | Program data account extended | Unchanged | [`3FHz1ebn…`](https://explorer.solana.com/tx/3FHz1ebnHPtxcb4jcAT5mQ88BSz1uSNHvLHHmi6ZAisckMDCB4Us3nZzNeQEDhcbzeBaiNFdnWaTKYaTLNcNPcjv) |
| 2026-12-10 | `479629036` | Upgrade: automatic payouts (current release) | `606376` bytes, SHA-256 `1dfcb105d8ed1c6da1205c5515adaa6f9d1c94a23d6abe7ab8e8dbbdb809162b` | [`5mYoSZGW…`](https://explorer.solana.com/tx/5mYoSZGW4XGiquR3hXwbpAaLjdowiUeFBioJHuu28b9bsgRe9uf4KqRSP1yfeak4qTmhaf3Zx7QHf3CW8ouCeS7o) |

Each upgrade was signed by the upgrade authority. See
[authority.md](authority.md) for what that authority can do.

## Address lookup tables

Holdback transactions load fixed accounts from two address lookup tables.
Both are frozen: they have no authority, so nobody can add, change, or remove
an address, and they cannot be deactivated or closed. `npm run verify` checks
that each table is frozen, active, and holds exactly the addresses below in
this order. Streamed's application performs the same check before it asks a
wallet to sign, and stops if a table does not match.

### Holdback setup table

[`FcnqkqpxKq8AHjSRLwcDzvtLsHjhZWaSCqcz6YGeasXT`](https://explorer.solana.com/address/FcnqkqpxKq8AHjSRLwcDzvtLsHjhZWaSCqcz6YGeasXT),
used when Holdback is set up for a token. 14 addresses, all public programs,
mints, and program accounts:

| Index | Address | Account |
| --- | --- | --- |
| 0 | `11111111111111111111111111111111` | System program |
| 1 | `TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA` | SPL Token program |
| 2 | `TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb` | Token-2022 program |
| 3 | `ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL` | Associated Token Account program |
| 4 | `So11111111111111111111111111111111111111112` | Wrapped SOL mint |
| 5 | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` | USDC mint |
| 6 | `6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P` | Pump program |
| 7 | `4wTV1YmiEkRvAtNtsSGPtUrqRYQMe5SKy2uB4Jjaxnjf` | Pump global account |
| 8 | `Ce6TQqeHC9p8KetsN6JsjHK7UTZk7nasjjnr7XxXp9F1` | Pump event authority |
| 9 | `pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA` | PumpSwap program |
| 10 | `ADyA8hdefvWN2dbGGWFotbzWxrAvLW83WG6QCVXvJKqw` | PumpSwap global config |
| 11 | `GS4CU59F31iL7aR2Q8zVS8DRrcRnXX1yjQ66TqNVQnaR` | PumpSwap event authority |
| 12 | `pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ` | Pump fee program |
| 13 | `D6QxXDt6hhcCpto4HiZKkN2YQ2iZRF5R7S3caCHpUsML` | Pump fee program event authority |

| Step | Slot | Transaction |
| --- | --- | --- |
| Created | `479958443` | [`4MahJVFF…`](https://explorer.solana.com/tx/4MahJVFFhKucdYqYr2VHGdLKq5pxmgKJ5H5qszpS7msYTuRgPnNEu3pJH49oBSYxDATXN9ehRUkiaWRShWBGGf4w) |
| Extended with the 14 addresses | `480049313` | [`291Qk3N7…`](https://explorer.solana.com/tx/291Qk3N7Wbvnm9GCGeLhxACiDvXkLd1pC2EmGdewxdDfTRaxVmdoZXVRrFzy2TwANkcK38WsTYUmspYjfYCZyCmZ) |
| Frozen | `480049508` | [`2pvz4ksL…`](https://explorer.solana.com/tx/2pvz4ksLpRFSx98KwqDz5sh2hWL3ToWNWihQdf2mmiujtfVuJ8ufqsR6jERHSQLDdEyWRMTmciA6xz17CKgKCvBL) |

### Holdback lock table

[`HGchLHjMPxAFA2k2fL2X7y823T6WLykLL7UnU5T186de`](https://explorer.solana.com/address/HGchLHjMPxAFA2k2fL2X7y823T6WLykLL7UnU5T186de),
used when tokens are locked. 7 addresses:

| Index | Address | Account |
| --- | --- | --- |
| 0 | `wdrwhnCv4pzW8beKsbPa4S2UDZrXenjg16KJdKSpb5u` | Streamflow withdrawor |
| 1 | `5SEpbdjFK5FxwTvfsGMXVQTD2v4M2c5tyRTxhdsPkgDw` | Streamflow treasury |
| 2 | `B743wFVk2pCYhV91cn287e1xY7f1vt4gdY48hhNiuQmT` | Streamflow fee oracle |
| 3 | `SysvarRent111111111111111111111111111111111` | Rent sysvar |
| 4 | `TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb` | Token-2022 program |
| 5 | `ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL` | Associated Token Account program |
| 6 | `11111111111111111111111111111111` | System program |

Created, extended, and frozen in one transaction at slot `476247524`:
[`5jiCibUe…`](https://explorer.solana.com/tx/5jiCibUeURPEzJoMRM7w5Nw8VJ7Qjzt5hJQayAf6xpsjARxwLU2Afc6nqUG9PeRUmLUcvfrwY9cFJFENYBKKxSxQ).

## Mainnet transaction records

What the current release has done on mainnet, and what it has not yet done,
is in [holdback.md](holdback.md#mainnet-status).
