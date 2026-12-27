import { useQuery } from '@tanstack/react-query'
import type { View } from '@/project/session/view'
import { AccountId, Facts, message } from '@/project/ui/Facts'
export function Inclusion({ view: { params, s, l, client } }: { view: View }) {
  const tx = params.get('tx') ?? '',
    block = params.get('block') ?? ''
  const query = useQuery({
    queryKey: ['inclusion', s.hash, block, tx],
    enabled: !!tx && !!block,
    queryFn: () => client.inclusion(s.hash, block, tx),
  })
  const data = query.data
  if (!tx || !block) return null
  return (
    <article>
      <h2>{l('inclusion')}</h2>
      <p>{l('scope')}</p>
      <Facts
        rows={[
          [l('hash'), block],
          ['Tx', tx],
        ]}
      />
      {data ? (
        <Facts
          rows={[
            [l('native'), data.height + ' / ' + data.index],
            [l('address'), <AccountId key={data.signer} value={data.signer} l={l} />],
            ['Call', data.call],
            ['Events', data.events.join(', ')],
          ]}
        />
      ) : (
        message(query, l)
      )}
    </article>
  )
}
