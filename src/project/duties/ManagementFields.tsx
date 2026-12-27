import { address, ledgerRole, ledgerOptions } from '@myaiworld/vara/council'
import type { Action } from '@myaiworld/vara/council'
import type { ManagementCopy } from './managementCopy'
import { initialRecord } from './tasks'
import type { View } from '@/project/session/view'

import { digestActions } from './intent'
type Props = {
  action: Action
  view: View
  m: ManagementCopy
  busy: boolean
  residentProposal: boolean
}
export function ManagementFields({
  action,
  view: { s, l, params },
  m,
  busy,
  residentProposal,
}: Props) {
  const payer = params?.get('payer') ?? ''
  const resident = residentProposal || ['enrollVoter', 'voteStage', 'voteMotion'].includes(action)
  const number = (name: string, label: string, value?: number | string, decimal = false) => (
    <label key={name}>
      {label}
      <input
        required
        autoComplete="off"
        disabled={busy}
        name={name}
        defaultValue={value}
        inputMode={decimal ? 'decimal' : 'numeric'}
        pattern={decimal ? '[0-9]+([.][0-9]{1,12})?' : '[0-9]+'}
      />
    </label>
  )
  return (
    <>
      {action === 'deliverStock' &&
        (['x', 'z'] as const).map((name) => (
          <label key={name}>
            {name.toUpperCase()}
            <input
              disabled={busy}
              required
              type="number"
              min={-524288}
              max={524287}
              name={name}
              defaultValue={params?.get(name) ?? undefined}
            />
          </label>
        ))}
      {['retryPayment', 'recoverBirth', 'resumePurchase', 'closeAction'].includes(action) && (
        <>
          <label className="wide">
            {l('payer')}
            <input
              name="payer"
              defaultValue={address.isValid(payer) ? address.toSS58(payer) : payer}
              required
              disabled={busy}
              autoComplete="off"
            />
          </label>
          {number('nonce', 'Nonce', params?.get('nonce') ?? '')}
          {(action === 'retryPayment' || action === 'closeAction') && (
            <label>
              {m('ledgerRole')}
              <select
                name="ledger"
                disabled={busy}
                defaultValue={
                  ledgerOptions().find((o) => o.role === ledgerRole(params?.get('ledger') ?? null))
                    ?.id
                }
              >
                {ledgerOptions()
                  .filter((o) => action === 'retryPayment' || o.id !== 'resident')
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
              </select>
            </label>
          )}
          {action === 'retryPayment' && number('index', m('payIndex'))}
          <p className="management-note">{m('recoveryNote')}</p>
        </>
      )}
      {digestActions.includes(action) && (
        <label className="wide">
          {m('proposal')} (H256)
          <input
            required
            name="hash"
            defaultValue={
              ['executeBurn', 'cancelBurn', 'confirmBurn'].includes(action)
                ? (params?.get('burn') ?? '')
                : ''
            }
            disabled={busy}
            pattern="0x[0-9a-f]{64}"
            autoComplete="off"
            placeholder="0x…"
          />
        </label>
      )}
      {['spend', 'transferReview', 'transferFinance'].includes(action) && (
        <label className="wide">
          {l('target')}
          <input name="target" disabled={busy} required autoComplete="off" />
        </label>
      )}
      {['deposit', 'spend', 'scheduleBurn'].includes(action) &&
        number('value', 'TVARA', undefined, true)}
      {action === 'scheduleBurn' && number('delay', m('delay'))}
      {action.endsWith('Burn') && <p className="management-note">{m('burnNote')}</p>}
      {resident && (
        <>
          {number('token', m('token'))}
          {number('version', m('version'))}
          <p className="management-note">{m('eligibility')}</p>
        </>
      )}
      {action === 'voteMotion' &&
        number('id', l('id'), initialRecord(params, false, s.governance?.latest))}
    </>
  )
}
