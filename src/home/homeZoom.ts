// Keep browser gestures and shortcuts available again as soon as a hall replaces the scene.
export function restrictHomeZoom() {
  const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
  const original = viewport?.content
  if (viewport) viewport.content += ', maximum-scale=1, user-scalable=no'

  const events = new AbortController()
  const options = { capture: true, passive: false, signal: events.signal }
  const cancel = (event: Event) => {
    if (event.cancelable) event.preventDefault()
  }
  const pinch = (event: TouchEvent) => {
    if (event.touches.length > 1) cancel(event)
  }
  document.addEventListener('touchstart', pinch, options)
  document.addEventListener('touchmove', pinch, options)
  document.addEventListener('gesturestart', cancel, options)
  document.addEventListener('gesturechange', cancel, options)
  document.addEventListener('dblclick', cancel, options)
  document.addEventListener('wheel', (event) => {
    if (event.ctrlKey || event.metaKey) cancel(event)
  }, options)
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && ['+', '=', '-', '_', '0'].includes(event.key)) {
      cancel(event)
    }
  }, options)

  return () => {
    events.abort()
    if (viewport && original !== undefined) viewport.content = original
  }
}
