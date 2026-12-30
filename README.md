<p align="center">
  <img src="icon.svg" alt="OpenBazaar Logo" width="21%">
</p>

# OpenBazaar on StartOS

> Everything not listed in this document should behave the same as upstream
> OpenBazaar. If a feature, setting, or behavior is not mentioned here, the
> upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

[OpenBazaar](https://github.com/OpenBazaar/openbazaar-rs) is a home node for a store, its orders, and its wallet. This package runs that node on StartOS. The packaged release runs on Bitcoin mainnet and uses real bitcoin.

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

The package builds a thin image from the published OpenBazaar node image. It does not use the upstream image entrypoint.

| Property      | Value                                                                                                                                                                |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Image         | `ghcr.io/openbazaar/ob-node`, pinned by digest in the `Dockerfile`                                                                                                   |
| Architectures | x86_64, aarch64                                                                                                                                                      |
| Command       | `ob-node serve 8787 --remote --lan --web-dir /usr/share/openbazaar/web --data-dir /data --network mainnet --vault passphrase --tor --xmr-daemon default --lightning` |

| Subcontainer  | Purpose                                      |
| ------------- | -------------------------------------------- |
| `ob-node-sub` | The node and the ownership fix. Attach here. |

The upstream entrypoint, `vendor`, starts a separate C Tor process and removes `--tor`. This package runs `ob-node` directly so Tor stays inside the node. The node runs as `openbazaar`. A oneshot first gives that user ownership of `/data`.

The flags match the systemd unit, plus the explicit `--xmr-daemon default` and `--lightning`: remote access, the LAN setup page, the web shop directory, persistent data, mainnet, a passphrased vault, in-process Tor, the default Monero daemon set, and Lightning. On mainnet a node with Tor starts Lightning, Monero, and Zcash on their public mainnet rails even without those two flags, so they do not change what runs. A coin turned off in Settings stays off.

## Volume and Data Layout

| Volume    | Mount Point | Purpose                                                                       |
| --------- | ----------- | ----------------------------------------------------------------------------- |
| `main`    | `/data`     | Node data, including the sealed vault, wallets, Tor state, and paired devices |
| `startos` | not mounted | `store.json`, which holds the vault passphrase                                |

The node writes under `/data/mainnet`, because the package passes `--network mainnet`. The passphrase is not stored on `main`. An earlier testnet4 install of this package kept its data under `/data/testnet4`. The mainnet node does not read that directory, and an update leaves it in place.

## File Models

`store.json` on the `startos` volume holds `vaultPassphrase`. The package creates it on install when it is missing and the data volume does not already contain a vault. After that the value is reused on every start and is never rewritten. A hand edit that changes the passphrase locks the node out of its vault. There is no action to rotate it.

The passphrase is passed to the node as `OB_VAULT_PASSPHRASE`. If that variable is unset, the node falls back to `--vault file` and writes the vault key beside the data. The package refuses to start rather than allow that fallback. If a vault already exists and the passphrase is missing, startup fails and asks for the backup that contains the passphrase.

## Dependencies

None.

## Network Access and Interfaces

| Interface  | Id      | Type | Port | Description                                                                          |
| ---------- | ------- | ---- | ---- | ------------------------------------------------------------------------------------ |
| Setup page | `setup` | ui   | 8790 | Pairing page while no device is paired, and the encrypted channel paired devices use |

The local API listens on `127.0.0.1:8787` inside the container and is not bound to an interface.

The node listens on `8790` on all interfaces of the container, its default with `--lan`. Port 8790 serves the setup page and `POST /lan`, the encrypted channel paired devices use.

alpha.25 accepted Approve only when `Origin` was absent or exactly `http://<Host>`, so the earlier package put a proxy in front of the setup page to rewrite the browser's `Origin: null` and `Origin: https://<Host>`. alpha.26 accepts `Origin: https://<Host>`, and `Origin: null` when `Sec-Fetch-Site` is `same-origin`, and still refuses a cross-site `Origin`. The form CSRF nonce is still required. The proxy is removed, and StartOS forwards the browser `Host` and `Origin` to the node unchanged.

## Installation and First-Run Flow

Install generates the vault passphrase and stores it in `store.json`. The first start seals the vault with that passphrase. Nothing is shown to the user, and there is no config screen.

Until the first device is paired, the setup page can pair whoever can open it. Pairing is done from that page and the OpenBazaar app.

## Actions

None.

## Tasks

None. The service is never held on a prompt, and its ordinary controls stay available.

## Health Checks

| Check  | Displayed | Method                                                                                                       |
| ------ | --------- | ------------------------------------------------------------------------------------------------------------ |
| `node` | Node      | `GET /network` on `127.0.0.1:8787` and `GET /` on `127.0.0.1:8790` inside the container both return HTTP 200 |

The node check has a long grace period because the first start brings up Tor inside the node before the API listens. A failure after that means the node exited, never opened the vault, or is not serving the setup page. A wrong or missing passphrase shows up here: the node logs that the vault passphrase is wrong, or the package refuses to start. The page returns 200 both before and after pairing.

## Backups and Restore

Both volumes are copied wholesale: `main` and `startos`. The backup therefore contains the node data and the vault passphrase that opens it. Restoring only the data volume would leave the vault unreadable.

Nothing is excluded. Tor state and chain filters are part of the node data and come back with the restore.

The wallet's recovery phrase is not in the StartOS backup. The first paired device shows that phrase once.

A restore brings back the node identity, the vault, and the devices that were paired when the backup was made. Devices paired after the backup have to pair again.

## Limitations and Differences

1. **Mainnet.** This alpha uses real bitcoin. Confirm the recovery phrase backup before receiving funds.
2. **Payment rails.** The package starts the node with Tor, so Lightning, Monero, and Zcash also come up on their public mainnet rails. Turn a coin off in Settings if you do not want it.
3. **Moderated escrow is off on mainnet.** The node refuses moderated escrow on mainnet.
4. **The image entrypoint is not used.** The published entrypoint replaces in-process Tor with a separate Tor daemon. This package keeps Tor inside the node.
5. **mDNS stays inside the container.** The node reports its container addresses for the LAN channel, so the OpenBazaar app reaches a paired node over Tor. `POST /lan` is still served on the setup interface for a client that is given that address.
6. **The vault passphrase cannot be changed.** It is generated once and kept in the StartOS backup.
7. **The local API is not published.** Port 8787 stays on loopback.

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
```
