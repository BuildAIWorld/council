import { ledgerRole, ledgerOptions } from '@myaiworld/vara/council'
import type { Action, Five, Intent, Preview, World } from '@myaiworld/vara/council'
import type { ManagementCopy } from './managementCopy'
import { fields, previewLimits } from './Limits'
import { Facts, type View } from './WorldViews'

if (import.meta.env?.MODE) void import('./management.css')

const fees = ['explore', 'buy', 'birth', 'transfer', 'travel'] as const
const periods = ['priority', 'window', 'ttl', 'cooldown', 'proof'] as const
const digestActions = [
  'scheduleRules',
  'scheduleBurn',
  'cancelBurn',
  'confirmBurn',
  'executeBurn',
  'relayPlan',
  'relayWorkshop',
  'sealWorkshop',
]
function baseline(r: World['rules']) {
  return {
    prices: fees.map((key) => r[key]),
    burns: r.burns ?? [],
    windows: r.windows ?? [undefined, r.window],
  }
}
export function formIntent(action: Action, form: FormData): Intent {
  const intent: Intent = { action }
  const text = (name: string) => String(form.get(name) ?? '').trim()
  function integer(name: string) {
    const raw = text(name)
    if (!/^(0|[1-9]\d*)$/.test(raw) || !Number.isSafeInteger(Number(raw))) throw Error('INTEGER')
    return Number(raw)
  }
  if (action === 'deliverStock') {
    const coordinate = (name: string) => {
      if (!/^-?\d{1,6}$/.test(text(name))) throw Error('COORDINATE')
      return Number(text(name))
    }
    intent.point = { x: coordinate('x'), z: coordinate('z') }
  }
  if (form.has('payer')) {
    intent.payer = text('payer')
    intent.nonce = text('nonce')
  }
  if (form.has('ledger')) {
    intent.ledger = ledgerRole(text('ledger'))
    if (!intent.ledger) throw Error('LEDGER')
  }
  if (action === 'retryPayment') intent.index = integer('index')
  if (digestActions.includes(action)) intent.hash = text('hash')
  if (form.has('target')) intent.target = text('target')
  if (form.has('value')) intent.value = text('value')
  if (form.has('id')) intent.id = integer('id')
  if (form.has('token')) {
    intent.token = text('token')
    intent.version = text('version')
  }
  if (action === 'scheduleBurn') intent.delay = integer('delay')
  if (action === 'scheduleLimits' || action === 'proposeLimits') {
    const values = {
      survey: integer('survey'),
      entries: integer('entries'),
      players: integer('players'),
      buy: integer('buy'),
      steps: integer('steps'),
    }
    if (values.survey > values.entries || Object.values(values).some((v) => !v))
      throw Error('WORLD_LIMITS')
    intent.limits = { parent: integer('parent'), start: integer('start'), values }
  }
  if (action === 'scheduleRules')
    intent.rules = {
      parent: integer('parent'),
      start: integer('start'),
      prices: fees.map((name) => text(name)) as Five<string>,
      burns: fees.map((name) => integer(name + 'Burn')) as Five<number>,
      windows: periods.map(integer) as Five<number>,
    }
  return intent
}

type Props = {
  action: Action
  view: View
  m: ManagementCopy
  busy: boolean
  residentProposal: boolean
}
export function ManagementFields({
  action,
  view: { s, l, params },
  m,
  busy,
  residentProposal,
}: Props) {
  const old = baseline(s.rules)
  const earliest =
    s.gear +
    (s.limitNotice ?? 0) +
    (action === 'proposeLimits' ? (s.governance?.voting?.notice ?? 0) : 0) +
    1
  const resident = residentProposal || ['enrollVoter', 'voteStage', 'voteMotion'].includes(action)
  const number = (name: string, label: string, value?: number | string, decimal = false) => (
    <label key={name}>
      {label}
      <input
        required
        autoComplete="off"
        disabled={busy}
        name={name}
        defaultValue={value}
        inputMode={decimal ? 'decimal' : 'numeric'}
        pattern={decimal ? '[0-9]+([.][0-9]{1,12})?' : '[0-9]+'}
      />
    </label>
  )
  return (
    <>
      {action === 'deliverStock' &&
        (['x', 'z'] as const).map((name) => (
          <label key={name}>
            {name.toUpperCase()}
            <input disabled={busy} required type="number" min={-524288} max={524287} name={name} />
          </label>
        ))}
      {['retryPayment', 'recoverBirth', 'resumePurchase', 'closeAction'].includes(action) && (
        <>
          <label className="wide">
            {l('payer')}
            <input name="payer" required disabled={busy} autoComplete="off" />
          </label>
          {number('nonce', 'Nonce')}
          {(action === 'retryPayment' || action === 'closeAction') && (
            <label>
              {m('ledgerRole')}
              <select
                name="ledger"
                disabled={busy}
                defaultValue={
                  ledgerOptions().find((o) => o.role === ledgerRole(params?.get('ledger') ?? null))
                    ?.id
                }
              >
                {ledgerOptions()
                  .filter((o) => action === 'retryPayment' || o.id !== 'resident')
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
              </select>
            </label>
          )}
          {action === 'retryPayment' && number('index', m('payIndex'))}
          <p className="management-note">{m('recoveryNote')}</p>
        </>
      )}
      {digestActions.includes(action) && (
        <label className="wide">
          {m('proposal')} (H256)
          <input
            required
            name="hash"
            disabled={busy}
            pattern="0x[0-9a-f]{64}"
            autoComplete="off"
            placeholder="0x…"
          />
        </label>
      )}
      {['spend', 'transferReview', 'transferFinance'].includes(action) && (
        <label className="wide">
          {l('target')}
          <input name="target" disabled={busy} required autoComplete="off" />
        </label>
      )}
      {['deposit', 'spend', 'scheduleBurn'].includes(action) &&
        number('value', 'TVARA', undefined, true)}
      {action === 'scheduleBurn' && number('delay', m('delay'))}
      {action.endsWith('Burn') && <p className="management-note">{m('burnNote')}</p>}
      {resident && (
        <>
          {number('token', m('token'))}
          {number('version', m('version'))}
          <p className="management-note">{m('eligibility')}</p>
        </>
      )}
      {action === 'voteMotion' && number('id', l('id'), s.governance?.latest)}
      {(action === 'scheduleLimits' || action === 'proposeLimits') && s.limits && (
        <fieldset className="rule-fields">
          <legend>{m(action)}</legend>
          <div>
            <label>
              {m('parent')}
              <input name="parent" readOnly value={s.limits.current.version} />
            </label>
            <label>
              {m('start')} · Gear
              <input
                type="number"
                name="start"
                min={earliest}
                max={4294967295}
                defaultValue={earliest + 120}
                required
                disabled={busy}
              />
            </label>
          </div>
          <div>
            {fields.map(([name, key]) => (
              <label key={name}>
                {l(key)} · 1–{s.limits!.hard[name]}
                <input
                  type="number"
                  required
                  disabled={busy}
                  name={name}
                  min={1}
                  max={s.limits!.hard[name]}
                  defaultValue={s.limits!.current.values[name]}
                />
              </label>
            ))}
          </div>
          <p>
            {l('earliest')} · Gear {earliest} · {l('limitNote')}
          </p>
        </fieldset>
      )}
      {action === 'scheduleRules' && (
        <fieldset className="rule-fields">
          <legend>{m('scheduleRules')}</legend>
          <div>
            <label>
              {m('parent')}
              <input name="parent" readOnly value={s.rules.version} />
            </label>
            {number('start', m('start') + ' · Gear')}
          </div>
          <div>
            {fees.map((name, i) => number(name, m(name) + ' · TVARA', old.prices[i], true))}
          </div>
          <strong>{m('burn')} · 0–10000 bps</strong>
          <div>{fees.map((name, i) => number(name + 'Burn', m(name), old.burns[i]))}</div>
          <strong>{m('windows')}</strong>
          <div>{periods.map((name, i) => number(name, m(name), old.windows[i]))}</div>
          <p>{m('ruleNote')}</p>
        </fieldset>
      )}
    </>
  )
}

export function ManagementDiff({
  terms,
  preview,
  m,
  view: { l, s },
}: {
  terms: Intent
  preview: Preview
  m: ManagementCopy
  view: View
}) {
  const evidence = preview.details?.evidence ?? {}
  const changes: [string, string][] = []
  if (preview.attached && preview.attached !== '0')
    changes.push([m('attached'), preview.attached + ' TVARA'])
  if (terms.payer) changes.push([l('payer'), terms.payer], ['Nonce', terms.nonce!])
  if (terms.ledger)
    changes.push([
      m('ledgerRole'),
      ledgerOptions().find((o) => o.role === terms.ledger)?.label ?? '—',
    ])
  if (terms.point) changes.push(['X, Z', `${terms.point.x}, ${terms.point.z}`])
  if (terms.index !== undefined)
    changes.push(
      [m('payIndex'), String(terms.index)],
      [l('target'), evidence.recipient ?? '—'],
      ['TVARA', evidence.amount ?? '—'],
    )
  if (terms.hash) changes.push([m('proposal'), terms.hash])
  if (terms.delay !== undefined) changes.push([m('delay'), String(terms.delay)])
  if (terms.token) changes.push([m('token'), terms.token], [m('version'), terms.version!])
  if (evidence.round !== undefined) changes.push([m('round'), String(evidence.round)])
  if (evidence.digest && terms.action === 'voteMotion')
    changes.push([m('proposal'), evidence.digest])
  if (evidence.hold)
    changes.push([m('hold'), String(evidence.hold)], ['TVARA', evidence.bond ?? '—'])
  if (evidence.vault)
    changes.push(
      [m('vault'), evidence.vault.finance],
      [l('spendable'), evidence.vault.available + ' TVARA'],
    )
  if (evidence.order)
    changes.push(['TVARA', evidence.burnValue ?? '—'], [l('earliest'), 'Gear ' + evidence.order[2]])
  const schedule = terms.limits ?? previewLimits(preview)
  if (schedule && s.limits) {
    changes.push(
      [m('parent'), 'v' + schedule.parent + ' → v' + (schedule.parent + 1)],
      [m('start'), 'Gear ' + schedule.start],
    )
    for (const [name, key] of fields)
      changes.push([l(key), s.limits.current.values[name] + ' → ' + schedule.values[name]])
  }
  if (terms.rules && evidence.rules) {
    const rules = terms.rules
    const old = baseline(evidence.rules)
    changes.push(
      [m('parent'), `${rules.parent} → ${rules.parent + 1}`],
      [m('start'), 'Gear ' + rules.start],
    )
    fees.forEach((name, i) => {
      changes.push([m(name) + ' · TVARA', `${old.prices[i] || '—'} → ${rules.prices[i]}`])
      changes.push([m(name) + ' · bps', `${old.burns[i] ?? '—'} → ${rules.burns[i]}`])
    })
    periods.forEach((name, i) =>
      changes.push([m(name), `${old.windows[i] ?? '—'} → ${rules.windows[i]}`]),
    )
  }
  return changes.length ? <Facts rows={changes} /> : null
}
