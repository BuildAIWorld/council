import * as Dialog from '@radix-ui/react-dialog'
import { RefreshCw, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { View } from '../session/view'
import type { target as configured } from '../session/liveProject'
import type { useSnapshot } from '../session/useSnapshot'
import { Facts, PublicId } from './Facts'

type Props = Pick<View, 'locale' | 'l'> & {
  target: NonNullable<typeof configured>
  session: ReturnType<typeof useSnapshot>
  at: string | null
  snapshotLink: (hash?: string) => string
  refresh: () => void
  loading: string
}

export function ChainMenu({
  target,
  session,
  at,
  snapshotLink,
  refresh,
  l,
  locale,
  loading,
}: Props) {
  const { query, client, auto, setAuto } = session
  const s = query.data
  const pin = client?.deployment
  const offline = query.isError || query.failureCount > 0
  const state = offline
    ? l('lost')
    : !s
      ? loading
      : at !== null
        ? l('pinned')
        : !auto
          ? l('paused')
          : l('connected')
  const network = 'Vara ' + target.environment.toUpperCase()
  const height = s ? '#' + s.native.toLocaleString(locale) : '—'
  const id = (value: string) => <PublicId value={value} l={l} />
  return (
    <Dialog.Root>
      <Dialog.Trigger
        className="chain-trigger"
        data-world={target.world}
        data-state-kind={offline ? 'offline' : !s || !auto || at !== null ? 'idle' : 'live'}
        aria-label={[l('chainTitle'), network, state, height].join(' · ')}
      >
        <b>{network}</b>
        <span>
          {offline ? l('lost') : !s ? '…' : auto && at === null ? height : state + ' ' + height}
        </span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="chain-overlay" />
        <Dialog.Content className="dashboard chain-menu">
          <div className="chain-head">
            <div>
              <Dialog.Title>{l('chainTitle')}</Dialog.Title>
              <Dialog.Description>
                {network} · {state}
              </Dialog.Description>
            </div>
            <Dialog.Close aria-label={l('dismissPanel')}>
              <X size={18} />
            </Dialog.Close>
          </div>
          {offline && <p role="alert">{at === null && auto ? l('offline') : l('old')}</p>}
          {s && (
            <>
              <div className="block-pair">
                <small>{l('final')}</small>
                <span>
                  {l('native')}
                  <strong>{height}</strong>
                </span>
                <span>
                  Gear<strong>{s.gear.toLocaleString(locale)}</strong>
                </span>
              </div>
              <Facts
                rows={[
                  [l('checkedAt'), new Date(query.dataUpdatedAt).toLocaleTimeString(locale)],
                  [l('hash'), id(s.hash)],
                  [l('genesisHash'), id(target.genesis)],
                ]}
              />
            </>
          )}
          <div className="chain-actions">
            {at === null ? (
              <label>
                <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
                {l('live')}
              </label>
            ) : (
              <span>{l('archived')}</span>
            )}
            <button type="button" onClick={refresh} disabled={query.isFetching}>
              <RefreshCw size={16} />
              {l('refresh')}
            </button>
          </div>
          {at !== null ? (
            <Link to={snapshotLink()}>{l('latest')}</Link>
          ) : (
            s && <Link to={snapshotLink(s.hash)}>{l('pin')}</Link>
          )}
          {pin && (
            <details>
              <summary>{l('source')}</summary>
              <Facts
                rows={[
                  [l('world'), id(pin.root.origin)],
                  [l('registry'), id(pin.root.address)],
                  [l('residentProgram'), id(pin.birth)],
                  ['Vara', id(pin.network)],
                  ['ABI / Deployment', pin.abi + ' / ' + pin.deployment],
                  ['RPC', target.rpc],
                ]}
              />
            </details>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
