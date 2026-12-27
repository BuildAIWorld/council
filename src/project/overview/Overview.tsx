import { programs, officeName } from '@myaiworld/vara/council'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  ChartNoAxesColumn,
  ChevronRight,
  CircleDollarSign,
  Gauge,
  Landmark,
  Layers,
  Map,
  ScrollText,
  Users,
  Vault,
} from 'lucide-react'
import type { Copy } from '@/shared/i18n'
import { Rules } from '../governance/Rules'
import { fields } from '../governance/parameters'
import { Facts, AccountId } from '../ui/Facts'
import type { View } from '../session/view'
import { agenda, barWidths, revealedShare } from './data'
import { Origins } from './Origins'

type Props = { view: View }

export function OverviewStatus({ view: { s, l, link } }: Props) {
  const { count } = agenda(s)
  return (
    <div className="board-status">
      {s.governance && (
        <strong aria-label={l('stage') + ' G' + s.governance.stage}>G{s.governance.stage}</strong>
      )}
      {s.capabilities?.management && (
        <span>
          {l('agendaCount')} {count ?? '—'}
        </span>
      )}
      <Link to={link(2, { tab: 'rules' })}>
        {l('rulesTab')} <ArrowUpRight size={16} />
      </Link>
    </div>
  )
}

function Indicators({ view: { s, l, locale, link } }: Props) {
  return (
    <div className="indicators">
      {(
        [
          [
            Users,
            l('people'),
            s.population.toLocaleString(locale),
            l('entriesStart') + ' · ' + s.origins.length,
            link(4),
          ],
          [
            Map,
            l('plots'),
            s.count.toLocaleString(locale),
            revealedShare(s.count, s.capacity) +
              ' · ' +
              l('capacity') +
              ' ' +
              s.capacity.toLocaleString(locale),
            link(4),
          ],
          [
            CircleDollarSign,
            l('received'),
            s.funds?.received,
            'TVARA',
            link(3, { tab: 'settlement' }),
          ],
          [
            Vault,
            s.vault ? l('vaultAvailable') : l('freeProxy'),
            s.vault ? s.vault.available : s.finance?.free,
            'TVARA',
            link(3, { tab: s.vault ? 'vault' : 'proxy' }),
          ],
        ] as const
      ).map(([Icon, label, value, note, url]) => (
        <Link key={label} to={url}>
          <span>
            <Icon size={17} />
            {label}
            <ChevronRight size={15} />
          </span>
          <strong>{value ?? '—'}</strong>
          <small>{value === undefined ? l('unverified') : note}</small>
        </Link>
      ))}
    </div>
  )
}

function Settlement({ view: { s, l, link } }: Props) {
  const keys = ['projectSent', 'locked', 'refundSent', 'pending', 'due', 'verifiedBurn'] as const
  const widths = barWidths(keys.map((key) => s.funds?.[key]))
  return (
    <article className="ledger-panel">
      <div className="board-heading">
        <h2>
          <ChartNoAxesColumn size={19} />
          {l('settlement')}
        </h2>
        <Link to={link(3, { tab: 'settlement' })} aria-label={l('settlement')}>
          TVARA <ArrowUpRight size={16} />
        </Link>
      </div>
      {s.funds ? (
        <div className="ledger-rows">
          {keys.map((key, i) => (
            <div className="ledger-row" key={key}>
              <span>{l(key)}</span>
              <div aria-hidden="true" className="track">
                <i style={{ width: (widths[i] ?? 0) + '%' }} />
              </div>
              <b>{s.funds?.[key] ?? '—'}</b>
            </div>
          ))}
        </div>
      ) : (
        <p>{l('unverified')}</p>
      )}
    </article>
  )
}

export function Round({ view: { s, l, link, locale } }: Props) {
  const limits = s.limits
  return (
    <article>
      <div className="board-heading">
        <h2>
          <Gauge size={18} />
          {l('roundUsage')}
        </h2>
        <Link to={link(4, { round: s.round })}>
          #{s.round} <ArrowUpRight size={16} />
        </Link>
      </div>
      <small>
        {s.deadline ? l('deadline') + ' · Gear ' + s.deadline : l('notOpen')}
        {limits && ' · v' + limits.round.version}
      </small>
      {limits ? (
        (
          [
            ['participants', limits.playersUsed, limits.round.values.players],
            ['perRound', limits.entriesUsed, limits.round.values.entries],
          ] as const
        ).map(([key, used, max]) => (
          <div className="usage" key={key}>
            <div>
              {l(key)}
              <b>
                {used} / {max}
              </b>
            </div>
            {max > 0 && (
              <div className="track">
                <i style={{ width: Math.min(100, (100 * used) / max) + '%' }} />
              </div>
            )}
          </div>
        ))
      ) : (
        <p>{l('unverified')}</p>
      )}
      <details>
        <summary>{l('capacity')}</summary>
        <Facts
          rows={[
            [l('initial'), s.initial.toLocaleString(locale)],
            [l('capacity'), s.capacity.toLocaleString(locale)],
            [l('plots'), s.count.toLocaleString(locale)],
          ]}
        />
      </details>
    </article>
  )
}

function Schedule({ view }: Props) {
  const { s, l, link } = view
  return (
    <article>
      <div className="board-heading">
        <h2>
          <ScrollText size={18} />
          {l('rulesTab')}
        </h2>
        <Link to={link(2, { tab: 'rules' })}>
          {l('details')} <ArrowUpRight size={16} />
        </Link>
      </div>
      {(
        [
          ['runLimits', s.limits?.current.version, s.limits?.next?.start],
          ['feeTime', s.rules.version, s.rules.next],
        ] as const
      ).map(([key, version, start]) => (
        <div className="schedule" key={key}>
          <div>
            {l(key)}
            <b>{version === undefined ? '—' : 'v' + version}</b>
          </div>
          <small>
            {version === undefined
              ? l('unverified')
              : start
                ? 'Gear ' +
                  start +
                  ' · ' +
                  (start > s.gear ? l('remaining') + ' ' + (start - s.gear) : l('checkActive'))
                : l('noSchedule')}
          </small>
        </div>
      ))}
      <details>
        <summary>{l('currentValue')}</summary>
        {s.limits && (
          <Facts rows={fields.map(([name, key]) => [l(key), s.limits!.current.values[name]])} />
        )}
        <Rules view={view} />
      </details>
    </article>
  )
}

function Governance({ view: { s, l, link }, t }: Props & { t: Copy }) {
  const g = s.governance
  const { count, partial, notices } = agenda(s)
  return (
    <article>
      <div className="board-heading">
        <h2>
          <Landmark size={18} />
          {l('agenda')}
        </h2>
        <Link to={link(2)}>
          {l('decisions')} <ArrowUpRight size={16} />
        </Link>
      </div>
      {partial && <small>{l('recentOnly')}</small>}
      {count === null && <p>{l('unverified')}</p>}
      {count === 0 && <p className="quiet-agenda">{l('noAgenda')}</p>}
      {notices.map((n) => (
        <Link key={n.section + '-' + n.id} className="record" to={link(n.section, { id: n.id })}>
          {t.project.sections[n.section]![0]} #{n.id} <span>Gear {n.until}</span>
        </Link>
      ))}
      {s.finance?.announcements.map((a) => (
        <Link className="record" key={a.hash} to={link(3, { tab: 'proxy' })}>
          {l('noticeList')}{' '}
          <span>
            {l('native')} {a.ready ?? '—'}
          </span>
        </Link>
      ))}
      {g?.offices.map((o) => (
        <div className="record" key={o.role}>
          <Link to={link(1)}>
            {officeName(o.role) === 'technical'
              ? l('technical')
              : officeName(o.role) === 'leader'
                ? 'G1'
                : '—'}
          </Link>
          <AccountId value={o.holder} l={l} />
        </div>
      ))}
      {g && g.offices.length > 1 && g.offices[0]?.holder === g.offices[1]?.holder && (
        <small>{l('combined')}</small>
      )}
    </article>
  )
}

export function Overview({ view, t }: Props & { t: Copy }) {
  return (
    <>
      <Indicators view={view} />
      <div className="overview-grid">
        <Origins view={view} />
        <Settlement view={view} />
        <Round view={view} />
        <Schedule view={view} />
        {view.s.capabilities?.management && <Governance view={view} t={t} />}
      </div>
      <article>
        <h2>{view.l('programs')}</h2>
        <div className="program-strip">
          {programs(view.pin).map(({ code, id, section, label }) => (
            <Link key={code} to={view.link(section, { program: id })} title={code}>
              <Layers size={14} />
              {label}
            </Link>
          ))}
        </div>
      </article>
    </>
  )
}
