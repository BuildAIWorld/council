import { useState } from 'react'
import { Facts, PublicId } from '../ui/Facts'
import { Evidence } from '../ui/Evidence'
import { Actions } from '../duties/Actions'
import type { View } from '../session/view'

export function Workshop({ view }: { view: View }) {
  const { l, s, pin } = view
  const g = s.governance!
  const [serial, setSerial] = useState('')
  return (
    <div className="columns">
      <article>
        <h2>{l('ledger')}</h2>
        <Facts
          rows={[
            [l('target'), <PublicId key={g.workshop} l={l} value={g.workshop} />],
            [l('grant'), g.activated ? 'Gear ' + g.activated : l('none')],
            [l('revoke'), g.stopped ? 'Gear ' + g.stopped : g.revoked ? l('pending') : l('none')],
            [l('relay'), g.delivery ? 'Gear < ' + g.delivery : '—'],
            [
              'Manifest',
              'manifest' in pin ? <PublicId key="manifest" value={pin.manifest} l={l} /> : '—',
            ],
          ]}
        />
        {g.stage < 3 && <p>{l('grantTerms')}</p>}
        <Actions
          view={view}
          items={
            g.revoked
              ? [
                  ...(!g.stopped ? ['relay' as const] : []),
                  ...(g.stage === 3 ? ['replaceWorkshop' as const] : []),
                ]
              : [
                  ...(s.gear >= g.delivery ? ['grant' as const] : []),
                  ...('manifest' in pin && g.approved === pin.manifest ? ['revoke' as const] : []),
                  ...(s.gear < g.delivery && !g.activated ? ['relay' as const] : []),
                ]
          }
        />
        <Evidence
          view={view}
          checks={[
            { id: 'world-registry:Admission.Status' },
            { id: 'governance:Governance.Writer' },
          ]}
        />
      </article>
      <article>
        <h2>{l('succession')}</h2>
        <Evidence
          view={view}
          checks={[{ id: 'governance:Governance.Transition' }, { id: 'workshop:Succession.State' }]}
        />
        {g.revoked && g.stage === 3 && g.stopped > 0 && (
          <Actions view={view} items={['relayPlan', 'sealWorkshop', 'relayWorkshop']} />
        )}
        <form className="query-row"
          onSubmit={(e) => {
            e.preventDefault()
            setSerial(String(new FormData(e.currentTarget).get('serial')))
          }}
        >
          <label>
            {l('id')}
            <input required name="serial" inputMode="numeric" pattern="[0-9]+" maxLength={20} />
          </label>
          <button>{l('find')}</button>
        </form>
        {serial && (
          <Evidence
            view={view}
            checks={[
              {
                id: 'workshop:Succession.History',
                values: { serial },
                title: l('succession') + ' #' + serial,
              },
            ]}
          />
        )}
      </article>
    </div>
  )
}
