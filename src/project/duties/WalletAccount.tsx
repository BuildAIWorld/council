import { LogOut, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { address as vara, type Receipt } from '@myaiworld/vara/council'
import type { WalletSession } from '../session/useWallet'
import type { View } from '../session/view'
import { AccountId } from '../ui/Facts'
import { position } from '../ui/navigation'
import { DutySummary } from './DutySummary'
import { groups, groupNames } from './tasks'
import { managed } from './managementCopy'

type AccountProps = {
  wallet: WalletSession
  view: View
  close: () => void
  references: Pick<Receipt, 'block' | 'tx'>[]
}

export function WalletAccount({ wallet, view, close, references }: AccountProps) {
  const { l, client, m, params } = view
  const { address, accounts, busy, error } = wallet
  const providers = address ? [] : client.extensions()
  const roles = view.permissions
  return (
    <div className="wallet-account" aria-busy={busy}>
      {!address ? (
        <>
          <p>{l('walletHint')}</p>
          {providers.length ? (
            providers.map((name) => (
              <button
                type="button"
                key={name}
                disabled={busy}
                onClick={() => void wallet.connect(name)}
              >
                {l('connect')} · {name}
              </button>
            ))
          ) : (
            <p>{l('install')}</p>
          )}
        </>
      ) : (
        <>
          <div className="wallet-identity">
            {accounts.length > 1 ? (
              <label>
                {wallet.provider} · {l('address')}
                <select
                  disabled={busy}
                  value={address}
                  onChange={(e) => wallet.choose(e.target.value)}
                >
                  {accounts.map((a) => (
                    <option key={a} value={a}>
                      {vara.isValid(a) ? vara.shorten(a) : a}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <b>{wallet.provider} · {l('address')}</b>
            )}
            <AccountId value={address} l={l} full />
          </div>
          {roles ? (
            <>
              <div className="wallet-roles">
                <DutySummary view={view} roles={roles} onFollow={close} />
              </div>
              {roles.actions.length > 0 && (
                <details>
                  <summary>
                    {l('candidates')} · {roles.actions.length}
                  </summary>
                  {groupNames.map((group) => {
                    const available = groups[group].filter((a) => roles.actions.includes(a))
                    if (!available.length) return null
                    return (
                      <div className="wallet-group" key={group}>
                        <b>{l(group)}</b>
                        {available.map((a) => (
                          <Link
                            key={a}
                            to={position(view, { duties: 1, action: a })}
                            onClick={close}
                          >
                            {managed(a) ? m(a) : l(a)}
                            <ArrowUpRight size={15} />
                          </Link>
                        ))}
                      </div>
                    )
                  })}
                </details>
              )}
            </>
          ) : (
            <Link to={view.link(1)} onClick={close}>
              {l('offices')} →
            </Link>
          )}
          {roles && !params.has('duties') && (
            <Link className="record" onClick={close} to={position(view, { duties: 1 })}>
              {l('my')} <ArrowUpRight size={16} />
            </Link>
          )}
        </>
      )}
      {busy && <p role="status">{l('walletPending')}</p>}
      {error && <p role="alert">{l(address ? 'addressPending' : 'walletError')}</p>}
      {!!references.length && (
        <details>
          <summary>{l('recent')}</summary>
          {references.map(({ block, tx }) => (
            <Link className="record" key={tx} to={view.link(0, { block, tx })} onClick={close}>
              {tx}
            </Link>
          ))}
        </details>
      )}
      {(address || busy || wallet.provider) && (
        <button type="button" className="wallet-disconnect" onClick={wallet.disconnect}>
          <LogOut size={16} />
          {l('logout')}
        </button>
      )}
    </div>
  )
}
