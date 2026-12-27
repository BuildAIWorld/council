// Private in-memory browser fixture. It never creates a Vara client or calls a wallet.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, useSearchParams } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { CouncilClient, Motion, Preview, Receipt } from '@myaiworld/vara/council'
import { messages } from '../src/shared/i18n'
import { Duties } from '../src/project/duties/Duties'
import { managementCopy } from '../src/project/duties/managementCopy'
import { Records } from '../src/project/governance/Records'
import { translator } from '../src/project/dashboardCopy'
import { useWallet } from '../src/project/session/useWallet'
import type { View } from '../src/project/session/view'
import '../src/app/style.css'
import '../src/project/live.css'

import { permissions } from '@myaiworld/vara/council'
import { RuleWorkspace } from '../src/project/governance/RuleWorkspace'
const rules = {
  version: 1,
  explore: '0.01',
  buy: '1',
  birth: '1',
  transfer: '1',
  travel: '0.0001',
  burns: [10000, 5000, 5000, 5000, 10000],
  windows: [200, 8, 600, 5, 120],
}
const hard = { survey: 20, entries: 64, players: 8, buy: 1024, steps: 4096 }
const current = { version: 2, values: { ...hard, survey: 1, buy: 12, steps: 256 } }
const limits = { current, hard, next: null, round: current, playersUsed: 0, remaining: 64 }
const t = messages.en
const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } })
const hash = '0x' + 'ab'.repeat(32)
let switchTo: (list: string[]) => void
let signer = ''
let submissions = 0
let release: (() => void) | undefined
let wait = false
let outcome: Receipt['state'] | 'reject' | 'timeout' = 'reject'
const motion = (id: number): Motion => ({
  id,
  stage: 3,
  action: 1,
  opened: 1,
  until: 80,
  ready: 0,
  techEpoch: 2,
  g1Epoch: 1,
  shop: hash,
  code: hash,
  manifest: hash,
  digest: hash,
  body: 'Body ' + id,
  stale: false,
  technical: 'technical',
  approvals: [],
  votes: 0,
  executed: 0,
})
const client = {
  extensions: () => ['Test'],
  connect: async (_, cb) => {
    switchTo = cb
    cb(['alice'])
  },
  login: async (address) => {
    signer = address
    return { address, expires: Date.now() + 60000 }
  },
  logout: () => {
    signer = ''
  },
  preview: async (intent) => {
    if (wait)
      await new Promise<void>((resolve) => {
        release = resolve
      })
    return {
      action: intent.action,
      signer,
      intent,
      details: { evidence: { rules, limits } } as unknown as Preview['details'],
      validBefore: 42,
      fee: '0.02',
      gas: '1',
      at: hash,
      target: hash,
      digest: hash,
      params: 'test',
      authorization: 'test',
      call: 'test',
      effectiveAfter: 0,
    } satisfies Preview
  },
  submit: async (_, queued) => {
    submissions++
    if (outcome === 'reject') throw Error('CANCELLED')
    queued(hash)
    if (outcome === 'timeout') throw Error('UNKNOWN_RESULT')
    return {
      block: hash,
      tx: hash,
      state: outcome,
      program: outcome === 'confirmed' ? 'accepted' : 'unknown',
    }
  },
  motion: async (_, id) => motion(id),
  catalog: [],
} satisfies Partial<CouncilClient>

function Fixture() {
  const [params] = useSearchParams()
  const rulePage = params.get('tab') === 'rules'
  const [epoch, setEpoch] = useState(1)
  const [owner, setOwner] = useState('alice')
  const [native, setNative] = useState(10)
  const [count, setCount] = useState(0)
  const wallet = useWallet(client as unknown as CouncilClient)
  const view = {
    params,
    client,
    writable: true,
    locale: 'en',
    l: translator('en'),
    m: managementCopy(t),
    link: (section: number, fields: Record<string, string>) =>
      '/project?section=' + section + '&' + new URLSearchParams(fields),
    pin: { root: { origin: hash, charter: { committee: ['v1', 'v2'] } }, block: hash },
    s: {
      hash,
      gear: 9,
      native,
      deadline: 0,
      limitNotice: 12,
      limits,
      capabilities: { management: true, scheduleRules: true },
      vault: { finance: owner, available: '5' },
      rules,
      governance: {
        offices: [{ role: rulePage ? 2 : 1, holder: 'alice', epoch }],
        stage: rulePage ? 1 : 3,
        latest: 15,
        delivery: 0,
        missing: [],
        motions: [motion(15), motion(14)],
        changes: [],
      },
    },
  } as unknown as View
  if (wallet.login) view.permissions = permissions(view, wallet.login.address)
  return (
    <main className="dashboard wrap">
      <div className="commands">
        <button onClick={() => setEpoch((v) => v + 1)}>New epoch</button>
        <button onClick={() => setNative(42)}>Expire</button>
        <button onClick={() => setOwner((v) => (v === 'alice' ? 'bob' : 'alice'))}>
          Toggle owner
        </button>
        <button onClick={() => switchTo(['bob'])}>New account</button>
        <button
          onClick={() => {
            wait = true
          }}
        >
          Delay
        </button>
        <button
          onClick={() => {
            wait = false
            release?.()
          }}
        >
          Release
        </button>
        {(['reject', 'timeout', 'pending', 'partial', 'confirmed'] as const).map((value) => (
          <button
            key={value}
            onClick={() => {
              outcome = value
            }}
          >
            {value}
          </button>
        ))}
        <button onClick={() => setCount(submissions)}>Check count</button>
        <output data-count={count}>{count}</output>
      </div>
      <Duties view={view} wallet={wallet} t={t} refresh={() => {}} />
      {rulePage ? (
        <RuleWorkspace view={view} />
      ) : (
        !params.has('duties') && <Records view={view} kind="motion" />
      )}
    </main>
  )
}

const start = location.search || '?section=3&duties=1&action=spend&target=unsafe&value=88'
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={cache}>
    <MemoryRouter initialEntries={['/project' + start]}>
      <Fixture />
    </MemoryRouter>
  </QueryClientProvider>,
)
