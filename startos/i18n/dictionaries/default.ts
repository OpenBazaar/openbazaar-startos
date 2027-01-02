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

} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
