import { i18n } from './i18n'
import { sdk } from './sdk'
import { setupPort } from './utils'

export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  const setupMulti = sdk.MultiHost.of(effects, 'setup')
  // StartOS terminates TLS and forwards the browser Host and Origin.
  // alpha.26 accepts a same-origin Approve on HTTP and HTTPS, so the node
  // serves this port directly.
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
