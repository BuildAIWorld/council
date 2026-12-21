import { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { languages, messages, preference, resolveLocale, type Preference } from './i18n'

const key = 'myaiworld.language'

function initialChoice(): Preference {
  try {
    return preference(window.localStorage.getItem(key))
  } catch {
    return 'auto'
  }
}

function browserLanguages() {
  if (typeof window === 'undefined') return []
  return navigator.languages?.length ? navigator.languages : [navigator.language]
}

export function useLanguage() {
  const [choice, setChoice] = useState(initialChoice)
  const [tags, setTags] = useState(browserLanguages)
  const locale = resolveLocale(choice, tags)
  const t = messages[locale]

  useEffect(() => {
    const sync = () => setTags(browserLanguages())
    window.addEventListener('languagechange', sync)
    return () => window.removeEventListener('languagechange', sync)
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = t.title + ' · My AI World'
  }, [locale, t])

  function change(value: string) {
    const next = preference(value)
    setChoice(next)
    try {
      if (next === 'auto') localStorage.removeItem(key)
      else localStorage.setItem(key, next)
    } catch {
      // Keep the current selection even when storage is blocked.
    }
  }
  return { choice, locale, t, change }
}

export function Language({ choice, locale, t, change }: ReturnType<typeof useLanguage>) {
  const [flag, name] = languages[locale]
  return (
    <label className="language" title={t.language}>
      <span aria-hidden="true" className="text-lg">
        {flag}
      </span>
      <span aria-hidden="true">{name}</span>
      <ChevronDown size={15} aria-hidden="true" />
      <select
        aria-label={t.language}
        value={choice}
        onChange={event => change(event.target.value)}
      >
        <option value="auto">{t.auto}</option>
        {Object.entries(languages).map(([id, [icon, label]]) => (
          <option key={id} value={id} lang={id}>
            {icon} {label}
          </option>
        ))}
      </select>
    </label>
  )
}
