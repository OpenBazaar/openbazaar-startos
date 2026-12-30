# AGENTS.md

This repository builds the StartOS package for the OpenBazaar home node. The packaging guide is at <https://docs.start9.com/packaging>.

- The default branch is `main`. Workflows listen on `main`.
- Do not run the upstream image entrypoint `vendor`. It replaces in-process Tor with a separate Tor daemon.
- Never start `ob-node` without `OB_VAULT_PASSPHRASE`. Without it, the node stores the vault key beside the data.
- Do not change a vault passphrase after the first start.
- Port 8790, the setup page, is served by the node itself. alpha.26 accepts the browser's same-origin Approve, so the earlier setup proxy is gone.
- This package runs on mainnet. Change `network` in `startos/utils.ts`, the image pin, and the package version together. See `UPDATING.md`.
