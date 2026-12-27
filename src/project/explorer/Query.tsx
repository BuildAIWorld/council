import { ExplorerResult } from '../ui/ExplorerResult'
import { useRef, useState, type FormEvent } from 'react'
import { Search } from 'lucide-react'
import type {
  CouncilClient,
  ExplorerField,
  ExplorerMethod,
  ExplorerValue,
} from '@myaiworld/vara/council'
import { type Locale } from '@/shared/i18n'
import type { View } from '@/project/session/view'
import { copy, fieldName } from './explorerCopy'

type Props = { view: View; locale: Locale; section: number }
type Detail = Pick<Props, 'view' | 'locale'> & { row: ExplorerMethod }
function Input({ field, locale }: { field: ExplorerField; locale: Locale }) {
  const { name, type } = field
  const t = copy(locale)
  const { optional, input } = field
  const placeholder =
    input === 'account'
      ? '0x… (32 B)'
      : optional
        ? t('optional')
        : input === 'plots'
          ? '1, 2, 3'
          : input === 'route'
            ? 'WENS'
            : type
  return (
    <label
      className={input === 'account' || input === 'plots' || input === 'route' ? 'wide' : undefined}
    >
      {fieldName(locale, name)}
      {input === 'boolean' ? (
        <select name={name}>
          <option value="false">{t('no')}</option>
          <option value="true">{t('yes')}</option>
        </select>
      ) : input === 'office' ? (
        <select name={name}>
          <option value="1">1 · {t('tech')}</option>
          <option value="2">2 · G1</option>
        </select>
      ) : (
        <input
          name={name}
          required={!optional}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          defaultValue={field.initial}
          inputMode={field.numeric ? 'numeric' : 'text'}
          maxLength={field.maxLength}
        />
      )}
    </label>
  )
}

type Response = {
  native: number
  at: string
  client: CouncilClient
  value?: ExplorerValue
  error?: string
  busy?: boolean
}
export function Query({ view, locale, row }: Detail) {
  const t = copy(locale)
  const { client, s, l } = view
  const [response, setResponse] = useState<Response>()
  const request = useRef(0)
  const current = response && response.client === client ? response : undefined
  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const id = ++request.current
    const at = s.hash
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
    setResponse({ at, native: s.native, client, busy: true })
    try {
      if (!client.inspect) throw Error('EXPLORER_UNAVAILABLE')
      const value = await client.inspect(at, row.id, values)
      if (request.current === id) setResponse({ at, native: s.native, client, value })
    } catch (error) {
      const invalid = error instanceof Error && error.message.match(/^EXPLORER_INPUT:(\w+)$/)?.[1]
      if (request.current === id)
        setResponse({ at, native: s.native, client, error: invalid || 'failed' })
    }
  }
  return (
    <>
      {row.hint === 'projection' && <p>{t('projection')}</p>}
      {row.hint === 'conversation' && <p>{t('conversation')}</p>}
      <form
        onSubmit={run}
        onChange={() => {
          request.current++
          setResponse(undefined)
        }}
      >
        {row.fields.map((field) => (
          <Input key={field.name} field={field} locale={locale} />
        ))}
        <button type="submit" disabled={current?.busy}>
          <Search size={16} aria-hidden />
          {t(current?.busy ? 'busy' : 'run')}
        </button>
      </form>
      <div aria-live="polite" aria-busy={!!current?.busy}>
        {current?.error && (
          <p role="alert">
            {current.error === 'failed'
              ? t('failed')
              : `${t('invalid')}: ${fieldName(locale, current.error)}`}
          </p>
        )}
        {current?.value !== undefined && (
          <div className="cx-result">
            <h3>
              {t('result')} · #{current.native} {current.at !== s.hash && `· ${l('archived')}`}
            </h3>
            <code>{current.at}</code>
            {row.wideAmounts && <small>{t('units')} · 10¹² = 1 TVARA</small>}
            <ExplorerResult
              value={current.value}
              names={row.columns}
              rows={row.list}
              locale={locale}
              empty={l('empty')}
            />
          </div>
        )}
      </div>
    </>
  )
}
