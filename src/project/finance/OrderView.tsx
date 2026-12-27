import { Actions } from '../duties/Actions'
import { address, ledgerRole, ledgerOptions } from '@myaiworld/vara/council'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import type { View } from '@/project/session/view'
import { AccountId, Facts, message } from '@/project/ui/Facts'
export function OrderView({ view }: { view: View }) {
  const { s, params, l, client, link } = view
  const navigate = useNavigate()
  const payer = params.get('payer') ?? '',
    nonce = params.get('nonce') ?? ''
  const ledger = ledgerRole(params.get('ledger'))
  const query = useQuery({
    queryKey: ['order', s.hash, payer, nonce, ledger],
    enabled: !!payer && !!nonce,
    queryFn: () => client.order(s.hash, payer, nonce, ledger),
  })
  const data = query.data
  return (
    <article>
      <h2>{l('order')}</h2>
      <form className="query-row multi-query order-query"
        key={[payer, nonce, ledger].join()}
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          navigate(
            link(3, {
              payer: String(form.get('payer')).trim(),
              nonce: String(form.get('nonce')),
              ...(form.get('ledger') ? { ledger: String(form.get('ledger')) } : {}),
            }),
          )
        }}
      >
        <label>
          {l('programLedger')}
          <select
            name="ledger"
            defaultValue={ledgerOptions().find((o) => o.role === ledger)?.id ?? ''}
          >
            <option value="">{l('autoLedger')}</option>
            {ledgerOptions().map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="wide">
          {l('payer')}
          <input name="payer" required defaultValue={address.isValid(payer) ? address.toSS58(payer) : payer} />
        </label>
        <label>
          Nonce
          <input name="nonce" required defaultValue={nonce} inputMode="numeric" pattern="[0-9]+" />
        </label>
        <button>{l('find')}</button>
      </form>
      {payer &&
        nonce &&
        (data ? (
          <>
            <Facts
              rows={[
                [
                  l('programLedger'),
                  data.ledger ? ledgerOptions().find((o) => o.role === data.ledger)?.label : '—',
                ],
                [l('rules'), data.version ?? '—'],
                [l('source'), data.source],
                [l('action'), data.action],
                [l('round'), data.round],
                [l('received'), data.attached],
                [l('locked'), data.locked],
                [l('refundSent'), data.refund],
              ]}
            />
            {data.ledger && (
              <Actions
                view={view}
                fields={{ ledger: data.ledger }}
                items={[
                  ...(data.payments.some((p) => !p.message) ? ['retryPayment' as const] : []),
                  ...(data.ledger === 3
                    ? ['recoverBirth' as const]
                    : data.ledger === 5
                      ? ['resumePurchase' as const, 'closeAction' as const]
                      : ['closeAction' as const]),
                ]}
              />
            )}
            {data.payments.map((p, i) => (
              <Facts
                key={i}
                rows={[
                  [p.purpose === 1 ? l('projectSent') : l('refundSent'), p.value + ' TVARA'],
                  [l('target'), <AccountId value={p.recipient} l={l} />],
                  ['Message ID', p.message ?? l('pending')],
                  [
                    l('receipt'),
                    p.credit ? (
                      <Link to={link(3, { end: p.credit.block })}>
                        #{p.credit.block} / {p.credit.index} / {p.credit.hash}
                      </Link>
                    ) : p.message ? (
                      l('error') + ' · Gear ' + p.sentAt
                    ) : (
                      l('due')
                    ),
                  ],
                ]}
              />
            ))}
          </>
        ) : query.error?.message === 'AMBIGUOUS_LEDGER' ? (
          <p role="alert">{l('conflict')}</p>
        ) : (
          message(query, l)
        ))}
    </article>
  )
}
