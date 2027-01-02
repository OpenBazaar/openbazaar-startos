# OpenBazaar

This alpha uses real bitcoin. The home node runs on Bitcoin mainnet. Confirm the recovery phrase backup before receiving funds.

This package starts the node with Tor, so Lightning, Monero, and Zcash also come up on their public mainnet rails. Turn a coin off in Settings if you do not want it. Moderated escrow stays off on mainnet.

## Documentation

- [Home node](https://github.com/OpenBazaar/openbazaar-rs/blob/main/docs/home-node.md) — how the home node, pairing, and device management work.

## What you get on StartOS

- A home node that keeps the store, orders, and wallet on this server.
- A **Setup page** interface for pairing the first device.
- A vault passphrase created on install and kept in StartOS backups.

Paired devices reach the node over Tor. The node already sends its own peer traffic over Tor, so publishing the setup page through a tunnel does not by itself hide the server from those peers. If you use a tunnel to keep the home IP private, send the node's outbound traffic through that tunnel too.

## Getting set up

1. Install **Bitcoin Core** on this server, start it, and run the **Auto-Configure** task OpenBazaar asks for, which turns on compact block filters. OpenBazaar reads the Bitcoin chain only from the Bitcoin node on this server, never from public nodes. Until Bitcoin is installed, OpenBazaar waits and does not start.
2. Start OpenBazaar and wait until **Node** and **Bitcoin node** are healthy.
3. Open the **Setup page** interface promptly. Until a device is paired, anyone who can open that page can pair with the node.
4. In the OpenBazaar app, choose **Connect to my home node**, then scan the QR code or type the eight words.
5. Check that both screens show the same four pictures. Press **Approve** only if they match.
6. On that first device, finish wallet setup and write down the 12-word backup phrase. It is shown once. Confirm that backup before you receive any funds. The phrase recovers real bitcoin.
7. Create a StartOS backup. The backup holds the node data and the vault passphrase. The 12-word phrase is separate, and StartOS cannot show it.

A pairing code works once and expires. Reload the setup page for a new code.

## Using OpenBazaar

Day-to-day store, order, and wallet work happens in the OpenBazaar app on a paired device.

### Sending Lightning and Monero

A paired device cannot send Lightning or Monero out of the wallet by itself. The owner sends, or approves a send, from this server's **Actions**:

- **Send Lightning or Monero** sends Monero to an address, pays a Lightning invoice, or withdraws Lightning on-chain funds to a Bitcoin address. Leave **Send now** off to preview the amount and fee first. Turn it on and enter the wallet passphrase to send.
- **Wallet Status and Send Requests** shows the balances and the sends that paired devices asked you to approve, with each request's ID.
- **Approve or Reject a Send Request** approves or rejects one of those requests by ID. Approving needs the wallet passphrase and sends exactly what the device asked for.

The wallet passphrase is entered only in these StartOS actions. A paired device never sends it with a request, and a request expires after 24 hours.

### Setup page

While no device is paired, the page shows a QR code, eight words, and Approve or Reject for a waiting device. After the first pairing, the page shows that the node is running and does not show a pairing code.

### Pair more devices

After the first device, pair another from a device that is already paired: **Settings → Home node → Pair a new device**. Remove a device from the same screen. **Remove and change address** also moves the node to a new onion address. Use that when a device was lost or stolen.

### Back up

Keep both of these:

- The 12-word wallet phrase, written down offline. It recovers the wallet's coins on its own.
- A StartOS backup, made after pairing and after important changes. It saves the store, orders, paired devices, and the vault passphrase.

Restoring a backup returns the node to the moment of that backup. Devices paired later must pair again. Do not change the vault passphrase. A different passphrase cannot open the vault.

## Limitations

- This alpha uses real bitcoin on mainnet.
- Moderated escrow is not available on mainnet.
- mDNS does not leave the container, and the node reports its own container addresses for the LAN channel. The OpenBazaar app therefore reaches a paired node over Tor, including at home.
