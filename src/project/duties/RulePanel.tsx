import * as Dialog from '@radix-ui/react-dialog'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import type { Receipt } from '@myaiworld/vara/council'
import type { View } from '../session/view'
import { PublicId } from '../ui/Facts'
import { position } from '../ui/navigation'
import { parameters, blockedReason, type RuleAction } from '../governance/ruleFields'
import { RuleStatus, type Tracking } from '../governance/RuleStatus'
import { RuleForm } from './RuleForm'
import { Review } from './Review'
import { useSubmission } from './useSubmission'

type Props = {
  view: View
  action: RuleAction
  remember: (r: Receipt) => void
  children: ReactNode
}
export function RulePanel({ view, action, remember, children }: Props) {
  const { l, m } = view
  const navigate = useNavigate()
  const { state } = useLocation()
  const [origin] = useState(() => document.activeElement)
  const field = parameters(view, action).find((f) => f.name === state?.field)
  const changed = useRef(false)
  const busy = useRef(false)
  const confirmClose = () =>
    !busy.current && (!changed.current || window.confirm(l('discardDraft')))
  useEffect(() => {
    const locationAtOpen = window.location.href
    const entry = window.history.state
    function guard(e: PopStateEvent) {
      if (window.location.href !== locationAtOpen && !confirmClose()) {
        e.stopImmediatePropagation()
        window.history.pushState(entry, '', locationAtOpen)
      }
    }
    function unload(e: BeforeUnloadEvent) {
      if (changed.current || busy.current) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('popstate', guard, true)
    window.addEventListener('beforeunload', unload)
    return () => {
      window.removeEventListener('popstate', guard, true)
      window.removeEventListener('beforeunload', unload)
    }
  }, [l])
  function close() {
    if (!confirmClose()) return
    if (state?.fromDuties || state?.fromRules) {
      changed.current = false
      navigate(-1)
    } else navigate(position(view, {}), { replace: true })
  }
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay" />
        <Dialog.Content
          className="dashboard rule-sheet"
          onCloseAutoFocus={(e) => {
            e.preventDefault()
            if (origin instanceof HTMLElement && origin.isConnected)
              origin.focus({ preventScroll: true })
          }}
        >
          <div className="sheet-head">
            <div>
              <Dialog.Title>{field ? l('modify') + ' · ' + field.label : m(action)}</Dialog.Title>
              <Dialog.Description>
                {l('rulesTab')} · {l('onlyDev')}
              </Dialog.Description>
            </div>
            <Dialog.Close aria-label={l('dismissPanel')}>
              <X size={20} />
            </Dialog.Close>
          </div>
          {view.viewer ? (
            <Editor
              key={[view.pin.root.origin, view.viewer, action].join(':')}
              view={view}
              action={action}
              first={field?.name}
              remember={remember}
              dirty={(v) => (changed.current = v)}
              lock={(v) => (busy.current = v)}
            />
          ) : (
            <div className="sheet-body">
              <div className="sheet-access">
                <h3>{l('conditions')}</h3>
                {field && (
                  <p>
                    {l('currentValue')} · {field.value} {field.unit}
                  </p>
                )}
                {children}
              </div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
function Editor({
  view,
  action,
  first,
  remember,
  dirty,
  lock,
}: Omit<Props, 'children'> & {
  first?: string
  dirty: (v: boolean) => void
  lock: (v: boolean) => void
}) {
  const { l, s, m, permissions } = view
  const current = action === 'scheduleRules' ? s.rules.version : s.limits?.current.version
  const [base] = useState(current)
  const [result, setResult] = useState<Tracking>()
  const reason = blockedReason(view, action)
  const stale = base !== current
  const allowed = !reason && !stale && permissions?.actions.includes(action)
  function report(entry: Tracking) {
    setResult(entry)
    view.track?.(entry)
    dirty(false)
  }
  const { preview, busy, error, active, queued, reset, prepare, sign } = useSubmission({
    view,
    action: allowed ? action : undefined,
    refresh: () => view.refresh?.(),
    remember: (receipt, p) => {
      remember(receipt)
      report({ receipt, preview: p, tx: receipt.tx })
    },
    unknown: (p, tx) => report({ preview: p, tx }),
  })
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    lock(busy)
    return () => lock(false)
  }, [busy, lock])
  useEffect(() => {
    body.current?.scrollTo(0, 0)
    body.current?.focus()
  }, [preview, result, error])
  useEffect(() => () => dirty(false), [])
  return (
    <div className="sheet-body" tabIndex={-1} ref={body}>
      <ol className="steps">
        {(['edit', 'review', 'txResult'] as const).map((step, i) => (
          <li key={step} aria-current={(result ? 2 : preview ? 1 : 0) === i ? 'step' : undefined}>
            {i + 1} · {l(step)}
          </li>
        ))}
      </ol>
      {result ? (
        <>
          <RuleStatus view={view} track={result} showChange />
          <Link
            className="record"
            to={view.link(2, {
              tab: 'rules',
              group: action === 'scheduleRules' ? 'rules' : 'limits',
            })}
          >
            {l('rulesTab')} →
          </Link>
        </>
      ) : !allowed ? (
        <p role="alert">
          {stale && 'v' + base + ' → v' + current + ' · '}
          {reason || l('draftInvalid')}
        </p>
      ) : (
        <>
          <div hidden={!!preview}>
            <p className="draft-state">{l('editingRules')}</p>
            <RuleForm
              view={view}
              first={first}
              action={action}
              busy={busy}
              voter={action === 'proposeLimits' && !!permissions?.voterSubmission}
              prepare={prepare}
              dirty={dirty}
            />
          </div>
          {preview && (
            <Review
              view={view}
              m={m}
              duties={
                permissions?.lead
                  ? ['G1']
                  : permissions?.elected
                    ? ['G2']
                    : permissions?.tech
                      ? [l('technical')]
                      : [m('token')]
              }
              preview={preview}
              active={!!active}
              busy={busy}
              sign={sign}
              back={reset}
            />
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {busy && (
        <p role="status">
          {queued ? (
            <>
              {l('queued')} · <PublicId value={queued} l={l} />
            </>
          ) : (
            '…'
          )}
        </p>
      )}
    </div>
  )
}
