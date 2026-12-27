import { createCouncilClient } from '@myaiworld/vara/council'
import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { World } from '@myaiworld/vara/council'
import { selection, target as configured } from './liveProject'
type Target = NonNullable<typeof configured>
async function connect() {
  if (import.meta.env.MODE !== 'council') throw Error('LOCAL_ONLY')
  return createCouncilClient(selection)
}

const refreshInterval = 12_000

export function useSnapshot(target: Target, at: string | null) {
  const [auto, setAuto] = useState(true)
  const connection = useRef<Awaited<ReturnType<typeof connect>> | null>(null)
  const lastVerified = useRef<typeof connection.current>(null)
  const [epoch, setEpoch] = useState(0)
  useEffect(
    () => () => {
      connection.current?.close()
      connection.current = null
    },
    [],
  )
  const query = useQuery<World>({
    queryKey: [
      'snapshot',
      target.genesis,
      target.first,
      target.world,
      target.registry,
      target.abi,
      at,
    ],
    queryFn: async ({ signal }) => {
      let client = connection.current
      const stopped = AbortSignal.any([signal, AbortSignal.timeout(refreshInterval)])
      const read = async () => {
        client ??= await connect()
        if (stopped.aborted) {
          client.close()
          throw Error('CLOSED')
        }
        connection.current = client
        return client.snapshot(at ?? undefined)
      }
      // An interrupted WebSocket handshake may leave the SDK promise pending.
      const interrupted = new Promise<never>((_, reject) => {
        if (stopped.aborted) reject(stopped.reason)
        else stopped.addEventListener('abort', () => reject(stopped.reason), { once: true })
      })
      try {
        const snapshot = await Promise.race([read(), interrupted])
        lastVerified.current = connection.current
        return snapshot
      } catch (e) {
        if (client && client === connection.current && !signal.aborted) {
          client.close()
          connection.current = null
          setEpoch((n) => n + 1)
        }
        throw e
      }
    },
    refetchInterval: auto && at === null ? refreshInterval : false,
    retry: at === null ? 1 : false,
    retryDelay: 1800,
    refetchOnWindowFocus: auto && at === null,
    refetchOnReconnect: auto && at === null,
  })
  return {
    query,
    auto,
    setAuto,
    client: connection.current,
    lastVerified: lastVerified.current,
    epoch,
  }
}
