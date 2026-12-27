import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import type { View } from '../session/view'
import type { Label } from '../dashboardCopy'

export type Section = readonly [string, Label, LucideIcon]
export function Sections({
  view,
  section,
  current,
  items,
}: {
  view: View
  section: number
  current: string
  items: readonly Section[]
}) {
  return (
    <nav className="subnav" aria-label={view.l('sections')}>
      {items.map(([key, name, Icon]) => (
        <Link
          key={key}
          to={view.link(section, { tab: key })}
          aria-current={current === key ? 'page' : undefined}
        >
          <Icon size={17} aria-hidden />
          {view.l(name)}
        </Link>
      ))}
    </nav>
  )
}
