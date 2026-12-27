import { ArrowRight,FileText,MessageSquareText,PackageCheck,Unplug } from 'lucide-react'
import { Link,NavLink,useLocation,useSearchParams } from 'react-router-dom'
import type { Copy,Locale } from '@/shared/i18n'
import { forumTopic,GuideHeading,GuideSearch,PreviewTitle } from '@/shared/PreviewGuide'

const stages = [FileText, MessageSquareText, PackageCheck] as const

type Props = {
  t: Copy
  locale: Locale
  halls: readonly { path: string; key: 'forum' | 'project'; art: string }[]
}

export function Forum({ t, locale, halls }: Props) {
  const { name, description, sections } = t.forum
  const [params] = useSearchParams()
  const location = useLocation()
  const section = ([0, 1, 2] as const).find((id) => String(id) === params.get('section')) ?? 0
  const [stage, notice] = sections[section]
  const [title, rule] = forumTopic(locale, section)
  return (
    <section className="wrap static-preview" aria-labelledby="chapter">
      <nav aria-label={t.navigation} className="hall-links">
        {halls.map(({ path, key }) => (
          <NavLink key={key} to={path}>
            {t[key].name}
          </NavLink>
        ))}
      </nav>
      <PreviewTitle title={name} notice={description} art={halls[0]!.art} t={t} />
      <nav className="forum-stages" aria-label={t.sections}>
        {sections.map(([label], i) => {
          const Icon = stages[i]!
          return (
            <Link
              key={i}
              to={i ? '?section=' + i : '/forum'}
              aria-current={i === section ? 'page' : undefined}
            >
              <Icon size={21} aria-hidden="true" />
              {label}
              <span aria-hidden="true">0{i + 1}</span>
            </Link>
          )
        })}
      </nav>
      <div className="preview-columns">
        <div className="ledger">
          <GuideHeading locale={locale} responses />
          <GuideSearch
            key={`${location.key}-${locale}`}
            t={t}
            locale={locale}
            section={section}
            hall="forum"
          />
          <div aria-live="polite" className="forum-evidence">
            <h3>{title}</h3>
            <p>{rule}</p>
            <Link to={`/project?section=5&item=${section}`}>
              {t.project.sections[5][0]}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <aside className="forum-status" aria-live="polite">
          <Unplug aria-hidden="true" />
          <h2>{stage}</h2>
          <p>{notice}</p>
        </aside>
      </div>
    </section>
  )
}
