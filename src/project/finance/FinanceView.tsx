import { Banknote, Landmark, Wallet } from 'lucide-react'
import { Sections } from '../ui/Sections'
import { Actions } from '../duties/Actions'

import { Control } from '../ui/Control'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import type { View } from '@/project/session/view'
import { AccountId, Facts, message } from '@/project/ui/Facts'
import { Treasury } from './Treasury'
import { OrderView } from './OrderView'
const tabs = [
  ['vault', 'vaultTitle', Landmark],
  ['settlement', 'settlement', Banknote],
  ['proxy', 'proxy', Wallet],
] as const
export function FinanceView({ view }: { view: View }) {
  const { s, l, params } = view
  const current =
    params.has('payer') || params.has('nonce')
      ? 'settlement'
      : params.has('end') || params.has('flow')
        ? 'proxy'
        : params.has('burn')
          ? 'vault'
          : (tabs.find(([key]) => key === params.get('tab'))?.[0] ??
            (s.vault ? 'vault' : 'settlement'))
  return (
    <>
      <Sections view={view} section={3} items={tabs} current={current} />
      {current === 'vault' && <Treasury view={view} />}
      {current === 'proxy' && <NativeAccounts view={view} />}
      {current === 'settlement' && (
        <div className="columns">
          <OrderView view={view} />
          <article>
            <h2>{l('received')} / TVARA</h2>
            <Facts
              rows={(
                [
                  'received',
                  'projectSent',
                  'pending',
                  'due',
                  'refundSent',
                  'locked',
                  'verifiedBurn',
                ] as const
              ).map((key) => [l(key), s.funds?.[key] ?? l('error')])}
            />
          </article>
        </div>
      )}
    </>
  )
}
function NativeAccounts({ view }: { view: View }) {
  const { s, l, pin, params, client, link } = view
  const account = (value: string) => <AccountId key={value} value={value} l={l} />
  const f = s.finance
  const end = Number(params.get('end') ?? s.native)
  const query = useQuery({
    queryKey: ['transfers', s.hash, end],
    queryFn: () => client.transfers(s.hash, end),
  })
  const page = query.data
  const filter = params.get('flow')
  const selected = filter === 'in' || filter === 'out' ? filter : 'all'
  const navigate = useNavigate()
  const rows = page?.rows.filter(
    (row) => selected === 'all' || (selected === 'in') === (row.to === pin.root.project),
  )
  return (
    <>
      <div className="columns">
        <article>
          <h2>{l('free')} / TVARA</h2>
          <Facts
            rows={[
              ['P', account(pin.root.project)],
              ...(['free', 'reserved', 'frozen', 'spendable'] as const).map(
                (key): [string, string] => [l(key), f?.[key] ?? l('error')],
              ),
            ]}
          />
        </article>
        <article>
          <h2>{l('noticeList')}</h2>
          {!f
            ? l('error')
            : !f.announcements.length && !f.approvals.length
              ? l('empty')
              : f.announcements.map((a) => (
                  <Facts
                    key={a.hash}
                    rows={[
                      ['Hash', a.hash],
                      [l('address'), account(a.delegate)],
                      [l('earliest'), a.ready ?? '—'],
                      [
                        l('remaining'),
                        a.ready === undefined ? '—' : Math.max(0, a.ready - s.native),
                      ],
                    ]}
                  />
                ))}
          {f?.approvals.map((a) => (
            <Facts
              key={a.hash}
              rows={[
                [l('partial'), a.hash],
                [l('address'), a.signers.map(account)],
              ]}
            />
          ))}
          <Control view={view} />
          <Actions
            view={view}
            items={[
              'pay',
              ...(f?.announcements.length ? ['withdraw' as const, 'reject' as const] : []),
            ]}
          />
        </article>
      </div>
      <article>
        <h2>{l('flow')}</h2>
        <p>{l('unknown')}</p>
        <div className="commands">
          <select
            aria-label={l('flow')}
            value={selected}
            onChange={(e) => navigate(link(3, { end, flow: e.target.value }))}
          >
            <option value="all">{l('flowAll')}</option>
            <option value="in">{l('inflow')}</option>
            <option value="out">{l('outflow')}</option>
          </select>
          {page && (
            <span>
              #{page.from} … #{page.end}
            </span>
          )}
          {page && page.from > 1 && (
            <Link to={link(3, { end: page.from - 1, flow: selected })}>{l('previous')}</Link>
          )}
          {page && page.end < s.native && (
            <Link to={link(3, { end: Math.min(s.native, page.end + 12), flow: selected })}>
              {l('next')}
            </Link>
          )}
        </div>
        <form className="query-row"
          key={params.get('end')}
          onSubmit={(e) => {
            e.preventDefault()
            navigate(
              link(3, { end: Number(new FormData(e.currentTarget).get('end')), flow: selected }),
            )
          }}
        >
          <label>
            {l('native')}
            <input type="number" name="end" min={1} max={s.native} required defaultValue={end} />
          </label>
          <button>{l('find')}</button>
        </form>
        {page && page.gaps.length > 0 && (
          <p role="alert">
            {l('gap')} {page.gaps.join(', ')}
          </p>
        )}
        {rows?.length
          ? rows.map((row) => (
              <div key={row.block + '-' + row.index} className="record">
                #{row.block}/{row.index}{' '}
                {row.to === pin.root.project ? (
                  <span>{account(row.from)} → P</span>
                ) : (
                  <span>P → {account(row.to)}</span>
                )}
                <strong>{row.value} TVARA</strong>
              </div>
            ))
          : page?.gaps.length
            ? null
            : message(query, l)}
      </article>
    </>
  )
}
