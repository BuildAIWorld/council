import { groupFor, groupNames, groups as tasks, initialRecord } from './tasks'
import { Review } from './Review'
import { useState } from 'react'
import { permissions, officeName } from '@myaiworld/vara/council'
import { Link } from 'react-router-dom'
import type { Action, Login, Receipt } from '@myaiworld/vara/council'
import { Facts } from '@/project/ui/Facts'
import type { View } from '@/project/session/view'
import { useSubmission } from './useSubmission'
import { ManagementFields } from './ManagementFields'
import { managed, type ManagementCopy } from './managementCopy'

export function Workbench({
  view,
  login,
  refresh,
  remember,
  m,
}: {
  m: ManagementCopy
  view: View
  login: Login
  refresh: () => void
  remember: (r: Receipt) => void
}) {
  const { s, l, pin, params, link } = view
  const label = (name: Action) => (managed(name) ? m(name) : l(name))
  const roles = view.permissions ?? permissions(view, login.address)
  const { tech, lead, finance, veto, actions } = roles
  const [selected, setSelected] = useState<Action | undefined>(() =>
    actions.find((name) => name === params.get('action')),
  )
  const requested = params.get('action')
  const [category, setCategory] = useState(selected && groupFor(selected))
  const office = params.get('role')
  const availableOffices = roles.offices.filter((o) => !o.pending)
  const wrongOffice =
    (selected === 'appoint' || selected === 'resign') &&
    office !== null &&
    !availableOffices.some((o) => String(o.role) === office)
  const blocked = selected
    ? wrongOffice || !actions.includes(selected) || !groupFor(selected)
    : !!requested && !category
  const action = blocked ? undefined : selected
  const { active, busy, error, preview, receipt, queued, reset, prepare, sign } = useSubmission({
    view,
    login,
    action,
    refresh,
    remember,
  })
  function choose(value?: Action) {
    reset()
    setSelected(value)
  }
  const g = s.governance
  const handover = action === 'appoint' || action === 'resign'
  const change = action === 'finish' || action === 'cancel'
  const proposal = action && ['technical', 'approve', 'joint', 'execute'].includes(action)
  const payment = action === 'pay'
  const group = action === 'rotate' || action === 'vetoGroup'
  const native = payment || group || action === 'removeVeto'
  const announcement = action === 'withdraw' || action === 'reject'
  const groups = 'groups' in pin ? pin.groups : undefined
  const duties = [
    tech && l('technical'),
    lead && 'G1',
    finance && l('control'),
    veto && l('veto'),
    roles.elected && 'G2',
    roles.vault && m('vault'),
  ].filter((value): value is string => typeof value === 'string')
  const { review, changes, financialPending } = roles
  const pending = review.length + changes.length + financialPending
  return (
    <>
      <h3>{duties.join(' / ') || l('guest')}</h3>
      <p>
        {l('pending')} {pending}
      </p>
      {financialPending > 0 && (
        <Link className="record" to={link(3, { tab: 'proxy' })}>
          {l('control')} · {financialPending}
        </Link>
      )}
      {review.map((m) => (
        <Link className="record" key={m.id} to={link(2, { id: m.id })}>
          {l('motions')} #{m.id}
        </Link>
      ))}
      {changes.map((c) => (
        <Link className="record" key={c.id} to={link(1, { id: c.id })}>
          {l('history')} #{c.id}
        </Link>
      ))}
      {g && s.capabilities?.management && (
        <p className="management-note">
          {roles.showSolo && m('solo')}{' '}
          {!roles.vault && s.vault && `${m('spend')} · ${m('requires')} ${m('vault')}. `}
          {!lead && `${m('scheduleRules')} · ${m('requires')} G1. `}
          {!tech && `${m('transferReview')} · ${m('requires')} ${l('technical')}.`}
        </p>
      )}
      {blocked && <p role="alert">{l('unavailableAction')}</p>}
      <h3>{l('selection')}</h3>
      <div className="task-groups">
        {groupNames.map((key) => {
          const items = tasks[key].filter((task) => actions.includes(task))
          if (!items.length) return null
          return (
            <button
              type="button"
              aria-pressed={category === key}
              disabled={busy}
              key={key}
              onClick={() => {
                setCategory(key)
                choose()
              }}
            >
              {l(key)} <small>{items.length}</small>
            </button>
          )
        })}
      </div>
      {category && (
        <div className="task-choices">
          {tasks[category]
            .filter((name) => actions.includes(name))
            .map((name) => (
              <button
                type="button"
                key={name}
                aria-pressed={name === action}
                disabled={busy}
                onClick={() => choose(name)}
              >
                {label(name)}
              </button>
            ))}
        </div>
      )}
      {(action || receipt) && (
        <ol className="steps">
          {(['edit', 'review', 'receipt'] as const).map((step, i) => (
            <li
              key={step}
              aria-current={(receipt ? 2 : preview ? 1 : 0) === i ? 'step' : undefined}
            >
              {i + 1} · {l(step)}
            </li>
          ))}
        </ol>
      )}
      {action && (
        <form
          key={action}
          onChange={reset}
          onSubmit={(e) => {
            e.preventDefault()
            void prepare(new FormData(e.currentTarget))
          }}
        >
          <h3 className="form-title">{label(action)}</h3>
          <ManagementFields
            key={
              action +
              ':' +
              (action === 'scheduleRules'
                ? s.rules.version
                : action === 'scheduleLimits' || action === 'proposeLimits'
                  ? s.limits?.current.version
                  : '')
            }
            view={view}
            action={action}
            busy={busy}
            m={m}
            residentProposal={
              roles.voterSubmission &&
              ['grant', 'revoke', 'replaceWorkshop', 'proposeLimits'].includes(action)
            }
          />
          {handover && (
            <label>
              {l('my')}
              <select disabled={busy} required name="role" defaultValue={office ?? undefined}>
                {availableOffices.map((o) => (
                  <option key={o.role} value={o.role}>
                    {officeName(o.role) === 'technical' ? l('technical') : 'G1'}
                  </option>
                ))}
              </select>
            </label>
          )}
          {(payment || handover) && (
            <label className="wide">
              {l('target')}
              <input disabled={busy} key={action} name="target" required autoComplete="off" />
            </label>
          )}
          {payment && (
            <label>
              TVARA
              <input name="value" disabled={busy} required inputMode="decimal" />
            </label>
          )}
          {(proposal || change) && (
            <label>
              {l('id')}
              <input
                key={action}
                type="number"
                name="id"
                min={1}
                required
                disabled={busy}
                defaultValue={initialRecord(params, change, change ? g?.latestChange : g?.latest)}
              />
            </label>
          )}
          {group && (
            <label className="wide">
              2/3
              <select disabled={busy} name="members" required>
                {groups?.map((list, i) => (
                  <option key={i} value={i}>
                    {list.map((x) => x.slice(0, 10)).join(' / ')}
                  </option>
                ))}
              </select>
            </label>
          )}
          {native && (
            <label>
              {l('noticeList')}
              <select name="phase" disabled={busy}>
                {finance && <option value="announce">{l('announce')}</option>}
                <option value="execute">{l('release')}</option>
              </select>
            </label>
          )}
          {announcement && (
            <label className="wide">
              Hash
              <select disabled={busy} name="hash" required>
                {s.finance?.announcements.map((row) => (
                  <option key={row.hash}>{row.hash}</option>
                ))}
              </select>
            </label>
          )}
          <button type="submit" disabled={busy || !view.writable}>
            {l('preview')}
          </button>
        </form>
      )}
      {preview && (
        <div className="review-panel">
          {!active && <p role="alert">{l('draftInvalid')}</p>}
          <Review
            view={view}
            m={m}
            duties={duties}
            preview={preview}
            active={!!active}
            busy={busy}
            sign={sign}
          />
        </div>
      )}
      {queued && !receipt && !error && (
        <p role="status">
          {l('queued')} {queued}
        </p>
      )}
      {busy && !queued && <p role="status">…</p>}
      {error && (
        <p role="alert">
          {error} {queued}
        </p>
      )}
      {receipt && (
        <div role="status">
          <h3>{receipt.state === 'pending' ? l('unsure') : l(receipt.state)}</h3>
          <Facts
            rows={[
              [l('hash'), receipt.block],
              ['Tx', receipt.tx],
              ['Message ID', receipt.message ?? '—'],
            ]}
          />
          <Link to={link(0, { block: receipt.block, tx: receipt.tx })}>{l('inclusion')} →</Link>
          {receipt.program && <p>{m(receipt.program)}</p>}
          {(receipt.action === 'scheduleLimits' || receipt.action === 'scheduleRules') && (
            <Link className="record" to={link(2, { tab: 'rules' })}>
              {l('rulesTab')} →
            </Link>
          )}
          {receipt.burn && (
            <Link className="record" to={link(3, { burn: receipt.burn })}>
              {l('burnLookup')} →
            </Link>
          )}
          {receipt.id && (
            <Link
              to={link(
                ['appoint', 'resign', 'finish', 'cancel', 'transferReview'].includes(receipt.action)
                  ? 1
                  : 2,
                {
                  id: receipt.id,
                },
              )}
            >
              {l('id')} #{receipt.id}
            </Link>
          )}
        </div>
      )}
    </>
  )
}
