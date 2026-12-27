import type { ReactNode } from 'react'
export function Field({
  name,
  title,
  children,
  help,
  error,
}: {
  name: string
  title: string
  children: ReactNode
  help?: ReactNode
  error?: string
}) {
  return (
    <div className="field">
      <label htmlFor={'field-' + name}>{title}</label>
      {children}
      <small id={'hint-' + name}>{help}</small>
      {error && (
        <span role="alert" id={'error-' + name}>
          {error}
        </span>
      )}
    </div>
  )
}
