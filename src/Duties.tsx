import { permissions, groupThreshold, motionKind, officeName } from '@myaiworld/vara/council'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Copy } from './i18n'
import type { Action, Login, Preview, Receipt } from '@myaiworld/vara/council'
import { Facts, type View } from './WorldViews'
import { previewLimits } from './Limits'
import { formIntent, ManagementFields, ManagementDiff } from './ManagementFields'
import { managed, managementCopy, type ManagementCopy } from './managementCopy'

type Props = { view: View; t: Copy; refresh: () => void }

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

function Workbench({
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
  const { s, l, pin, client, params, link } = view
  const label = (name: Action) => (managed(name) ? m(name) : l(name))
  const roles = permissions(view, login.address)
  const { tech, lead, finance, veto, actions } = roles
  const [selected, setSelected] = useState<Action | undefined>(() =>
    actions.find((name) => name === params.get('action')),
  )
  const requested = params.get('action')
  const blocked = selected ? !actions.includes(selected) : !!requested
  const action = blocked ? undefined : (selected ?? actions[0])
  const [preview, setPreview] = useState<Preview>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState<Receipt & { action: Action }>()
  const [queued, setQueued] = useState('')
  const g = s.governance
  const handover = action === 'appoint' || action === 'resign'
  const change = action === 'finish' || action === 'cancel'
  const proposal = action && ['technical', 'approve', 'joint', 'execute'].includes(action)
  const payment = action === 'pay'
  const group = action === 'rotate' || action === 'vetoGroup'
  const native = payment || group || action === 'removeVeto'
  const announcement = action === 'withdraw' || action === 'reject'
  const schedule = previewLimits(preview)
  const active =
    preview &&
    preview.action === action &&
    s.native < preview.validBefore &&
    (!schedule ||
      (schedule.parent === s.limits?.current.version &&
        !s.limits.next &&
        schedule.start > s.gear + (s.limitNotice ?? 0)))
  const terms = preview?.intent
  const authority = preview?.details ?? {}
  const groups = 'groups' in pin ? pin.groups : undefined
  const duties = [
    tech && l('technical'),
    lead && 'G1',
    finance && l('control'),
    veto && l('veto'),
    roles.elected && 'G2',
    roles.vault && m('vault'),
  ].filter(Boolean)
  const { review, changes, financialPending } = roles
  async function prepare(form: FormData) {
    if (!action) return
    setBusy(true)
    setError('')
    setQueued('')
    setReceipt(undefined)
    setPreview(undefined)
    try {
      const intent = formIntent(action, form)
      if (handover) intent.role = Number(form.get('role'))
      if (group) intent.members = groups?.[Number(form.get('members'))]
      if (native) intent.execute = form.get('phase') === 'execute'
      if (announcement) intent.hash = String(form.get('hash'))
      setPreview(await client.preview(intent))
    } catch (e) {
      setError(l('denied') + ' ' + (e instanceof Error ? e.message : ''))
    } finally {
      setBusy(false)
    }
  }
  async function sign() {
    if (!preview || !active) return
    setBusy(true)
    setError('')
    setQueued('')
    setReceipt(undefined)
    let sent = false
    try {
      const result = await client.submit(preview, (hash) => {
        sent = true
        setQueued(hash)
      })
      remember(result)
      setReceipt({ ...result, action: preview.action })
      refresh()
    } catch (e) {
      const code = e instanceof Error ? e.message : ''
      setError((sent || code === 'UNKNOWN_RESULT' ? l('unsure') : l('denied')) + ' ' + code)
    } finally {
      setBusy(false)
      setPreview(undefined)
    }
  }
  const pending = review.length + changes.length + financialPending
  return (
    <>
      <h3>{duties.join(' / ') || l('guest')}</h3>
      <p>
        {l('pending')} {pending}
      </p>
      {financialPending > 0 && (
        <Link className="record" to={link(3)}>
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
      {blocked && actions.length > 0 && (
        <div className="commands">
          {actions.map((name) => (
            <button type="button" key={name} onClick={() => setSelected(name)}>
              {label(name)}
            </button>
          ))}
        </div>
      )}
      {action && (
        <form
          onChange={() => {
            setPreview(undefined)
            setError('')
          }}
          onSubmit={(e) => {
            e.preventDefault()
            void prepare(new FormData(e.currentTarget))
          }}
        >
          <label>
            {l('action')}
            <select
              value={action}
              disabled={busy}
              onChange={(e) => setSelected(e.target.value as Action)}
            >
              {actions.map((value) => (
                <option key={value} value={value}>
                  {label(value)}
                </option>
              ))}
            </select>
          </label>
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
              <select disabled={busy} name="role">
                {roles.offices
                  .filter((o) => !o.pending)
                  .map((o) => (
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
                defaultValue={Number(params.get('id') ?? (change ? g?.latestChange : g?.latest))}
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
          <button type="submit" disabled={busy}>
            {l('preview')}
          </button>
        </form>
      )}
      {preview && terms && (
        <>
          <h3>
            {label(preview.action)}{' '}
            {terms.execute !== undefined && ' · ' + l(terms.execute ? 'release' : 'announce')}
          </h3>
          <Facts
            rows={[
              [l('world'), pin.root.origin],
              [l('address'), preview.signer],
              [l('my'), duties.join(' / ') || l('guest')],
              [
                l('target'),
                terms.target ??
                  authority.evidence?.to ??
                  (!schedule &&
                  (proposal || action === 'grant' || action === 'revoke' || action === 'relay')
                    ? authority.workshop
                    : preview.target),
              ],
              [
                l('changes'),
                terms.value
                  ? terms.value + ' TVARA'
                  : (terms.members?.join(', ') ??
                    terms.hash ??
                    (terms.role
                      ? officeName(terms.role) === 'technical'
                        ? l('technical')
                        : 'G1'
                      : terms.id
                        ? '#' + terms.id
                        : label(terms.action))),
              ],
              ['Hash', preview.digest],
              [l('fee'), preview.fee + ' TVARA'],
              ['Gas', preview.gas],
              [
                l('earliest'),
                preview.effectiveAfter
                  ? (terms.execute ? l('native') : 'Gear') + ' ' + preview.effectiveAfter
                  : terms.execute === false
                    ? '30 ' + l('native')
                    : '—',
              ],
              [l('until'), l('native') + ' ' + preview.validBefore],
            ]}
          />
          <ManagementDiff terms={terms} preview={preview} view={view} m={m} />
          {authority.group && (
            <Facts
              rows={[
                [l('threshold'), groupThreshold(authority.group) ?? '—'],
                [l(action === 'reject' ? 'veto' : 'control'), authority.group.delegate],
                [l('spendable'), authority.spendable + ' TVARA'],
              ]}
            />
          )}
          {motionKind(authority.evidence?.action ?? 0) === 'succession' && (
            <p>{m('replaceWorkshop')}</p>
          )}
          {schedule && <p>{l('limitNote')}</p>}
          {!schedule &&
            motionKind(authority.evidence?.action ?? 0) !== 'succession' &&
            (proposal || action === 'grant' || action === 'revoke') && (
              <p>
                {l(
                  motionKind(authority.evidence?.action ?? 0) === 'revoke' || action === 'revoke'
                    ? 'stopFuture'
                    : 'grantTerms',
                )}
              </p>
            )}
          <details>
            <summary>{l('original')}</summary>
            <Facts
              rows={[
                ['Call', preview.call],
                [l('hash'), preview.at],
                ['Program / P', preview.target],
              ]}
            />
            <code>{preview.params}</code>
            <br />
            <code>{preview.authorization}</code>
          </details>
          <button
            type="button"
            className="sign"
            disabled={busy || !active}
            onClick={() => void sign()}
          >
            {active ? l('sign') : l('expired')}
          </button>
        </>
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
          {receipt.program && <p>{m(receipt.program)}</p>}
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

export function Duties({ view, t, refresh }: Props) {
  const { client, l, params } = view
  const [accounts, setAccounts] = useState<string[]>([])
  const [address, setAddress] = useState('')
  const [login, setLogin] = useState<Login>()
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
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
  const attempt = useRef(0)
  function disconnect() {
    attempt.current++
    client.logout()
    setAccounts([])
    setAddress('')
    setLogin(undefined)
    setBusy(false)
  }
  useEffect(() => {
    if (!login) return
    const timer = setTimeout(disconnect, Math.max(0, login.expires - Date.now()))
    return () => clearTimeout(timer)
  }, [login, client])
  async function run(fn: () => Promise<void>) {
    const version = ++attempt.current
    setError(false)
    setBusy(true)
    try {
      await fn()
    } catch {
      if (version === attempt.current) setError(true)
    } finally {
      if (version === attempt.current) setBusy(false)
    }
  }
  const providers = client.extensions()
  return (
    <article className="duties" hidden={!params.has('duties')}>
      <h2>{l('my')}</h2>
      <p>{l('onlyDev')}</p>
      <div className="commands">
        {!accounts.length &&
          (providers.length ? (
            providers.map((name) => (
              <button
                key={name}
                disabled={busy}
                onClick={() =>
                  void run(() =>
                    client.connect(name, (list) => {
                      setLogin(undefined)
                      setAccounts(list)
                      setAddress(list[0] ?? '')
                      setError(!list.length)
                    }),
                  )
                }
              >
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
                <button
                  disabled={busy}
                  onClick={() => void run(async () => setLogin(await client.login(address)))}
                >
                  {l('login')}
                </button>
              </>
            )}
            <button onClick={disconnect}>{l('logout')}</button>
          </>
        )}
      </div>
      {error && <p role="alert">{l('denied')}</p>}
      {login && (
        <>
          <Facts
            rows={[
              [l('address'), login.address],
              [l('session'), new Date(login.expires).toLocaleTimeString()],
            ]}
          />
          <Workbench
            m={managementCopy(t)}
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
