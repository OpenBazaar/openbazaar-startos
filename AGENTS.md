# AGENTS.md

This repository builds the StartOS package for the OpenBazaar home node. The packaging guide is at <https://docs.start9.com/packaging>.

- The default branch is `main`. Workflows listen on `main`.
- Do not run the upstream image entrypoint `vendor`. It replaces in-process Tor with a separate Tor daemon.
- Never start `ob-node` without `OB_VAULT_PASSPHRASE`. Without it, the node stores the vault key beside the data.
- Do not change a vault passphrase after the first start.
- Keep the setup interface on plain HTTP, and keep `assets/setup-proxy.pl` in front of the node's loopback LAN port.
