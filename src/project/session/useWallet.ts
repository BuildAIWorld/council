import { useEffect, useRef, useState } from 'react'
import { address as vara, type CouncilClient, type CouncilPin } from '@myaiworld/vara/council'

type WalletClient = Pick<CouncilClient, 'extensions' | 'connect' | 'selectAccount' | 'logout'> & {
  deployment: CouncilPin
}
const key = 'myaiworld.council.wallet'
const restoreTimeout = 7000

function previous({
  network,
  root,
}: CouncilPin): { provider: string; address: string } | undefined {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (
      saved?.network === network &&
      saved.world === root.origin &&
      typeof saved.provider === 'string' &&
      saved.provider &&
      typeof saved.address === 'string' &&
      vara.isValid(saved.address)
    )
      return { provider: saved.provider, address: saved.address }
  } catch {}
}

function remember({ network, root }: CouncilPin, provider: string, address: string) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ network, world: root.origin, provider, address }))
  } catch {}
}

function forget() {
  try {
    sessionStorage.removeItem(key)
  } catch {}
}

export function useWallet(client: WalletClient | null) {
  const [accounts, setAccounts] = useState<string[]>([])
  const [address, setAddress] = useState('')
  const [provider, setProvider] = useState('')
  const [selection, setSelection] = useState<{ address: string; revision: number }>()
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const generation = useRef(0)
  const revision = useRef(0)
  const raw = useRef('')
  const timer = useRef<number | undefined>(undefined)

  function stopTimer() {
    window.clearTimeout(timer.current)
    timer.current = undefined
  }
  function invalidate() {
    generation.current++
    revision.current++
    stopTimer()
  }
  function clear() {
    invalidate()
    raw.current = ''
    setSelection(undefined)
    setProvider('')
    setAccounts([])
    setAddress('')
    setError(false)
    setBusy(false)
  }
  function disconnect() {
    forget()
    clear()
    client?.logout()
  }
  useEffect(() => {
    clear()
    const run = generation.current
    // A discarded StrictMode mount must never request access from the extension.
    queueMicrotask(() => {
      if (!client || run !== generation.current) return
      const saved = previous(client.deployment)
      if (saved) void start(client, saved.provider, saved.address)
    })
    return () => {
      invalidate()
      client?.logout()
    }
  }, [client])

  // Every account-list notification invalidates the SDK preview, even for the same address.
  async function select(wallet: WalletClient, name: string, next: string) {
    const run = ++revision.current
    raw.current = next
    setAddress(next)
    setSelection(undefined)
    setError(false)
    setBusy(true)
    try {
      const id = await wallet.selectAccount(next)
      if (run !== revision.current) return
      if (!vara.equals(id, next)) throw Error('ACCOUNT_MISMATCH')
      stopTimer()
      setSelection({ address: id, revision: run })
      remember(wallet.deployment, name, id)
    } catch {
      if (run !== revision.current) return
      if (timer.current !== undefined) disconnect()
      else setError(true)
    } finally {
      if (run === revision.current) setBusy(false)
    }
  }

  async function start(wallet: WalletClient, name: string, restore?: string) {
    clear()
    const run = generation.current
    setBusy(true)
    try {
      if (restore) {
        if (!wallet.extensions().includes(name)) {
          setBusy(false)
          return
        }
        timer.current = window.setTimeout(() => {
          if (run === generation.current) disconnect()
        }, restoreTimeout)
      }
      await wallet.connect(name, (list) => {
        if (run !== generation.current) return
        const expected = raw.current || restore
        // Only an explicit first connection may select the first account.
        const next = expected ? list.find((item) => vara.equals(item, expected)) : list[0]
        if (!next) {
          clear()
          forget()
          // The SDK installs its subscription after delivering the initial list.
          const stopped = generation.current
          queueMicrotask(() => {
            if (generation.current === stopped) wallet.logout()
          })
          return
        }
        setProvider(name)
        setAccounts(list)
        void select(wallet, name, next)
      })
    } catch {
      if (run === generation.current) {
        disconnect()
        if (!restore) setError(true)
      }
    }
  }

  function connect(name: string) {
    if (!client || busy) return
    return start(client, name)
  }
  function choose(next: string) {
    if (!client || !accounts.includes(next) || next === address) return
    void select(client, provider, next)
  }
  return { accounts, address, provider, choose, selection, busy, error, connect, disconnect }
}
export type WalletSession = ReturnType<typeof useWallet>
