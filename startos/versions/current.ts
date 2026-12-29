import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.1.0-alpha.25:1',
  releaseNotes: {
    en_US:
      'First StartOS package for the OpenBazaar home node. This release is testnet only. The vault passphrase uses the SDK charset parser.',
    es_ES:
      'Primer paquete de StartOS para el nodo doméstico de OpenBazaar. Esta versión es solo para testnet.',
    de_DE:
      'Erstes StartOS-Paket für den OpenBazaar-Heimknoten. Diese Version ist nur für das Testnet.',
    pl_PL:
      'Pierwszy pakiet StartOS dla węzła domowego OpenBazaar. To wydanie jest tylko dla testnetu.',
    fr_FR:
      'Premier paquet StartOS pour le nœud domestique OpenBazaar. Cette version est réservée au testnet.',
  },
  migrations: {
    up: async ({ effects }) => {
      const { ensureVaultPassphrase } = await import('../utils')
      await ensureVaultPassphrase(effects)
    },
    down: IMPOSSIBLE,
  },
})
