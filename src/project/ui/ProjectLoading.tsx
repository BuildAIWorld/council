import { Globe2 } from 'lucide-react'

export function ProjectLoading({ label }: { label: string }) {
  return (
    <div className="project-loading" role="status">
      <span className="loading-globe" aria-hidden="true">
        <Globe2 size={34} strokeWidth={1.6} />
      </span>
      {label}
    </div>
  )
}
