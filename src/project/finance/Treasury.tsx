import { Actions } from '../duties/Actions'
import { programs } from '@myaiworld/vara/council'
import { Landmark, Clock3 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import type { View } from '@/project/session/view'
import { Facts, AccountId, message } from '@/project/ui/Facts'
export function Treasury({ view }: { view: View }) {
  const { s, client, l, params, pin, link } = view
  const navigate = useNavigate()
  const id = params.get('burn') ?? ''
  const vault = s.vault
  const query = useQuery({
    queryKey: ['burn', s.hash, id],
    enabled: !!id && !!vault && !!client.burnOrder,
    queryFn: () => client.burnOrder!(s.hash, id),
  })
  if (!programs(pin).some((p) => p.id === 'treasury')) return null
  if (!vault)
    return (
      <p role="alert">
        {l('vaultTitle')} · {l('error')}
      </p>
    )
  const order = query.data
  const states = [
    'error',
    order && order.execute <= s.gear ? 'ready' : 'pending',
    'byFinance',
    'byExpiry',
    'burnCancelled',
  ] as const
  return (
    <div className="columns treasury">
      <article>
        <h2>
          <Landmark size={21} />
          {l('vaultTitle')} · TVARA
        </h2>
        <div className="vault-total">
          <span>{l('spendable')}</span>
          <strong>{vault.available}</strong>
        </div>
        <Facts
          rows={[
            [l('vaultIn'), vault.received],
            [l('vaultTopUp'), vault.deposited],
            [l('vaultOut'), vault.withdrawn],
            [l('vaultWaiting'), vault.pending],
            [l('vaultLocked'), vault.locked],
            [l('verifiedBurn'), vault.burned],
            [l('vaultOwner'), <AccountId key={vault.finance} value={vault.finance} l={l} />],
          ]}
        />
        <Actions view={view} items={['deposit', 'spend', 'transferFinance']} />
      </article>
      <article>
        <h2>
          <Clock3 size={21} />
          {l('burnLookup')}
        </h2>
        <p>{l('burnNote')}</p>
        {s.governance?.stage === 1 && <Actions view={view} items={['scheduleBurn']} />}
        <form className="query-row"
          key={id}
          onSubmit={(event) => {
            event.preventDefault()
            const burn = String(new FormData(event.currentTarget).get('burn')).toLowerCase()
            navigate(link(3, { burn }))
          }}
        >
          <label>
            {l('proposalDigest')} · H256
            <input
              name="burn"
              pattern="0x[0-9a-fA-F]{64}"
              placeholder="0x…"
              maxLength={66}
              required
              defaultValue={id}
            />
          </label>
          <button>{l('find')}</button>
        </form>
        {order ? (
          <>
            <div className="burn-result">
              {l(states[order.status] ?? 'error')} · {order.amount} TVARA
            </div>
            <Facts
              rows={[
                [l('createdAt'), `Gear ${order.created}`],
                [l('earliest'), `Gear ${order.execute}`],
                [l('closedAt'), order.closed ? `Gear ${order.closed}` : '—'],
              ]}
            />
            {order.status === 1 && (
              <Actions
                view={view}
                fields={{ burn: id }}
                items={[
                  'confirmBurn',
                  ...(s.gear >= order.execute
                    ? ['executeBurn' as const]
                    : s.governance?.stage === 1
                      ? ['cancelBurn' as const]
                      : []),
                ]}
              />
            )}
          </>
        ) : id ? (
          message(query, l)
        ) : null}
      </article>
    </div>
  )
}
