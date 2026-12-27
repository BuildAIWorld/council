import { useEffect, useRef, useState } from 'react'
import type { CouncilClient } from '@myaiworld/vara/council'

export function useWallet(client: CouncilClient | null) {
  const [accounts, setAccounts] = useState<string[]>([])
  const [address, setAddress] = useState('')
  const [provider, setProvider] = useState('')
  const [selection, setSelection] = useState<{ address: string; revision: number }>()
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const generation = useRef(0)
  const revision = useRef(0)
  const raw = useRef('')
  function clear() {
    generation.current++
    revision.current++
    raw.current = ''
    setSelection(undefined)
    setProvider('')
    setAccounts([])
    setAddress('')
    setError(false)
    setBusy(false)
  }
  function disconnect() {
    clear()
    client?.logout()
  }
  useEffect(() => {
    clear()
    return () => {
      generation.current++
      revision.current++
      client?.logout()
    }
  }, [client])

  // Every account-list notification invalidates the SDK preview, even for the same address.
  async function select(next: string) {
    const run = ++revision.current
    raw.current = next
    setAddress(next)
    setSelection(undefined)
    setError(!next)
    setBusy(!!next)
    if (!client || !next) return
    try {
      const id = await client.selectAccount(next)
      if (run === revision.current) setSelection({ address: id, revision: run })
    } catch {
      if (run === revision.current) setError(true)
    } finally {
      if (run === revision.current) setBusy(false)
    }
  }

  async function connect(name: string) {
    if (!client || busy) return
    clear()
    const run = generation.current
    setBusy(true)
    try {
      await client.connect(name, (list) => {
        if (run !== generation.current) return
        setProvider(name)
        setAccounts(list)
        void select(list.includes(raw.current) ? raw.current : (list[0] ?? ''))
      })
    } catch {
      if (run === generation.current) {
        disconnect()
        setError(true)
      }
    }
  }
  function choose(next: string) {
    if (!accounts.includes(next) || next === address) return
    void select(next)
  }
  return { accounts, address, provider, choose, selection, busy, error, connect, disconnect }
}
export type WalletSession = ReturnType<typeof useWallet>
