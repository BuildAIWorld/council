import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import type { Action } from '@myaiworld/vara/council'
import type { View } from '../session/view'
import { position } from '../ui/navigation'
import { groupFor } from './tasks'
import { managed } from './managementCopy'

export function Actions({
  view,
  items,
  fields = {},
}: {
  view: View
  items: Action[]
  fields?: Record<string, string | number>
}) {
  const { l, m, permissions, writable } = view
  if (!writable || !m || !items.length || view.params.has('duties')) return null
  const allowed = items.filter((a) => {
    const category = groupFor(a)
    if (!category) return false
    if (permissions) return permissions.actions.includes(a)
    if (category === 'control') return view.s.finance?.policy
    return view.s.governance && !view.s.governance.missing.length
  })
  if (!allowed.length) return null
  return (
    <nav className="task-actions" aria-label={l('quickActions')}>
      {!permissions && <small>{l('conditions')}</small>}
      {allowed.map((action) => (
        <Link key={action} to={position(view, { ...fields, duties: 1, action })}>
          {managed(action) ? m(action) : l(action)}
          <ChevronRight aria-hidden size={15} />
        </Link>
      ))}
    </nav>
  )
}
