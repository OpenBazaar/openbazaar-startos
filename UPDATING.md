# Updating the upstream version

This package wraps the published OpenBazaar node image `ghcr.io/openbazaar/ob-node`. The image is public and multi-arch. The package pins `0.1.0-alpha.26` and runs it on mainnet, which is that release's default.

## Determining the upstream version

- **ob-node** ([OpenBazaar/openbazaar-rs](https://github.com/OpenBazaar/openbazaar-rs)) — fetch the latest release tag, including prereleases if that is the release being packaged:

  ```sh
  gh release view -R OpenBazaar/openbazaar-rs --json tagName -q .tagName
  ```

  Confirm the matching image tag exists and record the multi-arch index digest:

  ```sh
  docker buildx imagetools inspect ghcr.io/openbazaar/ob-node:<tag>
  ```

  The current pin is the `FROM` line in `Dockerfile`: `ghcr.io/openbazaar/ob-node:<tag>@sha256:<index digest>`.

## Network

`startos/utils.ts` sets `network` to `mainnet` and passes `--network mainnet`. The node stores data under `/data/mainnet`.

The earlier package pinned `--network testnet4` and kept data under `/data/testnet4`. A testnet data directory is not read by a mainnet node. An update from that package leaves `/data/testnet4` in place and starts a new mainnet vault, so the first paired device creates a new wallet and shows a new recovery phrase.

## Payment rails

The package starts the node with `--tor --xmr-daemon default --lightning`. On mainnet, a node with `--tor` or `--proxy` starts Lightning, Monero, and Zcash on their public mainnet rails even when `--lightning`, `--xmr-daemon`, and `--zec-indexer` are omitted, unless `--no-mainnet-rail-defaults` is set or the coin is turned off in Settings. Check `ob-node serve --help` on a new release before changing these flags. `--fixed-rates` is refused on mainnet.

## Applying the bump

- Update the `FROM` line in `Dockerfile` to the new tag and its multi-arch index digest.
- Set `startos/versions/current.ts` to the upstream version with a `:0` downstream revision. Keep a prerelease suffix in the upstream portion, for example `0.1.0-alpha.26:0`.
- Keep `--network` equal to `network` in `startos/utils.ts`.
- Check that `ob-node serve --help` in the new image still accepts the flags in `startos/utils.ts`, and that `--vault passphrase` still reads `OB_VAULT_PASSPHRASE` and still falls back to a file vault when that variable is unset.
- Check that `POST /setup/decide` still accepts the browser's same-origin Approve. alpha.26 does, in `decide_origin_ok` in `crates/node/src/remote/lan.rs`: it accepts a missing `Origin`, `http://<Host>`, `https://<Host>`, and `null` with `Sec-Fetch-Site: same-origin`. If a later release narrows that check again, the setup page's Approve button can fail with 403.

## Setup-page origin check

alpha.25 accepted Approve only when `Origin` was absent or exactly `http://<Host>`. The setup page sends `Referrer-Policy: no-referrer`, so a browser sends `Origin: null` on that form POST, and the node answered 403. An HTTPS address that sends `Origin: https://<Host>` was rejected the same way. The alpha.25 package therefore ran `assets/setup-proxy.pl` on port 8790, which rewrote only a same-origin `Origin` and forwarded to the node on `127.0.0.1:8791`.

alpha.26 includes that fix upstream. The proxy is removed. The node listens on 8790 itself, its default with `--lan`, and StartOS binds that port to the setup interface.
