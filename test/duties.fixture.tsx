// Private in-memory browser fixture. It never creates a Vara client or calls a wallet.
import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, useSearchParams } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type {
  CouncilClient,
  Motion,
  Preview,
  Receipt,
  RuleComparison,
  RuleVersion,
} from '@myaiworld/vara/council'
import { messages } from '../src/shared/i18n'
import { Duties } from '../src/project/duties/Duties'
import { managementCopy } from '../src/project/duties/managementCopy'
import { Records } from '../src/project/governance/Records'
import { translator } from '../src/project/dashboardCopy'
import { useWallet } from '../src/project/session/useWallet'
import type { View } from '../src/project/session/view'
import '../src/app/style.css'
import '../src/project/live.css'

import { address as vara, permissions } from '@myaiworld/vara/council'
import { RuleWorkspace } from '../src/project/governance/RuleWorkspace'
const rules = {
  version: 1,
  notice: 12,
  next: null,
  explore: '0.01',
  buy: '1',
  birth: '1',
  transfer: '1',
  travel: '0.0001',
  burns: [10000, 5000, 5000, 5000, 10000],
  windows: [200, 8, 600, 5, 120, 4, 8],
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
const alice = '0x' + '01'.repeat(32)
const injected = '5C62Ck4UrFPiBtoCmeSrgF7x9yv9mn38446dhCpsi2mLHiFT'
const bob = '0x' + '02'.repeat(32)
let attempts = 0
const option = new URLSearchParams(location.search)
const pin = {
  network: option.has('otherNetwork') ? 'other' : 'network',
  root: { origin: option.has('otherWorld') ? 'other' : hash, charter: { committee: ['v1', 'v2'] } },
  block: hash,
} as unknown as View['pin']
let connections = 0
const client = {
  extensions: () => (option.has('missingWallet') ? ['Other'] : ['Test']),
  connect: async (name, cb) => {
    document.body.dataset.connections = String(++connections)
    document.body.dataset.provider = name
    if (option.has('deniedWallet')) throw Error('DENIED')
    switchTo = cb
    if (option.has('changedList')) cb([bob, vara.toSS58(alice)])
    else if (option.has('revokedWallet')) cb([bob])
    else cb([injected, bob, '5ExampleWallet'])
  },
  login: async () => {
    document.body.dataset.attempts = String(++attempts)
    throw Error('Unexpected login')
  },
  selectAccount: async (address) => {
    document.body.dataset.injected = address
    if (option.has('slowSelection')) {
      await new Promise<void>((resolve) => {
        release = resolve
      })
      document.body.dataset.late = 'done'
      return alice
    }
    if (location.search.includes('rejectSelection')) throw Error('DECLINED')
    if (location.search.includes('lateSelection') && address === injected) {
      switchTo([bob])
      await new Promise((resolve) => setTimeout(resolve, 20))
      document.body.dataset.late = 'done'
      return alice
    }
    signer = vara.toHex(address)
    return signer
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
    document.body.dataset.submissions = String(++submissions)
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

function schedule(view: View, scenario: string) {
  const { s } = view
  const gear = scenario === 'checking' ? 40120 : scenario === 'active' ? 40160 : 40072
  const active = scenario === 'active'
  const first = { ...current, start: 100, scheduled: 88, decision: hash }
  const second = {
    ...first,
    version: 3,
    scheduled: 40000,
    start: 40120,
    values: { ...first.values, survey: 2 },
  }
  const previous: RuleVersion = {
    version: 2,
    start: 200,
    prices: ['0.01', '0', '1', '1', '0.0001'],
    burns: [10000, 5000, 5000, 5000, 10000],
    windows: [200, 8, 600, 5, 120, 4, 8],
    digest: hash,
    proposal: hash,
  }
  const next: RuleVersion = {
    ...previous,
    version: 3,
    start: 40160,
    prices: ['0.01', '1', '1', '1', '0.0001'],
    burns: [10000, 0, 0, 0, 10000],
  }
  const live = active ? next : previous
  const state =
    scenario === 'conflict' || scenario === 'missing' ? scenario : active ? 'active' : 'waiting'
  const bad = state === 'missing' || state === 'conflict'
  s.gear = gear
  s.hash = hash + scenario
  if (scenario === 'proposal') {
    s.governance!.motions = [
      { ...motion(5), until: 40200, limits: { parent: 2, start: 40500, values: second.values } },
    ]
    return
  }
  s.limits = {
    ...s.limits!,
    current: active ? second : first,
    round: first,
    next: active ? null : second,
  }
  s.rules = {
    ...s.rules,
    version: live.version,
    buy: live.prices[1],
    burns: live.burns,
    windows: live.windows,
    next: active ? null : next.start,
    digest: live.digest,
    actualSpeech: [5, 120],
  }
  if (scenario === 'speech') {
    next.windows = [200, 8, 600, 6, 120, 4, 8]
    s.rules.actualSpeech = [6, 120]
  }
  view.disconnected = scenario === 'offline'
  view.writable = !view.disconnected
  view.client = {
    ...view.client,
    limitVersion: async (_, v) => (v === 2 ? first : null),
    ruleComparison: async (at, version): Promise<RuleComparison> => {
      const changes: RuleComparison['changes'] = []
      for (const group of ['prices', 'burns', 'windows'] as const)
        next[group].forEach((after, index) => {
          const before = previous[group][index]!
          if (before !== after) changes.push({ group, index, before, after })
        })
      return {
        at,
        gear,
        version,
        state,
        target: bad ? null : next,
        previous,
        changes: bad ? null : changes,
        actualSpeech: s.rules.actualSpeech!,
        ledgers: (['world', 'land', 'resident'] as const).map((name) => ({
          name,
          current: live,
          next: s.rules.next ?? null,
          previous,
          target:
            name !== 'resident'
              ? next
              : state === 'missing'
                ? null
                : state === 'conflict'
                  ? { ...next, digest: 'different' }
                  : next,
        })),
      }
    },
  }
}

const verified = { ...client, deployment: pin }

function Fixture() {
  const [params] = useSearchParams()
  const [scenario, setScenario] = useState(params.get('scenario'))
  const language = (params.get('language') as View['locale']) || 'en'
  const rulePage = params.get('tab') === 'rules'
  const [epoch, setEpoch] = useState(1)
  const [owner, setOwner] = useState(alice)
  const [native, setNative] = useState(10)
  const [gear, setGear] = useState(9)
  const [count, setCount] = useState(0)
  const [online, setOnline] = useState(true)
  const wallet = useWallet(online && !params.has('at') ? verified : null)
  const view = {
    params,
    client,
    writable: true,
    locale: language,
    l: translator(language),
    m: managementCopy(messages[language]),
    link: (section: number, fields: Record<string, string>) =>
      '/project?section=' + section + '&' + new URLSearchParams(fields),
    pin,
    s: {
      hash,
      gear,
      native,
      deadline: 0,
      limitNotice: 12,
      limits,
      capabilities: { management: true, scheduleRules: true },
      vault: { finance: owner, available: '5' },
      finance: { policy: false, announcements: [], approvals: [], groups: [] },
      rules,
      governance: {
        offices: [{ role: rulePage ? 2 : 1, holder: alice, epoch }],
        stage: rulePage ? 1 : 3,
        latest: 15,
        delivery: 0,
        missing: [],
        motions: [motion(15), motion(14)],
        changes: [],
      },
    },
  } as unknown as View
  if (scenario) schedule(view, scenario)
  if (wallet.selection) {
    view.viewer = wallet.selection.address
    view.permissions = permissions(view, view.viewer)
  }
  return (
    <main className="dashboard wrap">
      <div className="commands">
        {scenario &&
          ['waiting', 'checking', 'active', 'offline', 'missing', 'conflict', 'speech'].map(
            (id) => (
              <button key={id} data-scenario={id} onClick={() => setScenario(id)}>
                {id}
              </button>
            ),
          )}
        <button onClick={() => setOnline((v) => !v)}>Toggle connection</button>
        <button onClick={() => setEpoch((v) => v + 1)}>New epoch</button>
        <button onClick={() => setNative(42)}>Expire</button>
        <button data-advance-gear onClick={() => setGear(130)}>
          Advance Gear
        </button>
        <button onClick={() => setOwner((v) => (v === alice ? bob : alice))}>Toggle owner</button>
        <button onClick={() => switchTo([bob])}>New account</button>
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
  <StrictMode>
    <QueryClientProvider client={cache}>
      <MemoryRouter initialEntries={['/project' + start]}>
        <Fixture />
      </MemoryRouter>
    </QueryClientProvider>
  </StrictMode>,
)
