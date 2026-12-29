# AGENTS.md

This repository builds the StartOS package for the OpenBazaar home node. The packaging guide is at <https://docs.start9.com/packaging>.

- The default branch is `main`. Workflows listen on `main`.
- Do not run the upstream image entrypoint `vendor`. It replaces in-process Tor with a separate Tor daemon.
- Never start `ob-node` without `OB_VAULT_PASSPHRASE`. Without it, the node stores the vault key beside the data.
- Do not change a vault passphrase after the first start.
- Port 8790 is served by `assets/setup-proxy.pl`. The node listens on `127.0.0.1:8791`.
- The proxy may rewrite `Origin` on `POST /setup/decide` only for a same-origin request: `https://<Host>`, or `null` with `Sec-Fetch-Site: same-origin`. It must forward every other Origin unchanged.
- The proxy must stay concurrent, time-bounded, and able to carry the binary `POST /lan` channel.
- This package stays on testnet until `network` in `startos/utils.ts`, the image pin, and the package version are changed together. See `UPDATING.md`.
