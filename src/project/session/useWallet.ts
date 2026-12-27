import { useEffect, useRef, useState } from 'react'
import type { CouncilClient, Login } from '@myaiworld/vara/council'

// Reject late extension callbacks after a disconnect, provider change or new account list.
export function useWallet(client: CouncilClient | null) {
  const [accounts, setAccounts] = useState<string[]>([])
  const [address, setAddress] = useState('')
  const [provider, setProvider] = useState('')
  const [login, setLogin] = useState<Login>()
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const generation = useRef(0)
  const credentials = useRef(0)
  function clear() {
    generation.current++
    credentials.current++
    setLogin(undefined)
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
      credentials.current++
      client?.logout()
    }
  }, [client])
  useEffect(() => {
    if (!login) return
    const timer = setTimeout(disconnect, Math.max(0, login.expires - Date.now()))
    return () => clearTimeout(timer)
  }, [login, client])

  async function connect(name: string, preferred = '') {
    if (!client || busy) return
    clear()
    const run = generation.current
    setBusy(true)
    try {
      await client.connect(name, (list) => {
        if (run !== generation.current) return
        credentials.current++
        setLogin(undefined)
        setProvider(name)
        setAccounts(list)
        setAddress((current) =>
          list.includes(current) ? current : list.includes(preferred) ? preferred : (list[0] ?? ''),
        )
        setError(!list.length)
        setBusy(false)
      })
    } catch {
      if (run === generation.current) setError(true)
    } finally {
      if (run === generation.current) setBusy(false)
    }
  }
  function choose(next: string) {
    if (busy || !accounts.includes(next) || next === address) return
    // SDK logout also releases the extension subscription.
    if (login) {
      disconnect()
      void connect(provider, next)
    } else {
      credentials.current++
      setAddress(next)
      setError(false)
    }
  }
  async function authenticate() {
    if (!client || busy || !address || login) return
    const run = ++credentials.current
    setBusy(true)
    setError(false)
    try {
      const next = await client.login(address)
      if (run !== credentials.current) return
      if (next.expires > Date.now()) {
        setLogin(next)
        return true
      }
      disconnect()
    } catch {
      if (run === credentials.current) setError(true)
    } finally {
      if (run === credentials.current) setBusy(false)
    }
  }
  return {
    accounts,
    address,
    provider,
    choose,
    login,
    busy,
    error,
    connect,
    authenticate,
    disconnect,
  }
}
export type WalletSession = ReturnType<typeof useWallet>
