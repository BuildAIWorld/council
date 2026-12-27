import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Plus, RotateCcw } from 'lucide-react'
import { Field } from '@/shared/Field'
import type { View } from '../session/view'
import {
  parameters,
  decimal,
  basisPoints,
  earliestLimit,
  validField,
  type RuleAction,
} from '../governance/ruleFields'

type Props = {
  view: View
  action: RuleAction
  first?: string
  busy: boolean
  voter: boolean
  prepare: (data: FormData) => void
  dirty: (changed: boolean) => void
}
export function RuleForm({ view, action, first, busy, voter, prepare, dirty }: Props) {
  const { s, l, m } = view
  const rules = action === 'scheduleRules'
  const min = rules ? Math.max(s.gear + 1, s.deadline) : earliestLimit(view, action)
  const [base] = useState(() => ({
    parent: rules ? s.rules.version : s.limits!.current.version,
    fields: parameters(view, action),
    start: rules ? '' : String(min + 120),
  }))
  const { fields, parent } = base
  const [visible, setVisible] = useState(() =>
    fields.filter((f) => !first || f.name === first).map((f) => f.name),
  )
  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isDirty },
    setFocus,
    resetField,
  } = useForm<Record<string, string>>({
    defaultValues: {
      ...Object.fromEntries(fields.map((f) => [f.name, f.value])),
      start: base.start,
      hash: '',
    },
    mode: 'onBlur',
  })
  useEffect(() => {
    dirty(isDirty)
  }, [dirty, isDirty])
  const values = watch()
  const count = fields.filter((f) => decimal(values[f.name] ?? '') !== decimal(f.value)).length
  const showAll = !visible.length || visible.length === fields.length
  function input(
    name: string,
    validate: (v: string) => boolean | string,
    mode: 'numeric' | 'decimal' | 'text' = 'numeric',
  ) {
    return (
      <input
        id={'field-' + name}
        autoComplete="off"
        inputMode={mode}
        aria-invalid={!!errors[name]}
        aria-describedby={'hint-' + name + (errors[name] ? ' error-' + name : '')}
        {...register(name, { validate: (v) => validate(v) || l('invalidValue') })}
      />
    )
  }
  function submit(raw: Record<string, string>) {
    const data = new FormData()
    data.set('parent', String(parent))
    for (const f of fields) {
      const value = raw[f.name]!
      data.set(f.name, f.kind === 'burn' ? String(basisPoints(value)) : value)
    }
    data.set('start', raw.start!)
    if (rules) data.set('hash', raw.hash!)
    if (voter) {
      data.set('token', raw.token!)
      data.set('version', raw.version!)
    }
    if (count) prepare(data)
  }
  return (
    <form noValidate className="edit-rules" onSubmit={handleSubmit(submit)}>
      <fieldset disabled={busy}>
        <p>
          {rules ? l('feeTime') : l('runLimits')} · v{parent} · Gear {s.gear}
        </p>
        {Object.keys(errors).length > 0 && (
          <div className="error-links">
            {Object.keys(errors).map((key) => (
              <button key={key} type="button" onClick={() => setFocus(key)}>
                {fields.find((f) => f.name === key)?.label ??
                  (key === 'hash'
                    ? 'H256'
                    : key === 'start'
                      ? m('start')
                      : m(key === 'token' ? 'token' : 'version'))}{' '}
                · {errors[key]?.message}
              </button>
            ))}
          </div>
        )}
        {fields
          .filter((f) => showAll || visible.includes(f.name))
          .map((f) => {
            const bps = f.kind === 'burn' ? basisPoints(values[f.name] ?? '') : undefined
            const range =
              f.kind === 'price'
                ? '0–1,000,000 · ' + (f.name === 'travel' ? '10⁻¹¹' : '10⁻¹²')
                : f.kind === 'burn'
                  ? '0–100'
                  : '1–' + (f.max ?? 4294967295)
            return (
              <Field
                key={f.name}
                name={f.name}
                title={f.label + ' · ' + f.unit}
                error={errors[f.name]?.message}
                help={
                  <>
                    {l('currentValue')} {f.value} · {range} {f.unit}
                    {bps !== undefined ? ' · ' + bps + ' bps' : ''}
                  </>
                }
              >
                <div className="new-amount">
                  {input(
                    f.name,
                    (v) =>
                      validField(f, v) &&
                      ((f.name !== 'survey' && f.name !== 'entries') ||
                        Number(values.survey) <= Number(values.entries) ||
                        l('limitPair')),
                    f.kind === 'count' ? 'numeric' : 'decimal',
                  )}
                  <button
                    disabled={values[f.name] === f.value}
                    type="button"
                    aria-label={l('restoreValue') + ' ' + f.label}
                    onClick={() => resetField(f.name)}
                  >
                    <RotateCcw size={16} />
                  </button>
                </div>
              </Field>
            )
          })}
        {!showAll && (
          <label className="more-fields">
            <span>
              <Plus size={15} />
              {l('groupAdd')}
            </span>
            <select value="" onChange={(e) => setVisible([...visible, e.target.value])}>
              <option disabled value="">
                {l('pickField')}
              </option>
              {fields
                .filter((f) => !visible.includes(f.name))
                .map((f) => (
                  <option key={f.name} value={f.name}>
                    {f.label} · {f.unit}
                  </option>
                ))}
            </select>
          </label>
        )}
        {voter && (
          <>
            {(['token', 'version'] as const).map((key) => (
              <Field key={key} name={key} title={m(key)} error={errors[key]?.message}>
                {input(key, (v) => /^[1-9]\d*$/.test(v))}
              </Field>
            ))}
            <p>{m('eligibility')}</p>
          </>
        )}
        <div className="schedule-inputs">
          <Field
            name="start"
            title={m('start') + ' · Gear'}
            error={errors.start?.message}
            help={
              rules
                ? l('startGuide')
                : l('earliest') + ' ' + min + ' · ' + l('suggested') + ' ' + (min + 120)
            }
          >
            {input(
              'start',
              (v) =>
                /^[1-9]\d{0,9}$/.test(v) &&
                Number(v) >= min &&
                Number(v) + (rules ? Number(values.ttl) : 0) <= 4294967295,
            )}
          </Field>
          {rules && (
            <Field
              name="hash"
              title={l('newId')}
              error={errors.hash?.message}
              help="0x + 64 (0–9, a–f)"
            >
              {input('hash', (v) => /^0x[0-9a-f]{64}$/.test(v) && !/^0x0+$/.test(v), 'text')}
            </Field>
          )}
        </div>
        <p>{rules ? m('ruleNote') : l('limitNote')}</p>
      </fieldset>
      <footer className="panel-footer">
        <span>
          {l('unchangedRows')} · {fields.length - count}
        </span>
        <button type="submit" disabled={!count || !isDirty || busy}>
          {l('preview')} · {count}
        </button>
      </footer>
    </form>
  )
}
