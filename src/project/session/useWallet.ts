import { useEffect, useRef, useState } from 'react'
import type { CouncilClient, Login } from '@myaiworld/vara/council'

// Reject late extension callbacks after a disconnect, provider change or new account list.
export function useWallet(client: CouncilClient | null) {
  const [accounts, setAccounts] = useState<string[]>([])
  const [address, setAddress] = useState('')
  const [login, setLogin] = useState<Login>()
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const generation = useRef(0)
  const credentials = useRef(0)
  function clear() {
    generation.current++
    credentials.current++
    setLogin(undefined)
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
      client?.logout()
    }
  }, [client])
  useEffect(() => {
    if (!login) return
    const timer = setTimeout(disconnect, Math.max(0, login.expires - Date.now()))
    return () => clearTimeout(timer)
  }, [login, client])

  async function connect(name: string) {
    if (!client || busy) return
    clear()
    const run = generation.current
    setBusy(true)
    try {
      await client.connect(name, (list) => {
        if (run !== generation.current) return
        credentials.current++
        setLogin(undefined)
        setAccounts(list)
        setAddress(list[0] ?? '')
        setError(!list.length)
        setBusy(false)
      })
    } catch {
      if (run === generation.current) setError(true)
    } finally {
      if (run === generation.current) setBusy(false)
    }
  }
  async function authenticate() {
    if (!client || busy || !address) return
    const run = ++credentials.current
    setBusy(true)
    setError(false)
    try {
      const next = await client.login(address)
      if (run === credentials.current) setLogin(next)
    } catch {
      if (run === credentials.current) setError(true)
    } finally {
      if (run === credentials.current) setBusy(false)
    }
  }
  return { accounts, address, setAddress, login, busy, error, connect, authenticate, disconnect }
}
export type WalletSession = ReturnType<typeof useWallet>
