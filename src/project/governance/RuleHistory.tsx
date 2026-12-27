import * as Dialog from '@radix-ui/react-dialog'
import { useState } from 'react'
import { History, X } from 'lucide-react'
import type { View } from '../session/view'
import { current, pending, useChange, problem, states, title, type Group } from './ruleChanges'
import { ChangeDetails, CompactChanges } from './RuleComparison'

type Props = { view: View; group: Group }
function Entry({ view, group, version }: Props & { version: number }) {
  const { l } = view
  const { change, retry } = useChange(view, group, version)
  if (!change) return null
  return (
    <section className="version-entry">
      <h3>
        v{version} · {change.state === 'loading' ? '…' : l(states[change.state])}
      </h3>
      {change.start != null && (
        <p>
          {l('activateAt')} · Gear {change.start}
          {change.count != null && ' · ' + change.count + ' ' + l('changedCount')}
        </p>
      )}
      {problem(change) && (
        <button className="secondary" onClick={retry}>
          {l('recheck')}
        </button>
      )}
      {version > 1 && change.after && !change.before && <p>{l('noPrevious')}</p>}
      <CompactChanges view={view} group={group} change={change} />
      {change.state !== 'loading' && <ChangeDetails view={view} change={change} group={group} />}
    </section>
  )
}

function Archive({ view, group }: Props) {
  // Keep one finalized block throughout pagination, including raw evidence.
  const [snapshot] = useState(view.s)
  const fixed = { ...view, s: snapshot, refresh: undefined }
  const { l } = view
  const latest = (current(fixed, group) ?? 1) + (pending(fixed, group) ? 1 : 0)
  const [top, setTop] = useState(latest)
  const last = Math.max(1, top - 2)
  return (
    <>
      <div className="sheet-head">
        <div>
          <Dialog.Title>{l('ruleHistory')}</Dialog.Title>
          <Dialog.Description>
            {l(title(group))} · Gear {snapshot.gear}
          </Dialog.Description>
        </div>
        <Dialog.Close aria-label={l('dismissPanel')}>
          <X size={20} />
        </Dialog.Close>
      </div>
      <div className="sheet-body">
        <form
          className="query-row"
          onSubmit={(e) => {
            e.preventDefault()
            setTop(Number(new FormData(e.currentTarget).get('version')))
          }}
        >
          <label>
            {l('ruleVersion')}
            <input
              name="version"
              key={top}
              type="number"
              required
              min={1}
              max={group === 'limits' ? latest : 4294967295}
              defaultValue={top}
            />
          </label>
          <button>{l('find')}</button>
        </form>
        {Array.from({ length: top - last + 1 }, (_, i) => (
          <Entry key={top - i} view={fixed} group={group} version={top - i} />
        ))}
        <div className="commands">
          <button disabled={top === latest} onClick={() => setTop(Math.min(latest, top + 3))}>
            {l('next')}
          </button>
          <button disabled={last === 1} onClick={() => setTop(last - 1)}>
            {l('previous')}
          </button>
        </div>
      </div>
    </>
  )
}

export function RuleHistory(props: Props) {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="secondary">
        <History size={16} />
        {props.view.l('ruleHistory')}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay" />
        <Dialog.Content className="dashboard rule-sheet history-sheet">
          <Archive {...props} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
