import { autoconfig } from 'bitcoin-core-startos/startos/actions/config/autoconfig'
import { i18n } from './i18n'
import { sdk } from './sdk'

/**
 * OpenBazaar reads the chain from compact block filters (BIP157/158) over
 * the Bitcoin peer protocol. It connects to the whitelisted bridge-only
 * peer port of the Bitcoin service, the one StartOS provides for dependent
 * services, and to no other peer.
 */
const bitcoind = sdk.Dependency.required('bitcoind', {
  description: i18n(
    'OpenBazaar reads the Bitcoin chain from the Bitcoin node on this server, not from public nodes.',
  ),
  metadata: {
    title: 'Bitcoin',
    icon: 'https://raw.githubusercontent.com/Start9Labs/bitcoin-core-startos/feec0b1dae42961a257948fe39b40caf8672fce1/dep-icon.svg',
  },
  // The first releases that bind the bridge-only peer-local port.
  versionRange:
    '(>=28.4:42 && <29) || (>=29.5:4 && <30) || (>=30.4:4 && <31) || >=31.2:4 || >=#knotsprerdts:29.3:33 || >=#roots:29.4:1',
  kind: 'running',
  healthChecks: ['bitcoind'],
}).withInit(async (effects) => {
  await sdk.action.createTask(effects, 'bitcoind', autoconfig, 'critical', {
    input: {
      kind: 'partial',
      accept: [
        {
          blockfilters: { blockfilterindex: true, peerblockfilters: true },
        },
      ],
      set: {
        blockfilters: { blockfilterindex: true, peerblockfilters: true },
      },
    },
    when: { condition: 'input-not-matches', once: false },
    reason: i18n(
      'OpenBazaar needs Bitcoin to compute and serve compact block filters',
    ),
  })
})

export const dependencies = sdk.Dependencies.of().addDependency(bitcoind)
