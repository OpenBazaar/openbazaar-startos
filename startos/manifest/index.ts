import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'openbazaar',
  title: 'OpenBazaar',
  license: 'MIT',
  packageRepo: 'https://github.com/OpenBazaar/openbazaar-startos',
  upstreamRepo: 'https://github.com/OpenBazaar/openbazaar-rs',
  marketingUrl: 'https://github.com/OpenBazaar/openbazaar-rs',
  donationUrl: null,
  description: { short, long },
  volumes: ['main', 'startos'],
  images: {
    'ob-node': {
      source: { dockerBuild: {} },
      arch: ['x86_64', 'aarch64'],
    },
  },
})
