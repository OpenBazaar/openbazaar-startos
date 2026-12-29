import { i18n } from './i18n'
import { sdk } from './sdk'
import { setupPort } from './utils'

export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  const setupMulti = sdk.MultiHost.of(effects, 'setup')
  // Plain HTTP on purpose. The setup page accepts Approve only when Origin
  // is http://<host>. addSsl stays null so StartOS does not wrap this port
  // in TLS. The setup proxy still rewrites a mismatched Origin.
  const setupOrigin = await setupMulti.bindPort(setupPort, {
    protocol: 'http',
    addSsl: null,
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
