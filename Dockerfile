FROM ghcr.io/openbazaar/ob-node:0.1.0-alpha.25@sha256:71f8aa5524834b403ca83cdb9790e271ce6fd2943ebcb8c442bb4ffbef95f209

# The published image entrypoint starts a separate C Tor process and strips
# --tor. The service command runs ob-node directly so Tor stays inside the node.
# setup-proxy is the public side of port 8790. See assets/setup-proxy.pl.
COPY --chmod=755 assets/setup-proxy.pl /usr/local/bin/setup-proxy
ENTRYPOINT ["ob-node"]
