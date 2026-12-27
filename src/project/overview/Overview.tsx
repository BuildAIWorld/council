import { programs, officeName } from '@myaiworld/vara/council'
import { Link } from 'react-router-dom'
import { ChevronRight, Layers } from 'lucide-react'
import type { Copy } from '@/shared/i18n'
import { Progress, Observation } from '@/project/land/LandView'
import { Rules } from '@/project/governance/Rules'
import { PublicId } from '@/project/ui/Facts'
import type { View } from '@/project/session/view'

export function Overview({ view, t }: { view: View; t: Copy }) {
  const { s, pin, l, link } = view
  const g = s.governance
  const center = s.origins[0]!
  const notices = [
    ...(g?.motions ?? [])
      .filter((m) => !m.executed && !m.stale && m.until > s.gear)
      .map((m) => ({ id: m.id, section: 2, ready: m.ready, until: m.until })),
    ...(g?.changes ?? [])
      .filter((c) => !c.result && c.until > s.gear)
      .map((c) => ({ ...c, section: 1 })),
  ].sort((a, b) => a.until - b.until)
  return (
    <>
      <div className="indicators">
        {(
          [
            [4, l('people'), s.population.toLocaleString(), undefined],
            [4, l('plots'), s.count.toLocaleString(), undefined],
            [3, l('received'), s.funds?.received, 'settlement'],
            [
              3,
              s.vault ? l('vaultTitle') + ' · ' + l('spendable') : l('free'),
              s.vault?.available ?? s.finance?.free,
              s.vault ? 'vault' : 'proxy',
            ],
          ] as const
        ).map(([id, title, value, tab]) => (
          <Link key={title} to={link(id, tab ? { tab } : {})}>
            <span>
              {title}
              <ChevronRight size={16} />
            </span>
            <strong>{value ?? l('error')}</strong>
            {id === 3 && value && <small>TVARA</small>}
          </Link>
        ))}
      </div>
      <div className="columns">
        <article>
          <h2>{t.project.sections[4][0]}</h2>
          <Link className="progress-link" to={link(4)}>
            <Progress view={view} />
          </Link>
          <Observation view={view} x={center.x} z={center.z} />
          <Rules view={view} />
          {(
            [
              ['runLimits', s.limits?.next?.start],
              ['feeTime', s.rules.next],
            ] as const
          ).map(([key, start]) =>
            start ? (
              <Link className="record" key={key} to={link(2, { tab: 'rules' })}>
                {l(key)} · {l('waitingLimits')} · Gear {start} →
              </Link>
            ) : null,
          )}
        </article>
        <article>
          {s.capabilities?.management && (
            <>
              <h2>
                {l('pending')} {g && <small>G{g.stage}</small>}
              </h2>
              {g && (g.latest > g.motions.length || g.latestChange > g.changes.length) && (
                <small>{l('recentOnly')}</small>
              )}
              {(!g || !!g.missing.length || !s.finance) && <p role="alert">{l('unverified')}</p>}
              {g &&
                !g.missing.length &&
                s.finance &&
                !notices.length &&
                !s.finance.announcements.length && <p>{l('empty')}</p>}
              {notices.map((n) => (
                <Link
                  key={n.section + '-' + n.id}
                  className="record"
                  to={link(n.section, { id: n.id })}
                >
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
              <h2>{t.project.sections[1][0]}</h2>
              {g?.offices.map((o) => (
                <div className="record" key={o.role}>
                  <Link to={link(1)}>
                    {officeName(o.role) === 'technical'
                      ? l('technical')
                      : officeName(o.role) === 'leader'
                        ? 'G1'
                        : '—'}{' '}
                  </Link>
                  <PublicId value={o.holder} l={l} />
                </div>
              ))}
              {g && g.offices.length > 1 && g.offices[0]?.holder === g.offices[1]?.holder && (
                <p>{l('combined')}</p>
              )}
            </>
          )}
          <h2>{l('programs')}</h2>
          <div className="program-strip">
            {programs(pin).map(({ code, id, section: to, label: name }) => {
              return (
                <Link key={code} to={link(to, { program: id })} title={code}>
                  <Layers size={14} />
                  {name}
                </Link>
              )
            })}
          </div>
        </article>
      </div>
    </>
  )
}
