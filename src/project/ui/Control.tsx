import { groupThreshold } from '@myaiworld/vara/council'
import type { View } from '@/project/session/view'
import { Facts, AccountId } from '@/project/ui/Facts'
export function Control({ view: { s, l } }: { view: View }) {
  return (
    <>
      {!s.finance ? (
        l('error')
      ) : (
        <>
          {s.capabilities?.management && !s.finance.policy && <p role="alert">{l('error')}</p>}
          {s.finance.groups.map((group) => (
            <div key={group.delegate}>
              <h3>
                {group.proxy === 'Any'
                  ? l('control')
                  : group.proxy === 'CancelProxy'
                    ? l('veto')
                    : group.proxy}
              </h3>
              <Facts
                rows={[
                  [l('address'), <AccountId key={group.delegate} value={group.delegate} l={l} />],
                  ['Proxy', group.proxy + ' / ' + l('native') + ' ' + group.delay],
                  [
                    groupThreshold(group) ?? '?',
                    group.members.length
                      ? group.members.map((a) => <AccountId value={a} l={l} key={a} />)
                      : l('unquoted'),
                  ],
                ]}
              />
            </div>
          ))}
          {!s.finance.groups.some((row) => row.proxy === 'CancelProxy') && (
            <p>
              {l('veto')} / {l('vacant')}
            </p>
          )}
        </>
      )}
    </>
  )
}
