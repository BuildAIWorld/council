import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import { Observation } from '../land/LandView'
import type { View } from '../session/view'
import { coordinate, rankedOrigins } from './data'
import type { mount, Plot } from './charts'

function OriginChart(props: Plot) {
  const host = useRef<HTMLDivElement>(null)
  const [chart, setChart] = useState<ReturnType<typeof mount>>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (failed) return
    let disposed = false
    let instance: ReturnType<typeof mount> | undefined
    import('./charts')
      .then(({ mount }) => {
        if (!disposed && host.current) {
          instance = mount(host.current)
          setChart(instance)
        }
      })
      .catch(() => {
        if (!disposed) setFailed(true)
      })
    return () => {
      disposed = true
      instance?.close()
    }
  }, [failed])
  useEffect(() => {
    if (!failed) {
      try {
        chart?.update(props)
      } catch {
        setFailed(true)
      }
    }
  }, [chart, props, failed])
  if (failed)
    return (
      <div className="origin-list">
        {(props.ranked ? props.points : props.points.toSorted((a, b) => a.index - b.index)).map(
          (p) => (
            <button
              type="button"
              key={p.index}
              aria-pressed={p.index === props.selected}
              onClick={() => props.pick(p.index)}
            >
              #{p.id} ({coordinate(p)}) · {p.residents}
            </button>
          ),
        )}
      </div>
    )
  return (
    <div
      ref={host}
      className="origin-plot"
      data-coordinates={!props.ranked || undefined}
      aria-hidden="true"
      style={props.ranked ? { minHeight: props.points.length * 21 + 10 } : undefined}
    />
  )
}

export function Origins({ view }: { view: View }) {
  const { s, l } = view
  const [ranked, setRanked] = useState(false)
  const [choice, setChoice] = useState<{ index: number; point: string }>()
  const points = rankedOrigins(s.origins)
  const selected =
    points.find((p) => p.index === choice?.index && coordinate(p) === choice.point) ?? points[0]
  const pick = (index: number) => setChoice({ index, point: coordinate(s.origins[index]!) })
  return (
    <article className="origin-panel">
      <div className="board-heading">
        <h2>
          <MapPin size={18} />
          {l('originMap')}
        </h2>
        <div className="plot-tabs">
          {(['byPosition', 'byResidents'] as const).map((key, i) => (
            <button
              type="button"
              key={key}
              aria-pressed={ranked === !!i}
              onClick={() => setRanked(!!i)}
            >
              {l(key)}
            </button>
          ))}
        </div>
      </div>
      {selected ? (
        <div className="origin-content">
          <OriginChart
            points={points}
            selected={selected.index}
            ranked={ranked}
            label={l('people')}
            pick={pick}
          />
          <div className="station">
            <label>
              {l('origin')}
              <select value={selected.index} onChange={(e) => pick(Number(e.target.value))}>
                {(ranked ? points : [...points].sort((a, b) => a.index - b.index)).map((p) => (
                  <option key={p.index} value={p.index}>
                    #{p.id} ({coordinate(p)}) · {p.residents}
                  </option>
                ))}
              </select>
            </label>
            <div className="station-count" aria-live="polite">
              {l('people')}
              <strong>{selected.residents.toLocaleString(view.locale)}</strong>
            </div>
            <Observation view={view} x={selected.x} z={selected.z} />
          </div>
        </div>
      ) : (
        <p>{l('empty')}</p>
      )}
    </article>
  )
}
