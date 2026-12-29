<p align="center">
  <img src="icon.svg" alt="OpenBazaar Logo" width="21%">
</p>

# OpenBazaar on StartOS

> Everything not listed in this document should behave the same as upstream
> OpenBazaar. If a feature, setting, or behavior is not mentioned here, the
> upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

[OpenBazaar](https://github.com/OpenBazaar/openbazaar-rs) is a home node for a store, its orders, and its wallet. This package runs that node on StartOS. The packaged release is testnet only.

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

The package builds a thin image from the published OpenBazaar node image and adds one proxy script. It does not use the upstream image entrypoint.

| Property | Value |
| --- | --- |
| Image | `ghcr.io/openbazaar/ob-node`, pinned by digest in the `Dockerfile` |
| Architectures | x86_64, aarch64 |
| Command | `ob-node serve` with the same flags as the upstream systemd unit, plus `--lan-listen 127.0.0.1:8791` |

| Subcontainer | Purpose |
| --- | --- |
| `ob-node-sub` | The node, the setup proxy, and the ownership fix. Attach here. |

The upstream entrypoint, `vendor`, starts a separate C Tor process and removes `--tor`. This package runs `ob-node` directly so Tor stays inside the node. The node runs as `openbazaar`. A oneshot first gives that user ownership of `/data`.

The systemd flags are otherwise unchanged: remote access, the LAN setup page, the web shop directory, persistent data, a passphrased vault, in-process Tor, the default Monero daemon set, and Lightning.

## Volume and Data Layout

| Volume | Mount Point | Purpose |
| --- | --- | --- |
| `main` | `/data` | Node data, including the sealed vault, wallets, Tor state, and paired devices |
| `startos` | not mounted | `store.json`, which holds the vault passphrase |

The node writes under `/data/testnet4`. The passphrase is not stored on `main`.

## File Models

`store.json` on the `startos` volume holds `vaultPassphrase`. The package creates it on install when it is missing and the data volume does not already contain a vault. After that the value is reused on every start and is never rewritten. A hand edit that changes the passphrase locks the node out of its vault. There is no action to rotate it.

The passphrase is passed to the node as `OB_VAULT_PASSPHRASE`. If that variable is unset, the node falls back to `--vault file` and writes the vault key beside the data. The package refuses to start rather than allow that fallback. If a vault already exists and the passphrase is missing, startup fails and asks for the backup that contains the passphrase.

## Dependencies

None.

## Network Access and Interfaces

| Interface | Id | Type | Port | Description |
| --- | --- | --- | --- | --- |
| Setup page | `setup` | ui | 8790 | Pairing page while no device is paired, and the encrypted channel paired devices use |

The local API listens on `127.0.0.1:8787` inside the container and is not bound to an interface.

The node listens for the setup page on `127.0.0.1:8791`. `setup-proxy` listens on `8790` and forwards to that socket. The setup page accepts Approve only when `Origin` is absent or exactly `http://<Host>`. The interface is bound as plain HTTP with TLS left off. The proxy also rewrites a present `Origin` to `http://<Host>`, so an HTTPS browser origin or a rewritten Host cannot turn Approve into a 403. The form CSRF nonce is still required.

## Installation and First-Run Flow

Install generates the vault passphrase and stores it in `store.json`. The first start seals the vault with that passphrase. Nothing is shown to the user, and there is no config screen.

Until the first device is paired, the setup page can pair whoever can open it. Pairing is done from that page and the OpenBazaar app.

## Actions

None.

## Tasks

None. The service is never held on a prompt, and its ordinary controls stay available.

## Health Checks

| Check | Displayed | Method |
| --- | --- | --- |
| `node` | Node | `GET /version` on `127.0.0.1:8787` inside the container returns HTTP 200 |
| `setup-proxy` | Setup page | `GET /` on `127.0.0.1:8790` inside the container returns HTTP 200 |

The node check has a long grace period because the first start brings up Tor inside the node before the API listens. A failure after that means the node exited or never opened the vault. A wrong or missing passphrase shows up here: the node logs that the vault passphrase is wrong, or the package refuses to start.

The setup-page check fails when the proxy is down or the node is not answering on the loopback LAN port. The page itself returns 200 both before and after pairing.

## Backups and Restore

Both volumes are copied wholesale: `main` and `startos`. The backup therefore contains the node data and the vault passphrase that opens it. Restoring only the data volume would leave the vault unreadable.

Nothing is excluded. Tor state and chain filters are part of the node data and come back with the restore.

The wallet's recovery phrase is not in the StartOS backup. The first paired device shows that phrase once.

A restore brings back the node identity, the vault, and the devices that were paired when the backup was made. Devices paired after the backup have to pair again.

## Limitations and Differences

1. **Testnet only.** This release uses test coins and does not move real money.
2. **The image entrypoint is not used.** The published entrypoint replaces in-process Tor with a separate Tor daemon. This package keeps Tor inside the node.
3. **The setup page is reached through a local proxy.** The proxy exists so Approve works when the browser origin is not exactly `http://<Host>`.
4. **mDNS and the LAN fast path stay inside the container.** Paired devices reach the node over its Tor onion service.
5. **The vault passphrase cannot be changed.** It is generated once and kept in the StartOS backup.
6. **The local API is not published.** Port 8787 stays on loopback.

## Quick Reference for AI Consumers

```yaml
package_id: openbazaar
image: ghcr.io/openbazaar/ob-node
architectures:
  - x86_64
  - aarch64
subcontainers:
  - ob-node-sub
volumes:
  main: /data
  startos: null
file_models:
  - store.json
startos_managed_env_vars:
  - OB_VAULT_PASSPHRASE
dependencies: none
interfaces:
  setup: { type: ui, port: 8790 }
actions: []
tasks: []
health_checks:
  - node
  - setup-proxy
```
