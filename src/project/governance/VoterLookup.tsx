import { useState } from 'react'
import type { View } from '../session/view'
import { Evidence } from '../ui/Evidence'

export function VoterLookup({ view }: { view: View }) {
  const { l, m } = view
  const [token, setToken] = useState('')
  const [who, setWho] = useState('')
  return (
    <article>
      <h2>{l('openEvidence')}</h2>
      <form className="query-row"
        onSubmit={(e) => {
          e.preventDefault()
          setToken(String(new FormData(e.currentTarget).get('token')))
        }}
      >
        <label className="wide">
          {m('token')}
          <input required name="token" inputMode="numeric" maxLength={20} pattern="[1-9][0-9]*" />
        </label>
        <button>{l('find')}</button>
      </form>
      {token && (
        <Evidence
          view={view}
          checks={[
            {
              id: 'resident:Residents.Controller',
              values: { token },
              title: l('controller') + ' #' + token,
            },
            {
              id: 'governance:Governance.Voter',
              values: { token },
              title: l('voter') + ' #' + token,
            },
          ]}
        />
      )}
      <form className="query-row"
        onSubmit={(e) => {
          e.preventDefault()
          setWho(String(new FormData(e.currentTarget).get('who')))
        }}
      >
        <label className="wide">
          {l('address')} · H256
          <input name="who" placeholder="0x…" required pattern="0x[0-9a-fA-F]{64}" />
        </label>
        <button>{l('find')}</button>
      </form>
      {who && (
        <Evidence
          view={view}
          checks={[
            {
              id: 'voting-bond:Stake.Position',
              values: { who },
              title: l('bondPosition') + ' · ' + who.slice(0, 10) + '…' + who.slice(-6),
            },
          ]}
        />
      )}
      <p>{m('eligibility')}</p>
    </article>
  )
}
