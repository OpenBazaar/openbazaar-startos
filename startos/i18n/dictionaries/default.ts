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
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
