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
