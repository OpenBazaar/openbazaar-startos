import { i18n } from './i18n'
import { sdk } from './sdk'
import { setupPort } from './utils'

export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  const setupMulti = sdk.MultiHost.of(effects, 'setup')
  // StartOS terminates TLS and forwards the browser Host and Origin.
  // setup-proxy rewrites only a same-origin Approve. See assets/setup-proxy.pl.
  const setupOrigin = await setupMulti.bindPort(setupPort, {
    protocol: 'http',
    preferredExternalPort: setupPort,
  })
  const setup = sdk.createInterface(effects, {
    name: i18n('Setup page'),
    id: 'setup',
    description: i18n(
      'The pairing page and the encrypted channel paired devices use',
    ),
    type: 'ui',
    masked: false,
    schemeOverride: null,
    username: null,
    path: '',
    query: {},
  })

  return [await setupOrigin.export([setup])]
})
