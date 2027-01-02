import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { utils } from '@start9labs/start-sdk'

const source = readFileSync(new URL('./utils.ts', import.meta.url), 'utf8')
const charset = source.match(
  /export const vaultPassphraseCharset = '([^']+)'/,
)?.[1]
const length = Number(
  source.match(/export const vaultPassphraseLength = (\d+)/)?.[1],
)

test('the package charset generates a vault passphrase through the SDK parser', () => {
  assert.equal(charset, 'a-z,A-Z,0-9')
  assert.equal(length, 32)
  assert.match(source, /charset: vaultPassphraseCharset/)
  const passphrase = utils.getDefaultString({ charset, len: length })
  assert.equal(passphrase.length, length)
  assert.match(passphrase, /^[A-Za-z0-9]+$/)
})

test('the SDK parser rejects the unseparated charset used before', () => {
  assert.throws(
    () => utils.getDefaultString({ charset: 'a-zA-Z0-9', len: 8 }),
    /unexpected "A"/,
  )
})

test('the node command always names the Bitcoin peer on this server', () => {
  assert.match(source, /export function nodeCommand\(bitcoinPeer: string\)/)
  assert.match(source, /'--peer',\s*bitcoinPeer,/)
  const main = readFileSync(new URL('./main.ts', import.meta.url), 'utf8')
  // Without a Bitcoin address, main returns before the node daemon is added.
  const guard = main.indexOf('if (!bitcoinPeer)')
  const daemon = main.indexOf("addDaemon('node'")
  assert.ok(guard > 0 && daemon > guard)
})
