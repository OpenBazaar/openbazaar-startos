# Updating the upstream version

This package wraps the published OpenBazaar node image `ghcr.io/openbazaar/ob-node`. The image is public and multi-arch. The package `Dockerfile` starts `FROM` that image and adds the setup proxy.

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

## Applying the bump

- Update the `FROM` line in `Dockerfile` to the new tag and its multi-arch index digest.
- Set `startos/versions/current.ts` to the upstream version with a `:0` downstream revision. Keep a prerelease suffix in the upstream portion, for example `0.1.0-alpha.25:0`.
- Check that `ob-node serve --help` in the new image still accepts the flags in `startos/utils.ts`, and that `--vault passphrase` still reads `OB_VAULT_PASSPHRASE` and still falls back to a file vault when that variable is unset.
- Check whether `POST /setup/decide` still requires `Origin` to equal `http://<Host>`. If upstream accepts the StartOS origin on its own, the proxy rewrite in `assets/setup-proxy.pl` can be revisited.
