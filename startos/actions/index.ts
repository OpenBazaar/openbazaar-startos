import { sdk } from '../sdk'
import { decideSendRequest, sendFunds, walletStatus } from './ownerSends'

export const actions = sdk.Actions.of()
  .addAction(walletStatus)
  .addAction(sendFunds)
  .addAction(decideSendRequest)
