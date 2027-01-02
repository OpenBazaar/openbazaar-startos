import { utils } from '@start9labs/start-sdk'
import { access } from 'node:fs/promises'
import { storeJson } from './fileModels/store.json'
import { sdk } from './sdk'

export const apiPort = 8787
export const setupPort = 8790

/**
 * alpha.26 starts on mainnet when no network is given. Pass it explicitly
 * anyway, so the package's network is visible in the command. Change this
 * constant, the image pin, and the version together.
 */
export const network = 'mainnet'

/**
 * With --lan and no --lan-listen, the node listens on all interfaces at
 * 8790, which is the port StartOS binds to the setup interface.
 *
 * --tor runs Tor inside the node. On mainnet, a node with Tor starts
 * Lightning, Monero, and Zcash on their public mainnet rails even when
 * --lightning, --xmr-daemon, and --zec-indexer are omitted, unless the
 * coin is turned off in Settings. The explicit --xmr-daemon default and
 * --lightning kept from the earlier package start the same rails.
 *
 * --peer makes the node read compact block filters from only the peers
 * named, with no public peers and no public server fallback. The package
 * names the Bitcoin service on this server. --peer is never omitted: with
 * no --peer the node would use public peers.
 */
export function nodeCommand(bitcoinPeer: string): [string, ...string[]] {
  return [
    'ob-node',
    'serve',
    String(apiPort),
    '--remote',
    '--lan',
    '--web-dir',
    '/usr/share/openbazaar/web',
    '--data-dir',
    '/data',
    '--network',
    network,
    '--vault',
    'passphrase',
    '--tor',
    '--xmr-daemon',
    'default',
    '--lightning',
    '--peer',
    bitcoinPeer,
  ]
}

export function mainMounts() {
  return sdk.Mounts.of().mountVolume({
    volume: sdk.volumes.main,
    subpath: null,
    mountpoint: '/data',
    readonly: false,
  })
}

async function vaultAlreadyCreated(): Promise<boolean> {
  for (const name of [`${network}/vault.lock`, `${network}/vault.key`]) {
    try {
      await access(sdk.volumes.main.subpath(name))
      return true
    } catch {
      // Missing is the normal first-start case.
    }
  }
  return false
}

type Effects = Parameters<typeof storeJson.merge>[0]

/**
 * Ranges are comma-separated. `a-zA-Z0-9` is one range `a-z` followed by
 * the unexpected character `A`, which the SDK parser rejects.
 */
export const vaultPassphraseCharset = 'a-z,A-Z,0-9'
export const vaultPassphraseLength = 32

export function newVaultPassphrase(): string {
  return utils.getDefaultString({
    charset: vaultPassphraseCharset,
    len: vaultPassphraseLength,
  })
}

/**
 * The vault is sealed with the passphrase from the first start. A later
 * passphrase cannot open it, and a missing passphrase makes ob-node fall
 * back to writing the vault key beside the data. Generate once, then reuse.
 *
 * Install writes it from `setupOnInit` and the version migration. `main`
 * reads that stored value on every start and generates only when both the
 * passphrase and the vault are still absent.
 */
export async function ensureVaultPassphrase(effects: Effects): Promise<string> {
  const existing = await storeJson.read((s) => s.vaultPassphrase).once()
  if (existing) return existing
  if (await vaultAlreadyCreated()) {
    throw new Error(
      'The vault passphrase is missing, and this node already has a vault. Restore the StartOS backup that contains the passphrase. A new passphrase cannot open the existing vault.',
    )
  }
  const vaultPassphrase = newVaultPassphrase()
  await storeJson.merge(effects, { vaultPassphrase })
  return vaultPassphrase
}
