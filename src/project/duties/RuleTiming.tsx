import { useState } from 'react'
import { CalendarClock } from 'lucide-react'
import { prepareRuleSchedule, type PreparedRuleSchedule, type World } from '@myaiworld/vara/council'
import { Field } from '@/shared/Field'
import type { View } from '../session/view'

function prepare(world: World, ttl: number, previous?: PreparedRuleSchedule) {
  try {
    return { schedule: prepareRuleSchedule(world, ttl, previous) }
  } catch (error) {
    const code = error instanceof Error ? error.message : ''
    return {
      error: code === 'START' || code === 'WINDOW' ? 'noRuleWindow' : 'scheduleError',
    } as const
  }
}

// The form stays mounted during review. New snapshots may invalidate a height, never replace it.
export function useRuleTiming(world: World, enabled: boolean, ttl: string) {
  const [draft, setDraft] = useState(() => (enabled ? prepare(world, Number(ttl)) : undefined))
  const [choice, choose] = useState(() => ({
    custom: draft?.schedule?.recommended === null,
    height: String(draft?.schedule?.recommended ?? ''),
  }))
  const current = draft?.schedule ? prepare(world, Number(ttl), draft.schedule) : draft
  function retry() {
    if (draft?.schedule) return
    const next = prepare(world, Number(ttl))
    setDraft(next)
    choose({
      custom: next.schedule?.recommended === null,
      height: String(next.schedule?.recommended ?? ''),
    })
  }
  const schedule = current?.schedule
  const start = Number(choice.height)
  const valid =
    !!schedule &&
    /^[1-9]\d{0,9}$/.test(choice.height) &&
    start >= schedule.earliest &&
    start <= schedule.latest &&
    (choice.custom || schedule.recommended !== null)
  return {
    schedule,
    error: current?.error,
    choice,
    choose,
    valid,
    retry: draft?.schedule ? undefined : retry,
  }
}

type Props = { view: View; timing: ReturnType<typeof useRuleTiming> }

export function RuleTiming({ view: { l, m }, timing }: Props) {
  const { schedule, error, choice, choose, valid } = timing
  if (!schedule)
    return (
      <div className="rule-timing">
        <p role="alert">{l(error ?? 'scheduleError')}</p>
        {timing.retry && (
          <button type="button" onClick={timing.retry}>
            {l('retrySchedule')}
          </button>
        )}
      </div>
    )
  const { recommended, earliest, latest, notice, hash } = schedule
  const custom = choice.custom || recommended === null
  const range = 'Gear ' + earliest + ' – ' + latest
  return (
    <div className="rule-timing">
      <div className="timing-line">
        <CalendarClock size={20} aria-hidden />
        <div>
          <strong>{custom ? l('customHeight') : l('autoSchedule')}</strong>
          {!custom && <b>Gear {choice.height}</b>}
        </div>
        {custom && recommended !== null ? (
          <button
            type="button"
            onClick={() => choose({ custom: false, height: String(recommended) })}
          >
            {l('autoSchedule')}
          </button>
        ) : (
          !custom && (
            <button type="button" onClick={() => choose({ ...choice, custom: true })}>
              {l('customHeight')}
            </button>
          )
        )}
      </div>
      {recommended === null && <p role="status">{l('shortMargin')}</p>}
      {custom ? (
        <Field
          name="start"
          title={m('start') + ' · Gear'}
          help={range}
          error={!valid ? l('invalidHeight') : undefined}
        >
          <input
            id="field-start"
            name="start"
            autoComplete="off"
            inputMode="numeric"
            aria-invalid={!valid}
            aria-describedby={valid ? 'hint-start' : 'hint-start error-start'}
            value={choice.height}
            onChange={(e) => choose({ custom: true, height: e.target.value })}
          />
        </Field>
      ) : (
        <small>
          {l('earliestStart')} · Gear {earliest}
        </small>
      )}
      {!custom && !valid && (
        <div className="timing-expired">
          <span role="alert">{l('expired')}</span>
          <button
            type="button"
            onClick={() => choose({ custom: false, height: String(recommended) })}
          >
            {l('updateHeight')} · Gear {recommended}
          </button>
        </div>
      )}
      <details>
        <summary>{l('scheduleDetails')}</summary>
        <small>
          {l('ruleNotice')} · {notice} Gear
        </small>
        <small>{l('newId')}</small>
        <code>{hash}</code>
      </details>
    </div>
  )
}
