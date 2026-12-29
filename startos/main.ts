import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  apiPort,
  ensureVaultPassphrase,
  mainMounts,
  nodeCommand,
  lanPort,
  setupPort,
} from './utils'

const httpOk = (port: number, path: string) => [
  'perl',
  '-MIO::Socket::INET',
  '-e',
  `my $s = IO::Socket::INET->new(PeerAddr => "127.0.0.1:${port}", Proto => "tcp", Timeout => 5) or exit 1;
   print $s "GET ${path} HTTP/1.0\\r\\nHost: 127.0.0.1\\r\\n\\r\\n";
   my $line = <$s>;
   exit(($line && $line =~ m{HTTP/\\d\\.\\d\\s+200}) ? 0 : 1);`,
]

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting OpenBazaar'))

  const vaultPassphrase = await ensureVaultPassphrase(effects)
  // Subscribe so a restore that replaces store.json restarts the node.
  await storeJson.read((s) => s.vaultPassphrase).const(effects)

  const sub = sdk.SubContainer.of(
    effects,
    { imageId: 'ob-node' },
    mainMounts(),
    'ob-node-sub',
  )

  return sdk.Daemons.of(effects)
    .addOneshot('chown', {
      subcontainer: sub,
      exec: {
        command: ['chown', '-R', 'openbazaar:openbazaar', '/data'],
        user: 'root',
      },
      requires: [],
    })
    .addDaemon('node', {
      subcontainer: sub,
      exec: {
        command: nodeCommand,
        user: 'openbazaar',
        env: {
          OB_VAULT_PASSPHRASE: vaultPassphrase,
        },
      },
      ready: {
        display: i18n('Node'),
        gracePeriod: 90_000,
        fn: async () => {
          const api = await sdk.healthCheck.runHealthScript(
            httpOk(apiPort, '/network'),
            sub,
            {
              errorMessage: i18n('The node API is not ready'),
              message: () => i18n('The node API is ready'),
            },
          )
          if (api.result !== 'success') return api
          return sdk.healthCheck.runHealthScript(httpOk(lanPort, '/'), sub, {
            errorMessage: i18n('The setup page is not ready'),
            message: () => i18n('The node and the setup page are ready'),
          })
        },
      },
      requires: ['chown'],
    })
    .addDaemon('setup-proxy', {
      subcontainer: sub,
      exec: {
        command: ['setup-proxy'],
        user: 'openbazaar',
      },
      ready: {
        display: i18n('Setup page'),
        gracePeriod: 30_000,
        fn: () =>
          sdk.healthCheck.runHealthScript(httpOk(setupPort, '/'), sub, {
            errorMessage: i18n('The setup page is not ready'),
            message: () => i18n('The setup page is ready'),
          }),
      },
      requires: ['node'],
    })
})
