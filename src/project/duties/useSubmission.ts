import { useEffect, useRef, useState } from 'react'
import type { Action, Preview, Receipt } from '@myaiworld/vara/council'
import type { View } from '../session/view'
import { previewLimits } from '../governance/parameters'
import { formIntent } from './intent'
import { previewContext } from './tasks'

type Submission = {
  view: View
  action?: Action
  refresh: () => void
  remember: (r: Receipt, preview: Preview) => void
  unknown?: (preview: Preview, tx: string) => void
}

// The form owns the draft. This hook owns the lifetime of one SDK preview and its receipt.
export function useSubmission({ view, action, refresh, remember, unknown }: Submission) {
  const { s, l, pin, client } = view
  const signer = view.viewer
  const allowed = !!signer && !!action && view.writable && !!view.permissions?.actions.includes(action)
  const context = previewContext(s, signer ?? '', action)
  const [reviewContext, setReviewContext] = useState('')
  const request = useRef(0)
  const submitting = useRef(false)
  const [preview, setPreview] = useState<Preview>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState<Receipt & { action: Action; burn?: string }>()
  const [queued, setQueued] = useState('')
  const schedule = previewLimits(preview)
  const active =
    preview &&
    preview.action === action &&
    preview.signer === signer &&
    context === reviewContext &&
    allowed &&
    s.native < preview.validBefore &&
    (!preview.intent?.rules ||
      (preview.intent.rules.parent === s.rules.version &&
        !s.rules.next &&
        s.rules.notice !== undefined &&
        preview.intent.rules.start - s.gear >= s.rules.notice &&
        preview.intent.rules.start >= s.deadline)) &&
    (!schedule ||
      (schedule.parent === s.limits?.current.version &&
        !s.limits.next &&
        schedule.start >
          s.gear +
            (s.limitNotice ?? 0) +
            (action === 'proposeLimits' ? (s.governance?.voting?.notice ?? 0) : 0)))
  // An old preview must stay invalid even if the original roles are restored.
  useEffect(() => {
    request.current++
  }, [context, allowed])
  useEffect(() => {
    if (preview && !active && !busy) {
      setPreview(undefined)
      setError(l('draftInvalid'))
    }
  }, [preview, active, busy, l])

  function reset() {
    request.current++
    setPreview(undefined)
    setReceipt(undefined)
    setQueued('')
    setError('')
  }
  async function prepare(form: FormData) {
    if (!action || busy || !allowed) return
    const run = ++request.current
    setBusy(true)
    setError('')
    setQueued('')
    setReceipt(undefined)
    setPreview(undefined)
    try {
      const intent = formIntent(action, form, pin)
      const expected = JSON.stringify(intent)
      const next = await client.preview(intent)
      if (
        next.action !== action ||
        next.signer !== signer ||
        JSON.stringify(next.intent) !== expected
      )
        throw Error('PREVIEW')
      if (run === request.current) {
        setReviewContext(context)
        setPreview(next)
      } else setError(l('draftInvalid'))
    } catch (e) {
      setError(
        run === request.current
          ? l('denied') + ' ' + (e instanceof Error ? e.message : '')
          : l('draftInvalid'),
      )
    } finally {
      setBusy(false)
    }
  }
  async function sign() {
    if (!preview || submitting.current || busy || !active) return
    setBusy(true)
    setError('')
    setQueued('')
    setReceipt(undefined)
    submitting.current = true
    let sent = ''
    try {
      const result = await client.submit(preview, (hash) => {
        sent = hash
        setQueued(hash)
      })
      remember(result, preview)
      setReceipt({
        ...result,
        action: preview.action,
        burn: preview.action.endsWith('Burn') ? preview.intent?.hash : undefined,
      })
      refresh()
    } catch (e) {
      const code = e instanceof Error ? e.message : ''
      if (sent || code === 'UNKNOWN_RESULT') unknown?.(preview, sent)
      setError((sent || code === 'UNKNOWN_RESULT' ? l('unsure') : l('denied')) + ' ' + code)
    } finally {
      submitting.current = false
      setBusy(false)
      setPreview(undefined)
    }
  }

  return { active, busy, error, preview, receipt, queued, reset, prepare, sign }
}
