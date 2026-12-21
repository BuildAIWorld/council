function local(hostname: string) {
  return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '[::1]'
}

// Only a local preview may target the separate Web development server.
export function gameAddress(configured: string | undefined, host = '') {
  const target = configured?.trim() || (local(host) ? 'http://127.0.0.1:5175/' : '')
  if (!URL.canParse(target)) return
  const url = new URL(target)
  if (url.username || url.password) return
  if (local(url.hostname)) {
    if (local(host) && (url.protocol === 'http:' || url.protocol === 'https:')) return url.href
  } else if (url.protocol === 'https:') return url.href
}
