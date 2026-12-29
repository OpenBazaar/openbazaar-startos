import { sdk } from '../sdk'
import { dependencies } from '../dependencies'
import { setInterfaces } from '../interfaces'
import { versionGraph } from '../versions'
import { actions } from '../actions'
import { restoreInit } from '../backups'
import { ensureVaultPassphrase } from '../utils'

const vaultPassphrase = sdk.setupOnInit(async (effects) => {
  await ensureVaultPassphrase(effects)
})

export const init = sdk.setupInit(
  restoreInit,
  versionGraph,
  setInterfaces,
  actions,
  dependencies,
  vaultPassphrase,
)

export const uninit = sdk.setupUninit(versionGraph)
