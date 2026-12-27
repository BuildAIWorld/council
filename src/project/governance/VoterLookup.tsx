import { address } from '@myaiworld/vara/council'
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
          const input = e.currentTarget.elements.namedItem('who') as HTMLInputElement
          const value = input.value.trim()
          if (!address.isValid(value)) {
            setWho('')
            input.setCustomValidity(l('invalidValue'))
            input.reportValidity()
            return
          }
          setWho(address.toHex(value))
        }}
      >
        <label className="wide">
          {l('address')} · Vara / Hex
          <input
            name="who"
            required
            maxLength={66}
            onInput={(event) => event.currentTarget.setCustomValidity('')}
          />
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
              title: l('bondPosition') + ' · ' + address.shorten(who),
            },
          ]}
        />
      )}
      <p>{m('eligibility')}</p>
    </article>
  )
}
