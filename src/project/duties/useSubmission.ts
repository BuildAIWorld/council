import { useEffect, useRef, useState } from 'react'
import type { Action, Login, Preview, Receipt } from '@myaiworld/vara/council'
import type { View } from '../session/view'
import { previewLimits } from '../governance/parameters'
import { formIntent } from './intent'
import { previewContext } from './tasks'

type Submission = {
  view: View
  login: Login
  action?: Action
  refresh: () => void
  remember: (r: Receipt) => void
}

// The form owns the draft. This hook owns the lifetime of one SDK preview and its receipt.
export function useSubmission({ view, login, action, refresh, remember }: Submission) {
  const { s, l, pin, client } = view
  const context = previewContext(s, login.address, action)
  const [reviewContext, setReviewContext] = useState('')
  const request = useRef(0)
  const [preview, setPreview] = useState<Preview>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState<Receipt & { action: Action; burn?: string }>()
  const [queued, setQueued] = useState('')
  const schedule = previewLimits(preview)
  const active =
    preview &&
    preview.action === action &&
    preview.signer === login.address &&
    context === reviewContext &&
    !!view.writable &&
    s.native < preview.validBefore &&
    (!schedule ||
      (schedule.parent === s.limits?.current.version &&
        !s.limits.next &&
        schedule.start > s.gear + (s.limitNotice ?? 0)))
  // An old preview must stay invalid even if the original roles are restored.
  useEffect(() => {
    request.current++
  }, [context, view.writable])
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
    if (!action || busy || !view.writable || login.expires <= Date.now()) return
    const run = ++request.current
    setBusy(true)
    setError('')
    setQueued('')
    setReceipt(undefined)
    setPreview(undefined)
    try {
      const intent = formIntent(action, form, pin)
      const next = await client.preview(intent)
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
    if (!preview || busy || !active || login.expires <= Date.now()) return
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
      setReceipt({
        ...result,
        action: preview.action,
        burn: preview.action.endsWith('Burn') ? preview.intent?.hash : undefined,
      })
      refresh()
    } catch (e) {
      const code = e instanceof Error ? e.message : ''
      setError((sent || code === 'UNKNOWN_RESULT' ? l('unsure') : l('denied')) + ' ' + code)
    } finally {
      setBusy(false)
      setPreview(undefined)
    }
  }

  return { active, busy, error, preview, receipt, queued, reset, prepare, sign }
}
