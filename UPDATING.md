# Updating the upstream version

This package wraps the published OpenBazaar node image `ghcr.io/openbazaar/ob-node`. The image is public and multi-arch. The package stays on the published `0.1.0-alpha.25` image until a later release is pinned on purpose.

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

`startos/utils.ts` sets `network` to `testnet4` and passes `--network testnet4`. The node stores data under `/data/testnet4`. Do not rely on the image default. A later release may default to mainnet.

A mainnet move is a separate change from an image bump:

- Set `network` to `mainnet`.
- Expect data under `/data/mainnet`. A testnet data directory is not read by a mainnet node. Do not switch an installed testnet node to mainnet in place.
- Re-check `ob-node serve --help`. On alpha.25, mainnet Lightning requires `--proxy` and an LSP you name, or `--no-lsp`. The testnet flags `--xmr-daemon default` and `--lightning` are not automatically valid on mainnet.
- `--fixed-rates` is refused on mainnet.

## Applying the bump

- Update the `FROM` line in `Dockerfile` to the new tag and its multi-arch index digest.
- Set `startos/versions/current.ts` to the upstream version with a `:0` downstream revision. Keep a prerelease suffix in the upstream portion, for example `0.1.0-alpha.25:0`.
- Keep `--network` equal to `network` in `startos/utils.ts`.
- Check that `ob-node serve --help` in the new image still accepts the flags in `startos/utils.ts`, and that `--vault passphrase` still reads `OB_VAULT_PASSPHRASE` and still falls back to a file vault when that variable is unset.
- Check whether `POST /setup/decide` still rejects a browser Approve. While it does, keep `assets/setup-proxy.pl`. If a later node accepts the browser's same-origin request on its own, the proxy can be removed and the node can listen on 8790 directly.

## Setup-page origin check

alpha.25 accepts Approve only when `Origin` is absent or exactly `http://<Host>`. The setup page also sends `Referrer-Policy: no-referrer`. The Fetch standard makes a browser send `Origin: null` on that form POST, including when the page was opened over plain HTTP. The node answers 403. An HTTPS address that sends `Origin: https://<Host>` is rejected the same way.

`assets/setup-proxy.pl` rewrites `Origin` to `http://<Host>` only when the request is same-origin: `Origin` is `https://<Host>`, or `Origin` is `null` and `Sec-Fetch-Site` is `same-origin`. Any other `Origin` is forwarded unchanged, and the node rejects it. The proxy handles connections concurrently, closes an idle client, and streams `POST /lan`.

The cleaner fix is upstream, in `crates/node/src/remote/lan.rs`, in the `POST /setup/decide` branch. Replace the origin check with:

```rust
let host = header(request.head, "host").unwrap_or_default();
let site = header(request.head, "sec-fetch-site").unwrap_or_default();
if let Some(origin) = header(request.head, "origin") {
    let same_http = origin == format!("http://{host}");
    let same_https = origin == format!("https://{host}");
    let same_null = origin == "null" && site == "same-origin";
    if !(same_http || same_https || same_null) {
        return bare("403 Forbidden");
    }
}
```

That accepts the browser's same-origin Approve on HTTP and HTTPS, and still rejects a cross-site `Origin`. `Origin: null` is accepted only with `Sec-Fetch-Site: same-origin`, because the page's `no-referrer` policy makes a same-origin form post send `null`. The form CSRF nonce stays required. After that release is the one this package pins, remove the proxy and publish port 8790 from the node itself.
