import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { Copy } from '@/shared/i18n'
import type { Receipt } from '@myaiworld/vara/council'
import { X } from 'lucide-react'
import { WalletMenu } from '../ui/WalletMenu'
import { WalletAccount } from './WalletAccount'
import { position } from '../ui/navigation'
import type { View } from '@/project/session/view'
import { managed, managementCopy } from './managementCopy'

import { isRuleAction } from '../governance/ruleFields'
import { RulePanel } from './RulePanel'
import { Workbench } from './Workbench'
import type { WalletSession } from '../session/useWallet'
import { taskName, requirement } from './tasks'
type Props = {
  walletSlot?: HTMLElement | null
  wallet: WalletSession
  view: View
  t: Copy
  refresh: () => void
}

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

export function Duties({ walletSlot, wallet, view, t, refresh }: Props) {
  const { l, params } = view
  const { selection } = wallet
  const { key: locationKey } = useLocation()
  const [walletRoute, setWalletRoute] = useState<string>()
  const walletOpen = walletRoute === locationKey
  const setWalletOpen = (open: boolean) => setWalletRoute(open ? locationKey : undefined)
  useEffect(() => setWalletRoute(undefined), [locationKey])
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
  const rule = opened && isRuleAction(action)
  const account = (
    <WalletAccount
      view={view}
      wallet={wallet}
      references={references}
      close={() => setWalletOpen(false)}
    />
  )
  const access = (
    <div className="wallet-access">
      {condition && (
        <p>
          {m('requires')} {condition}
        </p>
      )}
      <button type="button" onClick={() => setWalletOpen(true)}>
        {l('openWallet')}
      </button>
    </div>
  )
  return (
    <>
      <WalletMenu
        slot={walletSlot}
        wallet={wallet}
        l={l}
        label={t.wallet}
        open={walletOpen && !rule}
        setOpen={setWalletOpen}
      >
        {account}
      </WalletMenu>
      {rule ? (
        <RulePanel
          key={action + ':' + selection?.revision}
          view={view}
          action={action}
          remember={remember}
        >
          {walletOpen ? account : access}
        </RulePanel>
      ) : (
        opened && (
          <article ref={panel} className="duties" tabIndex={-1}>
            <div className="duty-head">
              <h2>
                {l('my')}
                {action && ' · ' + (managed(action) ? m(action) : l(action))}
              </h2>
              <Link to={position(view, {})} aria-label={l('closeDuties')}>
                <X size={19} />
              </Link>
            </div>
            {selection && view.permissions ? (
              <Workbench
                m={m}
                remember={remember}
                key={selection.revision + ':' + params.toString()}
                view={view}
                roles={view.permissions}
                refresh={refresh}
              />
            ) : (
              access
            )}
          </article>
        )
      )}
    </>
  )
}
