import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.1.0-alpha.26:0',
  releaseNotes: {
    en_US:
      'Updates the home node to OpenBazaar 0.1.0-alpha.26 and runs it on Bitcoin mainnet. This alpha uses real bitcoin. Confirm the recovery phrase backup before receiving funds. The node starts with Tor, so Lightning, Monero, and Zcash also come up on their public mainnet rails. Turn a coin off in Settings if you do not want it. Moderated escrow stays off on mainnet. The setup page proxy is removed because alpha.26 accepts the browser Approve on its own. Data from an earlier testnet4 install stays under /data/testnet4 and is not opened by the mainnet node.',
    es_ES:
      'Actualiza el nodo doméstico a OpenBazaar 0.1.0-alpha.26 y lo ejecuta en la mainnet de Bitcoin. Esta alfa usa bitcoin real. Confirma la copia de seguridad de la frase de recuperación antes de recibir fondos. El nodo se inicia con Tor, así que Lightning, Monero y Zcash también se activan en sus redes públicas de mainnet. El depósito en garantía moderado sigue desactivado en mainnet.',
    de_DE:
      'Aktualisiert den Heimknoten auf OpenBazaar 0.1.0-alpha.26 und betreibt ihn im Bitcoin-Mainnet. Diese Alpha-Version verwendet echte Bitcoin. Bestätige die Sicherung der Wiederherstellungsphrase, bevor du Guthaben empfängst. Der Knoten startet mit Tor, daher starten auch Lightning, Monero und Zcash auf ihren öffentlichen Mainnet-Netzwerken. Moderiertes Treuhand bleibt im Mainnet ausgeschaltet.',
    pl_PL:
      'Aktualizuje węzeł domowy do OpenBazaar 0.1.0-alpha.26 i uruchamia go w sieci głównej Bitcoina. Ta wersja alfa używa prawdziwych bitcoinów. Potwierdź kopię zapasową frazy odzyskiwania przed otrzymaniem środków. Węzeł uruchamia się z Torem, więc Lightning, Monero i Zcash również uruchamiają się w swoich publicznych sieciach głównych. Moderowany escrow pozostaje wyłączony w sieci głównej.',
    fr_FR:
      'Met à jour le nœud domestique vers OpenBazaar 0.1.0-alpha.26 et l’exécute sur le mainnet Bitcoin. Cette alpha utilise de vrais bitcoins. Confirmez la sauvegarde de la phrase de récupération avant de recevoir des fonds. Le nœud démarre avec Tor, donc Lightning, Monero et Zcash démarrent aussi sur leurs réseaux mainnet publics. L’entiercement modéré reste désactivé sur le mainnet.',
  },
  migrations: {
    up: async ({ effects }) => {
      const { ensureVaultPassphrase } = await import('../utils')
      await ensureVaultPassphrase(effects)
    },
    down: IMPOSSIBLE,
  },
})
