import { i18n } from '../i18n'
import {
  ownerAction,
  xmrFromPiconero,
  xmrToPiconero,
  type OwnerResult,
} from '../ownerActions'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

type Row = { name: string; value: string; description?: string | null }

const textResult = (title: string, message: string) => ({
  version: '1' as const,
  title,
  message,
  result: null,
})

const rows = (title: string, message: string | null, list: Row[]) => ({
  version: '1' as const,
  title,
  message,
  result: {
    type: 'group' as const,
    value: list.map((row) => ({
      type: 'single' as const,
      name: row.name,
      description: row.description ?? null,
      value: row.value,
      masked: false,
      copyable: false,
      qr: false,
      launchable: null,
    })),
  },
})

const str = (value: unknown) =>
  value === undefined || value === null ? '' : String(value)

function describeRequest(r: Record<string, unknown>): string {
  switch (r.kind) {
    case 'ln-send':
      return `Pay Lightning invoice ${str(r.invoice)}`
    case 'ln-withdraw':
      return r.max
        ? `Withdraw all Lightning on-chain funds to ${str(r.address)}`
        : `Withdraw ${str(r.amountSats)} sats from Lightning on chain to ${str(r.address)}`
    case 'xmr-send':
      return `Send ${xmrFromPiconero(r.amountPiconero)} XMR to ${str(r.address)}`
    default:
      return str(r.kind)
  }
}

function sendRows(result: OwnerResult): Row[] {
  const list: Row[] = []
  if (result.amountSats !== undefined)
    list.push({ name: 'Amount', value: `${str(result.amountSats)} sats` })
  if (result.amountPiconero !== undefined)
    list.push({
      name: 'Amount',
      value: `${xmrFromPiconero(result.amountPiconero)} XMR`,
    })
  if (result.fee !== undefined)
    list.push({
      name: 'Network fee',
      value: `${xmrFromPiconero(result.fee)} XMR`,
    })
  if (result.feeSats !== undefined)
    list.push({ name: 'Routing fee', value: `${str(result.feeSats)} sats` })
  if (result.address !== undefined)
    list.push({ name: 'To', value: str(result.address) })
  if (result.txid !== undefined)
    list.push({ name: 'Transaction ID', value: str(result.txid) })
  if (result.paymentHash !== undefined)
    list.push({ name: 'Payment hash', value: str(result.paymentHash) })
  if (result.status !== undefined)
    list.push({ name: 'Status', value: str(result.status) })
  return list
}

export const walletStatus = sdk.Action.withoutInput(
  'wallet-status',
  async () => ({
    name: i18n('Wallet Status and Send Requests'),
    description: i18n(
      'Show the Lightning and Monero balances, and the sends that paired devices asked the owner to approve',
    ),
    warning: null,
    allowedStatuses: 'only-running',
    group: null,
    visibility: 'enabled',
  }),
  async () => {
    const result = await ownerAction({ action: 'status' })
    if (!result.ok)
      return textResult(
        i18n('Wallet Status and Send Requests'),
        str(result.error),
      )
    const lock = (result.lock ?? {}) as Record<string, unknown>
    const ln = (result.lightning ?? {}) as Record<string, unknown>
    const xmr = (result.monero ?? {}) as Record<string, unknown>
    const balance = (xmr.balance ?? {}) as Record<string, unknown>
    const lnBalances = (ln.balances ?? {}) as Record<string, unknown>
    const list: Row[] = [
      { name: 'Wallet lock', value: str(lock.state) },
      {
        name: 'Lightning',
        value: ln.enabled
          ? `${str(lnBalances.lightningSats ?? 0)} sats in channels, ${str(lnBalances.onchainSats ?? 0)} sats on chain`
          : 'off',
      },
      {
        name: 'Monero',
        value: xmr.enabled
          ? `${str(balance.unlockedXmr ?? 0)} XMR unlocked, ${str(balance.pendingXmr ?? 0)} XMR pending`
          : 'off',
      },
    ]
    const requests = (result.deviceRequests ?? []) as Record<string, unknown>[]
    const pending = requests.filter((r) => r.status === 'pending')
    for (const r of pending) {
      list.push({
        name: `Request ${str(r.id)}`,
        value: describeRequest(r),
        description: `From device ${str(r.device)}`,
      })
    }
    if (!pending.length)
      list.push({
        name: 'Send requests from paired devices',
        value: 'none waiting',
      })
    return rows(i18n('Wallet Status and Send Requests'), null, list)
  },
)

const sendSpec = InputSpec.of({
  kind: Value.select({
    name: i18n('What to send'),
    description: null,
    default: 'xmr-send',
    values: {
      'xmr-send': i18n('Send Monero to an address'),
      'ln-send': i18n('Pay a Lightning invoice'),
      'ln-withdraw': i18n(
        'Withdraw Lightning on-chain funds to a Bitcoin address',
      ),
    },
  }),
  destination: Value.textarea({
    name: i18n('Address or Lightning invoice'),
    description: i18n('Check it carefully. Sends cannot be reversed.'),
    required: true,
    default: null,
    placeholder: null,
    minLength: null,
    maxLength: null,
    patterns: [],
  }),
  amount: Value.text({
    name: i18n('Amount'),
    description: i18n(
      'Monero: XMR, up to 12 decimals. Lightning withdrawal: whole sats. Leave empty for a Lightning invoice, which carries its amount.',
    ),
    required: false,
    default: null,
    placeholder: null,
    masked: false,
    minLength: null,
    maxLength: null,
    patterns: [],
  }),
  max: Value.toggle({
    name: i18n('Withdraw everything'),
    description: i18n(
      'Lightning withdrawal only: withdraw all on-chain funds.',
    ),
    default: false,
  }),
  passphrase: Value.text({
    name: i18n('Wallet passphrase'),
    description: i18n('Needed to send. Leave empty to only preview.'),
    required: false,
    default: null,
    placeholder: null,
    masked: true,
    minLength: null,
    maxLength: null,
    patterns: [],
  }),
  confirm: Value.toggle({
    name: i18n('Send now'),
    description: i18n(
      'Off: only preview the amount and fee. On: send, with the wallet passphrase.',
    ),
    default: false,
  }),
})

export const sendFunds = sdk.Action.withInput(
  'send-funds',
  async () => ({
    name: i18n('Send Lightning or Monero'),
    description: i18n(
      'Send Monero or Lightning funds out, as the owner, from this server',
    ),
    warning: null,
    allowedStatuses: 'only-running',
    group: null,
    visibility: 'enabled',
  }),
  sendSpec,
  async () => ({}),
  async ({ input }) => {
    const request: Record<string, unknown> = {
      action: input.confirm ? 'send' : 'preview',
      kind: input.kind,
    }
    if (input.kind === 'ln-send') {
      request.invoice = input.destination.trim()
    } else {
      request.address = input.destination.trim()
    }
    if (input.kind === 'ln-withdraw') {
      if (input.max) request.max = true
      else request.amountSats = Number(input.amount ?? '')
    }
    if (input.kind === 'xmr-send') {
      const piconero = xmrToPiconero(input.amount ?? '')
      if (!piconero)
        return textResult(
          i18n('Send Lightning or Monero'),
          'Enter the amount in XMR above zero.',
        )
      request.amountPiconero = piconero
    }
    if (input.passphrase) request.passphrase = input.passphrase
    const result = await ownerAction(request)
    if (!result.ok)
      return textResult(i18n('Send Lightning or Monero'), str(result.error))
    return rows(
      i18n('Send Lightning or Monero'),
      result.sent
        ? 'Sent.'
        : 'Preview only. Nothing was sent. Run this again with Send now on to send.',
      sendRows(result),
    )
  },
)

const decideSpec = InputSpec.of({
  id: Value.text({
    name: i18n('Request ID'),
    description: i18n('The ID shown by Wallet Status and Send Requests.'),
    required: true,
    default: null,
    placeholder: null,
    masked: false,
    minLength: null,
    maxLength: null,
    patterns: [],
  }),
  decision: Value.select({
    name: i18n('Decision'),
    description: null,
    default: 'approve',
    values: {
      approve: i18n('Approve and send'),
      reject: i18n('Reject'),
    },
  }),
  passphrase: Value.text({
    name: i18n('Wallet passphrase'),
    description: i18n('Needed to approve. The device never sends it.'),
    required: false,
    default: null,
    placeholder: null,
    masked: true,
    minLength: null,
    maxLength: null,
    patterns: [],
  }),
})

export const decideSendRequest = sdk.Action.withInput(
  'decide-send-request',
  async () => ({
    name: i18n('Approve or Reject a Send Request'),
    description: i18n(
      'Approve or reject a send that a paired device asked for. Approving sends exactly what the device asked for.',
    ),
    warning: null,
    allowedStatuses: 'only-running',
    group: null,
    visibility: 'enabled',
  }),
  decideSpec,
  async () => ({}),
  async ({ input }) => {
    const title = i18n('Approve or Reject a Send Request')
    const id = input.id.trim()
    if (input.decision === 'reject') {
      const result = await ownerAction({ action: 'reject', id })
      return textResult(
        title,
        result.ok ? `Request ${id} rejected.` : str(result.error),
      )
    }
    if (!input.passphrase)
      return textResult(title, 'Enter the wallet passphrase to approve.')
    const result = await ownerAction({
      action: 'approve',
      id,
      passphrase: input.passphrase,
      confirm: true,
    })
    if (!result.ok) return textResult(title, str(result.error))
    return rows(title, `Request ${id} approved and sent.`, sendRows(result))
  },
)
