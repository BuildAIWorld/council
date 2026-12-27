import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { FileCheck2, Search } from 'lucide-react'
import { officeName, type Change, type Motion } from '@myaiworld/vara/council'
import { Facts, message, motionName, AccountId, recordState, Status } from '../ui/Facts'
import { position, recordNumber } from '../ui/navigation'
import type { View } from '../session/view'
import { Actions } from '../duties/Actions'
import { changeActions, motionActions } from '../duties/tasks'
import { Approval } from './Approval'

type Kind = 'motion' | 'change'
function RecordDetails({ view, row }: { view: View; row: Motion | Change }) {
  const { l, s, viewer } = view
  const current = 'role' in row && s.governance?.offices.find((o) => o.role === row.role)
  return (
    <div className="record-details">
      <h3>
        #{row.id} <Status view={view} record={row} />
      </h3>
      {'body' in row ? (
        <Approval view={view} m={row} />
      ) : (
        <Facts
          rows={[
            [l('action'), l(row.resign ? 'resign' : 'appoint')],
            [l('generation'), row.epoch],
            [l('currentHolder'), current ? <AccountId value={current.holder} l={l} /> : '—'],
            [l('address'), <AccountId key={row.from} l={l} value={row.from} />],
            [l('proposedHolder'), <AccountId key={row.to} l={l} value={row.to} />],
            [
              l('earliest'),
              'Gear ' + Math.max(row.ready, row.result ? 0 : (s.governance?.delivery ?? 0)),
            ],
            [l('until'), 'Gear ' + row.until],
            [l('close'), row.at ? 'Gear ' + row.at : '—'],
          ]}
        />
      )}
      <Actions
        view={view}
        fields={{ id: row.id }}
        items={'body' in row ? motionActions(row, s, viewer) : changeActions(row, s, viewer)}
      />
    </div>
  )
}

export function Records({ view, kind }: { view: View; kind: Kind }) {
  const { s, l, params, client } = view
  const g = s.governance!
  const changes = kind === 'change'
  const recent = changes ? g.changes : g.motions
  const latest = changes ? g.latestChange : g.latest
  const navigate = useNavigate()
  const list = useRef<HTMLDivElement>(null)
  const detail = useRef<HTMLDivElement>(null)
  const filter = params.get('status') ?? ''
  const choices = ['pending', 'notice', 'ready', 'executed', 'canceled', 'expired'] as const
  const filters = choices.filter((item) => changes || item !== 'canceled')
  const state = filters.find((item) => item === filter)
  const matches = recent.filter((r) => !state || recordState(r, s.gear, g.delivery) === state)
  const requested = params.has('id')
  const id = requested ? recordNumber(params.get('id')) : matches[0]?.id
  const invalid = requested && (!id || id > latest)
  const existing = recent.find((r) => r.id === id)
  const query = useQuery<Motion | Change | null>({
    queryKey: ['record', s.hash, kind, id],
    enabled: !!id && !invalid && !existing,
    queryFn: () => (changes ? client.change(s.hash, id!) : client.motion(s.hash, id!)),
  })
  const record = existing ?? query.data
  const open = (id: number | null) => position(view, { id })
  const last = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (requested && id && !params.has('duties')) {
      last.current = id
      detail.current?.focus({ preventScroll: true })
      if (matchMedia('(max-width: 58rem)').matches)
        detail.current?.scrollIntoView({ block: 'start' })
    } else if (!requested && last.current) {
      const row = list.current?.querySelector<HTMLElement>('[data-row="' + last.current + '"]')
      ;(row ?? list.current)?.focus()
      last.current = undefined
    }
  }, [id, requested, params])
  return (
    <article className="record-panel">
      <div className="panel-title">
        <h2>{changes ? l('history') : l('motions')}</h2>
        {!!latest && (
          <small>
            {l('recordFilter')} · {recent.length} / {latest}
          </small>
        )}
      </div>
      {!!g.missing.length && (
        <p role="alert">
          {l('gap')} {g.missing.join(', ')}
        </p>
      )}
      {!latest &&
        !invalid &&
        !g.missing.length &&
        (changes ? (
          <p>{l('empty')}</p>
        ) : (
          <div className="empty-motion">
            <FileCheck2 size={36} strokeWidth={1.4} />
            <h3>{l('noMotions')}</h3>
            <p>{l('emptyMotions')}</p>
          </div>
        ))}
      {!!latest && (
        <form
          className="record-search"
          onSubmit={(e) => {
            e.preventDefault()
            const n = recordNumber(String(new FormData(e.currentTarget).get('id')))
            if (n && n <= latest) navigate(open(n))
          }}
        >
          <select
            aria-label={l('statusFilter')}
            value={state ?? ''}
            onChange={(e) => navigate(position(view, { status: e.target.value || null, id: null }))}
          >
            <option value="">{l('statusFilter')}</option>
            {filters.map((item) => (
              <option key={item} value={item}>
                {l(item)}
              </option>
            ))}
          </select>
          <input
            key={id ?? 0}
            name="id"
            type="number"
            min={1}
            max={latest}
            placeholder={l('id')}
            aria-label={l('id')}
            defaultValue={id}
            required
          />
          <button>
            <Search aria-hidden size={16} />
            {l('find')}
          </button>
        </form>
      )}
      {(!!latest || invalid) && (
        <div className="record-split">
          <div ref={list} tabIndex={-1}>
            {matches.map((row) => (
              <Link
                className="record"
                key={row.id}
                data-row={row.id}
                to={open(row.id)}
                aria-current={row.id === id ? 'page' : undefined}
              >
                <strong>
                  #{row.id} ·{' '}
                  {'role' in row
                    ? officeName(row.role) === 'technical'
                      ? l('technical')
                      : officeName(row.role) === 'leader'
                        ? 'G1'
                        : '—'
                    : motionName(l, row.action)}
                </strong>
                <Status view={view} record={row} />
              </Link>
            ))}
            {!matches.length && !g.missing.length && !!latest && <p>{l('empty')}</p>}
          </div>
          <div ref={detail} tabIndex={-1}>
            {invalid ? (
              <p role="alert">{l('invalidRecord')}</p>
            ) : record ? (
              <RecordDetails row={record} view={view} />
            ) : id ? (
              message(query, l)
            ) : null}
            <div className="commands">
              {requested && <Link to={open(null)}>{l('backList')}</Link>}
              {!!id && !invalid && id > 1 && <Link to={open(id - 1)}>{l('previous')}</Link>}
              {!!id && !invalid && id < latest && <Link to={open(id + 1)}>{l('next')}</Link>}
            </div>
          </div>
        </div>
      )}
    </article>
  )
}
