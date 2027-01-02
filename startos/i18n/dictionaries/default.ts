export const DEFAULT_LANG = 'en_US'

const dict = {
  // main.ts
  'Starting OpenBazaar': 0,
  Node: 1,
  'The node API is ready': 2,
  'The node API is not ready': 3,
  'Setup page': 4,
  'The setup page is ready': 5,
  'The setup page is not ready': 6,
  'The node and the setup page are ready': 8,

  // interfaces.ts
  'The pairing page and the encrypted channel paired devices use': 7,

  // bitcoin.ts, dependencies.ts, main.ts: the Bitcoin node on this server
  'Bitcoin node': 9,
  'Waiting for Bitcoin on this server': 10,
  'Bitcoin is not installed on this server. OpenBazaar uses the Bitcoin node on this server and does not use public nodes. Install and start Bitcoin, and OpenBazaar starts on its own.': 11,
  'Connected to the Bitcoin node on this server': 12,
  'The Bitcoin node on this server is not accepting connections. Start Bitcoin and wait for it to finish starting.': 13,
  'OpenBazaar reads the Bitcoin chain from the Bitcoin node on this server, not from public nodes.': 14,
  'OpenBazaar needs Bitcoin to compute and serve compact block filters': 15,

  // actions/ownerSends.ts
  'Address or Lightning invoice': 16,
  Amount: 17,
  'Approve and send': 18,
  'Approve or Reject a Send Request': 19,
  'Approve or reject a send that a paired device asked for. Approving sends exactly what the device asked for.': 20,
  'Check it carefully. Sends cannot be reversed.': 21,
  Decision: 22,
  'Lightning withdrawal only: withdraw all on-chain funds.': 23,
  'Monero: XMR, up to 12 decimals. Lightning withdrawal: whole sats. Leave empty for a Lightning invoice, which carries its amount.': 24,
  'Needed to approve. The device never sends it.': 25,
  'Needed to send. Leave empty to only preview.': 26,
  'Off: only preview the amount and fee. On: send, with the wallet passphrase.': 27,
  'Pay a Lightning invoice': 28,
  Reject: 29,
  'Request ID': 30,
  'Send Lightning or Monero': 31,
  'Send Monero or Lightning funds out, as the owner, from this server': 32,
  'Send Monero to an address': 33,
  'Send now': 34,
  'Show the Lightning and Monero balances, and the sends that paired devices asked the owner to approve': 35,
  'The ID shown by Wallet Status and Send Requests.': 36,
  'Wallet Status and Send Requests': 37,
  'Wallet passphrase': 38,
  'What to send': 39,
  'Withdraw Lightning on-chain funds to a Bitcoin address': 40,
  'Withdraw everything': 41,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
