FROM ghcr.io/openbazaar/ob-node:0.1.0-alpha.26@sha256:42372454a34b759e082930f2b1d71cca273524f42eb7961edb2e142d5addc8f7

# The published image entrypoint starts a separate C Tor process and strips
# --tor. The service command runs ob-node directly so Tor stays inside the node.
# The node serves the setup page on 8790 itself. alpha.26 accepts the browser's
# same-origin Approve, so no proxy sits in front of it.
ENTRYPOINT ["ob-node"]
