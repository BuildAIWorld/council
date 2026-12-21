import { useEffect, useRef, useState } from 'react'
import { Pause, Play, SkipForward } from 'lucide-react'
import type { Copy } from './i18n'

const emblem = new URL('./logo.svg?inline', import.meta.url).href
const desktop = new URL('./scene.webp', import.meta.url).href
const phone = new URL('./portrait.webp', import.meta.url).href
const tablet = new URL('./tablet.webp', import.meta.url).href
const wide = new URL('./wide.webp', import.meta.url).href

const motionQuery = '(prefers-reduced-motion: reduce)'
const approachMs = 3000
const maxWaitMs = 3000
type SceneState = 'poster' | 'loading' | 'preparing' | 'active' | 'fallback'
type Stage = ReturnType<typeof import('./stage').createStage>
export type Entry = 'approach' | 'arrive' | 'ready'
type Props = { t: Copy; opening: boolean; reveal: (phase: Entry) => void }

export function HeroBackground({ t, opening, reveal }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [startWithFlight] = useState(opening)
  const [paused, setPaused] = useState(
    () => typeof window !== 'undefined' && matchMedia(motionQuery).matches,
  )
  const [state, setState] = useState<SceneState>(opening ? 'loading' : 'poster')
  const skip = useRef<() => void>(() => {})
  const running = useRef(false)
  const wake = useRef<() => void>(() => {})

  useEffect(() => {
    const canvas = ref.current!
    const hero = canvas.closest('section')!
    const motion = matchMedia(motionQuery)
    const preference = () => setPaused(motion.matches)
    let stage: Stage | undefined
    let closed = false,
      loading = false,
      visible = false,
      frame = 0,
      previous = 0,
      progress = startWithFlight ? 0 : 1
    let drag: { id: number; x: number; y: number; at: number; radius: number } | undefined
    const allowed = () => running.current && visible && !document.hidden && !closed

    function settle() {
      if (progress === 1) return
      progress = 1
      stage?.render(0)
      reveal('ready')
    }
    skip.current = settle
    function shortcut(event: KeyboardEvent) {
      if (event.key === 'Tab' || event.key === 'Escape') settle()
    }
    const readyBy = performance.now() + maxWaitMs
    const deadline = window.setTimeout(() => {
      if (!stage) settle()
    }, maxWaitMs)

    function tick(now: number) {
      if (!allowed() || !stage) return
      const elapsed = previous ? now - previous : 0
      if (!previous || elapsed >= 32) {
        const approaching = progress < 1
        progress = Math.min(1, progress + elapsed / approachMs)
        stage.render(Math.min(0.1, elapsed / 1000), progress)
        if (approaching && progress === 1) reveal('arrive')
        previous = now
      }
      frame = requestAnimationFrame(tick)
    }
    function release(event?: PointerEvent) {
      if (drag && event && event.pointerId !== drag.id) return
      if (drag) {
        const { id, at } = drag
        drag = undefined
        stage?.turn.release(event?.type === 'pointerup' && event.timeStamp - at < 110)
        if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
      }
      canvas.style.cursor = ''
      stage?.aim.set(0, 0)
    }
    function fallback() {
      cancelAnimationFrame(frame)
      release()
      stage?.dispose()
      stage = undefined
      closed = true
      settle()
      setState('fallback')
    }
    async function loadScene() {
      loading = true
      let pending: Stage | undefined
      try {
        const { createStage } = await import('./stage')
        if (!allowed()) return
        setState('preparing')
        // Give the page a paint opportunity before constructing the instance buffers.
        await new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))
        if (!allowed()) return
        pending = createStage(canvas)
        await pending.prepare()
        if (!allowed()) return
        pending.resize()
        pending.render(0, progress)
        if (closed) return
        stage = pending
        pending = undefined
        if (performance.now() >= readyBy) settle()
        clearTimeout(deadline)
        setState('active')
        sync()
      } catch (error) {
        if (!closed) {
          console.warn('3D scene unavailable', error)
          fallback()
        }
      } finally {
        pending?.dispose()
        loading = false
      }
    }
    function sync() {
      cancelAnimationFrame(frame)
      previous = 0
      if (!allowed()) {
        release()
        if (!running.current) {
          stage?.rebound.reset()
          settle()
        }
        return
      }
      if (stage) frame = requestAnimationFrame(tick)
      else if (!loading) void loadScene()
    }

    function move(event: PointerEvent) {
      if (!stage || !allowed() || !event.isPrimary || (drag && event.pointerId !== drag.id)) return
      const rect = canvas.getBoundingClientRect()
      const x = (event.clientX - rect.left) / rect.width - 0.5
      const y = (event.clientY - rect.top) / rect.height - 0.5
      stage.aim.set(x * 2, -y * 2)
      const radius = stage.hitRadius(x, y) * rect.height
      if (event.type === 'pointerdown' && event.button === 0) {
        if (radius) stage.turn.grab()
        canvas.setPointerCapture(event.pointerId)
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp, radius }
      } else if (drag) {
        const dx = event.clientX - drag.x
        const dy = event.clientY - drag.y
        if (drag.radius) {
          stage.turn.drag(dx / drag.radius, dy / drag.radius, (event.timeStamp - drag.at) / 1000)
        } else if (fits() && !motion.matches) {
          stage.rebound.push(dy / rect.height)
        }
        drag.x = event.clientX
        drag.y = event.clientY
        drag.at = event.timeStamp
      }
      canvas.style.cursor = drag?.radius ? 'grabbing' : radius ? 'grab' : 'default'
    }
    function fits() {
      return hero.offsetHeight <= window.innerHeight + 1
    }
    function fitViewport() {
      hero.toggleAttribute('data-fit', fits())
    }
    function wheel(event: WheelEvent) {
      if (event.defaultPrevented || !fits() || !event.deltaY) return
      event.preventDefault()
      if (!stage || !allowed() || motion.matches || drag) return
      const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1
      stage.rebound.push(-event.deltaY * units / window.innerHeight)
    }
    function preventRubberBand(event: TouchEvent) {
      if (event.touches.length === 1 && event.cancelable && fits()) event.preventDefault()
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting
      sync()
    })
    const resize = new ResizeObserver(() => {
      release()
      fitViewport()
      stage?.resize()
      stage?.render(0, progress)
    })
    observer.observe(canvas)
    resize.observe(canvas)
    wake.current = sync
    const events = new AbortController()
    const { signal } = events
    window.addEventListener('resize', fitViewport, { signal })
    document.addEventListener('visibilitychange', sync, { signal })
    document.addEventListener('keydown', shortcut, { signal })
    motion.addEventListener('change', preference, { signal })
    hero.addEventListener('wheel', wheel, { signal, passive: false })
    hero.addEventListener('touchmove', preventRubberBand, { signal, passive: false })
    canvas.addEventListener('webglcontextlost', fallback, { signal })
    canvas.addEventListener('pointerdown', move, { signal })
    canvas.addEventListener('pointermove', move, { signal })
    for (const name of ['pointerup', 'pointerleave', 'pointercancel', 'lostpointercapture'] as const)
      canvas.addEventListener(name, release, { signal })
    return () => {
      closed = true
      clearTimeout(deadline)
      cancelAnimationFrame(frame)
      events.abort()
      resize.disconnect()
      observer.disconnect()
      release()
      stage?.dispose()
    }
  }, [reveal, startWithFlight])
  useEffect(() => {
    running.current = !paused
    wake.current()
  }, [paused])
  const Icon = paused ? Play : Pause
  const waiting = opening && state !== 'active' && state !== 'fallback'
  const poster = state !== 'active' && !waiting
  return (
    <>
      <div className="panorama" data-scene={state}>
        <div className="starlight" />
        {poster && (
          <picture>
            <source media="(max-aspect-ratio: 3/5)" srcSet={phone} />
            <source media="(max-aspect-ratio: 6/5)" srcSet={tablet} />
            <source media="(min-aspect-ratio: 2/1)" srcSet={wide} />
            <img src={desktop} alt="" />
          </picture>
        )}
        <canvas ref={ref} aria-hidden="true" />
      </div>
      {waiting && (
        <div className="beacon">
          <img src={emblem} alt="" width="88" height="88" />
          <span role="status">{state === 'preparing' ? t.preparing : t.loading}</span>
        </div>
      )}
      {opening && (
        <button type="button" className="skip" onClick={() => skip.current()}>
          {t.skip}
          <SkipForward size={16} aria-hidden="true" />
        </button>
      )}
      {state !== 'fallback' && (
        <button
          type="button"
          className="motion"
          onClick={() => setPaused(!paused)}
          title={paused ? t.play : t.pause}
          aria-label={paused ? t.play : t.pause}
        >
          <Icon size={18} fill="currentColor" />
        </button>
      )}
    </>
  )
}
