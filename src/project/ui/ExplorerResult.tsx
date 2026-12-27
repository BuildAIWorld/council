import { Fragment } from 'react'
import { nested, type ExplorerValue } from '@myaiworld/vara/council'
import type { Locale } from '@/shared/i18n'
import { copy } from '../explorer/explorerCopy'
import { resultName } from '../explorer/explorerResults'
type ResultProps = {
  value: ExplorerValue
  names?: string
  locale: Locale
  empty: string
  rows?: boolean
}
export function ExplorerResult({ value, names, locale, empty, rows }: ResultProps) {
  if (value === null || (Array.isArray(value) && !value.length)) return <span>{empty}</span>
  if (!Array.isArray(value))
    return <bdi>{typeof value === 'boolean' ? copy(locale)(value ? 'yes' : 'no') : value}</bdi>
  if (rows)
    return (
      <ol>
        {value.map((item, i) => (
          <li key={i}>
            <ExplorerResult value={item} names={names} locale={locale} empty={empty} />
          </li>
        ))}
      </ol>
    )
  const keys = names?.split(' ')
  return (
    <dl>
      {value.map((item, i) => {
        const name = keys?.[i]
        const many = name && ['inbox', 'orders', 'people', 'ballots', 'payments'].includes(name)
        return (
          <Fragment key={i}>
            <dt>{name ? resultName(locale, name) : `#${i + 1}`}</dt>
            <dd>
              <ExplorerResult
                value={item}
                names={name ? nested[name] : undefined}
                rows={!!many}
                locale={locale}
                empty={empty}
              />
            </dd>
          </Fragment>
        )
      })}
    </dl>
  )
}
