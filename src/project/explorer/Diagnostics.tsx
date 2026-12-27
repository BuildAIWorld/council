import { lazy, Suspense, useState } from 'react'
import { Braces, ChevronDown } from 'lucide-react'
import type { Locale } from '@/shared/i18n'
import type { View } from '../session/view'
import { copy } from './explorerCopy'

const Explorer = lazy(() =>
  import('./ContractExplorer').then((module) => ({ default: module.ContractExplorer })),
)
export function Diagnostics(props: { view: View; locale: Locale; section: number }) {
  const [open, setOpen] = useState(props.view.params.has('program'))
  const { view, locale } = props
  return (
    <div className="diagnostics">
      <button
        className="disclosure"
        aria-expanded={open}
        aria-controls="catalog"
        onClick={() => setOpen(!open)}
      >
        <Braces size={19} />
        {copy(locale)('title')}
        <small>{view.client.catalog?.length}</small>
        <ChevronDown size={17} />
      </button>
      <div id="catalog" hidden={!open}>
        {open && (
          <Suspense fallback={<span role="status">…</span>}>
            <Explorer {...props} />
          </Suspense>
        )}
      </div>
    </div>
  )
}
