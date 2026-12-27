import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Copy } from '@/shared/i18n'
import type { Receipt } from '@myaiworld/vara/council'
import { Facts } from '@/project/ui/Facts'
import type { View } from '@/project/session/view'
import { managed, managementCopy } from './managementCopy'

import { isRuleAction } from '../governance/ruleFields'
import { RulePanel } from './RulePanel'
import { Workbench } from './Workbench'
import type { WalletSession } from '../session/useWallet'
import { taskName, requirement } from './tasks'
type Props = { wallet: WalletSession; view: View; t: Copy; refresh: () => void }

type Reference = Pick<Receipt, 'block' | 'tx'>
function recent(key: string): Reference[] {
  try {
    const rows: Reference[] = JSON.parse(sessionStorage.getItem(key) ?? '[]')
    return rows
      .slice(0, 10)
      .filter((r) =>
        [r.block, r.tx].every((v) => typeof v === 'string' && /^0x[a-f0-9]{64}$/.test(v)),
      )
      .map(({ block, tx }) => ({ block, tx }))
  } catch {
    return []
  }
}

export function Duties({ wallet, view, t, refresh }: Props) {
  const { client, l, params } = view
  const { accounts, address, login, busy, error, setAddress, disconnect } = wallet
  const panel = useRef<HTMLElement>(null)
  const opened = params.has('duties')
  const action = taskName(params.get('action'))
  const m = managementCopy(t)
  const condition = action && requirement(action, l, m)
  useEffect(() => {
    if (opened) {
      panel.current?.focus({ preventScroll: true })
      panel.current?.scrollIntoView({ block: 'start' })
    }
  }, [opened, action])
  const key = 'council:receipts:' + view.pin.block + ':' + view.pin.root.origin
  const [references, setReferences] = useState(() => recent(key))
  function remember({ block, tx }: Receipt) {
    const next = [{ block, tx }, ...recent(key).filter((row) => row.tx !== tx)].slice(0, 10)
    setReferences(next)
    try {
      sessionStorage.setItem(key, JSON.stringify(next))
    } catch {
      /* in-memory only */
    }
  }
  const providers = opened ? client.extensions() : []
  const access = (
    <>
      {!isRuleAction(action) && <p>{l('onlyDev')}</p>}
      {!login && (
        <p>
          {action && !isRuleAction(action) && (
            <strong>{managed(action) ? m(action) : l(action)} · </strong>
          )}
          {condition && (
            <>
              {isRuleAction(action) && m('requires') + ' '}
              {condition}
              <br />
            </>
          )}
          {l('access')}
        </p>
      )}
      <div className="commands">
        {!accounts.length &&
          (providers.length ? (
            providers.map((name) => (
              <button key={name} disabled={busy} onClick={() => void wallet.connect(name)}>
                {l('connect')} / {name}
              </button>
            ))
          ) : (
            <p>{l('install')}</p>
          ))}
        {!!accounts.length && (
          <>
            {!login && (
              <>
                <select
                  className="wide"
                  aria-label={t.wallet}
                  value={address}
                  disabled={busy}
                  onChange={(e) => setAddress(e.target.value)}
                >
                  {accounts.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
                <button disabled={busy} onClick={() => void wallet.authenticate()}>
                  {l('login')}
                </button>
              </>
            )}
            <button onClick={disconnect}>{l('logout')}</button>
          </>
        )}
      </div>
      {error && <p role="alert">{l('denied')}</p>}
    </>
  )
  if (opened && isRuleAction(action))
    return (
      <RulePanel key={action} view={view} action={action} login={login} remember={remember}>
        {access}
      </RulePanel>
    )
  return (
    <article ref={panel} className="duties" tabIndex={-1} hidden={!opened}>
      <h2>{l('my')}</h2>
      {access}
      {login && (
        <>
          <Facts
            rows={[
              [l('address'), login.address],
              [l('session'), new Date(login.expires).toLocaleTimeString()],
            ]}
          />
          <Workbench
            m={m}
            remember={remember}
            key={login.address + ':' + params.toString()}
            view={view}
            login={login}
            refresh={refresh}
          />
        </>
      )}
      {references.length > 0 && (
        <details>
          <summary>{l('recent')}</summary>
          {references.map(({ block, tx }) => (
            <Link className="record" key={tx} to={view.link(0, { block, tx })}>
              {tx}
            </Link>
          ))}
        </details>
      )}
    </article>
  )
}
