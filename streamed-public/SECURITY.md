# Security

This file covers the public transparency package only. It is not a security
policy for the Streamed website or the deployed program.

## Reporting

Report a security issue in this package through GitHub Private Vulnerability
Reporting, from the repository Security tab.

That choice is available only after a GitHub repository exists for this
package and a maintainer has enabled Private Vulnerability Reporting. Do not
send a sensitive vulnerability report through a public GitHub issue.

Publication of this package stays blocked until Private Vulnerability
Reporting is enabled and confirmed on the actual GitHub repository.

Include the file, the behavior, and a way to reproduce it. This document
does not promise a bounty.

## Scope

In scope: the verifier in `examples/verify-program.ts` and the statements in
this package.

Out of scope: the Streamed application source code, rewards program source
code, internal transaction infrastructure, keeper software, and operational
infrastructure. Those are not published here.

## What this package does not claim

The deployed program is upgradeable. It has not been represented here as
audited, immutable, or risk-free. Reading public program metadata, or matching
the executable hash, does not audit the program and does not prove reward
behaviour. Some Holdback functions have completed on mainnet and others have
not yet been verified there. The list is in
[docs/holdback.md](docs/holdback.md#mainnet-status).
