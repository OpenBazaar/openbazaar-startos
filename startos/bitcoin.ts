import {
  peerLocalHostId,
  peerPortLocal,
} from 'bitcoin-core-startos/startos/utils'
import { sdk } from './sdk'

/**
 * The bridge address of the Bitcoin service's whitelisted, bridge-only peer
 * port, or null while Bitcoin is not installed. `.const()` in main re-runs
 * main when Bitcoin is installed, removed, or moves to another port.
 */
export function bitcoinPeerAddress(
  effects: Parameters<typeof sdk.host.getBridgeAddress>[0],
) {
  return sdk.host.getBridgeAddress(effects, {
    packageId: 'bitcoind',
    hostId: peerLocalHostId,
    internalPort: peerPortLocal,
  })
}

/**
 * Checks from inside the node container that the Bitcoin peer port accepts
 * TCP connections. Exit 0 when it does.
 */
export const peerReachableScript = (address: string) => {
  const split = address.lastIndexOf(':')
  const host = address.slice(0, split).replace(/^\[|\]$/g, '')
  const port = address.slice(split + 1)
  return [
    'perl',
    '-MIO::Socket::INET',
    '-e',
    'exit(IO::Socket::INET->new(PeerAddr => $ARGV[0], PeerPort => $ARGV[1], Proto => "tcp", Timeout => 5) ? 0 : 1)',
    host,
    port,
  ]
}
