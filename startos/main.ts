import { bitcoinPeerAddress, peerReachableScript } from './bitcoin'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  apiPort,
  ensureVaultPassphrase,
  mainMounts,
  nodeCommand,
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

  // The Bitcoin node on this server. Null while Bitcoin is not installed.
  const bitcoinPeer = await bitcoinPeerAddress(effects).const()

  const vaultPassphrase = await ensureVaultPassphrase(effects)
  // Subscribe so a restore that replaces store.json restarts the node.
  await storeJson.read((s) => s.vaultPassphrase).const(effects)

  const sub = sdk.SubContainer.of(
    effects,
    { imageId: 'ob-node' },
    mainMounts(),
    'ob-node-sub',
  )

  const daemons = sdk.Daemons.of(effects)

  if (!bitcoinPeer) {
    // Without --peer the node would read the chain from public peers, so it
    // does not start until the Bitcoin service on this server is installed.
    // StartOS restarts main when that service appears.
    console.info(i18n('Waiting for Bitcoin on this server'))
    return daemons.addHealthCheck('bitcoin', {
      ready: {
        display: i18n('Bitcoin node'),
        fn: async () => ({
          result: 'failure',
          message: i18n(
            'Bitcoin is not installed on this server. OpenBazaar uses the Bitcoin node on this server and does not use public nodes. Install and start Bitcoin, and OpenBazaar starts on its own.',
          ),
        }),
      },
      requires: [],
    })
  }

  return daemons
    .addHealthCheck('bitcoin', {
      ready: {
        display: i18n('Bitcoin node'),
        fn: async () => {
          const probe = await sub.exec(peerReachableScript(bitcoinPeer), {
            user: 'openbazaar',
          })
          return probe.exitCode === 0
            ? {
                result: 'success',
                message: i18n('Connected to the Bitcoin node on this server'),
              }
            : {
                result: 'failure',
                message: i18n(
                  'The Bitcoin node on this server is not accepting connections. Start Bitcoin and wait for it to finish starting.',
                ),
              }
        },
      },
      requires: [],
    })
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
        command: nodeCommand(bitcoinPeer),
        user: 'openbazaar',
        env: {
          OB_VAULT_PASSPHRASE: vaultPassphrase,
          // Lets the owner send Lightning and Monero, and approve sends that
          // paired devices ask for, through this package's StartOS actions.
          OB_OWNER_ACTIONS: '1',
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
          return sdk.healthCheck.runHealthScript(httpOk(setupPort, '/'), sub, {
            errorMessage: i18n('The setup page is not ready'),
            message: () => i18n('The node and the setup page are ready'),
          })
        },
      },
      requires: ['chown'],
    })
})
