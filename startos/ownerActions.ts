import { randomBytes } from 'node:crypto'
import { chmod, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { network } from './utils'
import { sdk } from './sdk'

/**
 * Owner actions reach the node through files in its data directory.
 * ob-node watches `<data dir>/<network>/owner-actions/` when it starts with
 * OB_OWNER_ACTIONS=1, answers in `result-<id>.json`, and deletes the request,
 * which may carry the wallet passphrase. Only code running on this server,
 * such as these StartOS actions, can write that directory.
 */
const dir = () => sdk.volumes.main.subpath(`${network}/owner-actions`)

export type OwnerResult = Record<string, unknown> & {
  ok?: boolean
  error?: string
}

export async function ownerAction(
  request: Record<string, unknown>,
  timeoutMs = 45_000,
): Promise<OwnerResult> {
  const id = randomBytes(8).toString('hex')
  const base = dir()
  await mkdir(base, { recursive: true, mode: 0o700 })
  const tmp = `${base}/request-${id}.tmp`
  await writeFile(tmp, JSON.stringify(request), { mode: 0o600 })
  // The action may run as root while the node runs as openbazaar. The
  // directory is 0700 and owned by the node, so only the node and root can
  // enter it; the file itself must be readable by the node.
  await chmod(tmp, 0o644)
  await rename(tmp, `${base}/request-${id}.json`)
  const resultPath = `${base}/result-${id}.json`
  const until = Date.now() + timeoutMs
  while (Date.now() < until) {
    try {
      const text = await readFile(resultPath, 'utf8')
      await rm(resultPath, { force: true })
      return JSON.parse(text) as OwnerResult
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
  }
  await rm(`${base}/request-${id}.json`, { force: true })
  return {
    ok: false,
    error:
      'The node did not answer. Check that it is running and that this package version of the node supports owner actions.',
  }
}

/** Piconero from an XMR amount typed with up to 12 decimals, or null. */
export function xmrToPiconero(input: string): string | null {
  const value = input.replace(/[\s,_]/g, '')
  const match = /^(\d*)(?:\.(\d{0,12}))?$/.exec(value)
  if (!match || (!match[1] && !match[2])) return null
  const piconero =
    BigInt(match[1] || '0') * 1_000_000_000_000n +
    BigInt((match[2] ?? '').padEnd(12, '0') || '0')
  return piconero > 0n ? piconero.toString() : null
}

export function xmrFromPiconero(value: unknown): string {
  if (typeof value !== 'string' && typeof value !== 'number') return '?'
  const p = BigInt(value)
  const whole = p / 1_000_000_000_000n
  const frac = (p % 1_000_000_000_000n)
    .toString()
    .padStart(12, '0')
    .replace(/0+$/, '')
  return frac ? `${whole}.${frac}` : `${whole}`
}
