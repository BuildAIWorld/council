import { useQuery } from '@tanstack/react-query'
import type { ExplorerValue } from '@myaiworld/vara/council'
import type { View } from '../session/view'
import { ExplorerResult } from './ExplorerResult'
import { message } from './Facts'

export type Check = { id: string; values?: Record<string, string>; title?: string }

export async function inspect({ s, client }: View, { id, values = {} }: Check) {
  const method = client.catalog?.find((row) => row.id === id)
  if (!method?.address || method.kind !== 'read' || !client.inspect) throw Error('UNAVAILABLE')
  const result = await client.inspect(s.hash, method.id, values)
  return { method, result }
}
export function matchLedgers(values: ExplorerValue[]) {
  return (
    values.length === 3 &&
    values.every(
      (v) => Array.isArray(v) && v.length > 0 && JSON.stringify(v) === JSON.stringify(values[0]),
    )
  )
}
export function Evidence({
  view,
  checks,
  compare = false,
}: {
  view: View
  checks: Check[]
  compare?: boolean
}) {
  const { l, s, locale } = view
  const query = useQuery({
    queryKey: ['evidence', s.hash, checks.map(({ id, values }) => [id, values])],
    queryFn: () => Promise.allSettled(checks.map((check) => inspect(view, check))),
  })
  const data = query.data
  if (!data) return message(query, l)
  const equal =
    compare &&
    matchLedgers(data.map((row) => (row.status === 'fulfilled' ? row.value.result : null)))
  return (
    <div className="evidence">
      <small title={s.hash}>
        {l('final')} · {s.native}
      </small>
      {compare && (
        <p role="status" className={equal ? 'matched' : ''}>
          {l(equal ? 'matching' : 'unverified')}
        </p>
      )}
      {data.map((row, index) => {
        const check = checks[index]!
        if (row.status === 'rejected')
          return (
            <p key={check.id} role="alert">
              {check.title ?? check.id} · {l('unverified')}
            </p>
          )
        const { result, method } = row.value
        return (
          <details key={check.id}>
            <summary>
              {check.title ?? method.method}{' '}
              <small>
                {result === null || (Array.isArray(result) && !result.length)
                  ? l('empty')
                  : l('details')}
              </small>
            </summary>
            <code>{method.id}</code>
            {method.wideAmounts && <small> · {l('original')} (10⁻¹² TVARA)</small>}
            <ExplorerResult
              value={result}
              names={method.columns}
              rows={method.list}
              locale={locale}
              empty={l('empty')}
            />
          </details>
        )
      })}
    </div>
  )
}
