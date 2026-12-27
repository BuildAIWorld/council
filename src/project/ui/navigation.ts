import type { View } from '../session/view'

// Keep the reading position, but never carry a request to sign into another record.
export function position(view: View, fields: Record<string, string | number | null>) {
  const params = new URLSearchParams(view.params)
  for (const key of ['duties', 'action', 'role', 'program']) params.delete(key)
  for (const [key, value] of Object.entries(fields)) {
    if (value === null) params.delete(key)
    else params.set(key, String(value))
  }
  return '/project?' + params
}

export function recordNumber(text: string | null) {
  if (!text || !/^[1-9]\d*$/.test(text)) return
  const n = Number(text)
  if (Number.isSafeInteger(n)) return n
}
