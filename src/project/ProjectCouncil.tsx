import { temple } from '@myaiworld/assets/branding'
import { lazy,Suspense,useEffect,useRef } from 'react'
import { Link,useLocation,useSearchParams } from 'react-router-dom'
import {
Blocks,BookOpen,ChevronDown,ChevronRight,CircleDollarSign,FileCheck2,
Globe2,History,Landmark,Layers,LockKeyhole,Map,MessagesSquare,RadioTower,
Receipt,ScrollText,ShieldCheck,Users,Vote,Wallet,
} from 'lucide-react'
import type { Copy,Locale } from '@/shared/i18n'
import { GuideHeading,GuideSearch,PreviewTitle } from '@/shared/PreviewGuide'
import { topics } from '@/shared/projectTopics'
import { liveProject } from '@/project/session/liveProject'
import { ProjectLoading } from './ui/ProjectLoading'

const Dashboard = import.meta.env?.MODE === 'council' ? lazy(() => import('./Dashboard')) : null
// Section numbers are public bookmarks, independent of the navbar order.
const order = [0, 4, 3, 2, 1, 5] as const
type Section = typeof order[number]
type Props = { t: Copy; section: Section }
const related = [[4, 3, 2], [2, 3, 0], [1, 5, 3], [1, 2, 0], [0, 3, 5], [2, 1, 0]] as const
const icons = [
  [Globe2, Blocks, RadioTower], [History, Users, ShieldCheck], [ScrollText, Vote, FileCheck2],
  [Wallet, Receipt, LockKeyhole], [Users, Layers, Map], [BookOpen, MessagesSquare, FileCheck2],
] as const
const sections = [Globe2, Landmark, ScrollText, CircleDollarSign, Map, MessagesSquare] as const

export function projectSection(params: URLSearchParams) {
  return order.find(id => String(id) === params.get('section')) ?? 0
}

function path(id: Section, params: URLSearchParams) {
  const next = new URLSearchParams()
  if (id) next.set('section', String(id))
  if (liveProject) {
    for (const key of ['world', 'at']) {
      if (params.has(key)) next.set(key, params.get(key)!)
    }
  }
  return next.size ? '/project?' + next : '/project'
}

export function ProjectNav({ t, section }: Props) {
  const [params] = useSearchParams()
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    const rail = nav.current!
    const current = rail.querySelector<HTMLElement>('[aria-current]')!
    const reveal = () => {
      const x = current.offsetLeft - (rail.clientWidth - current.offsetWidth) / 2
      rail.scrollLeft = x
    }
    const observer = new ResizeObserver(reveal)
    observer.observe(rail)
    observer.observe(current)
    return () => observer.disconnect()
  }, [section, t])
  return (
    <nav ref={nav} className="council-tabs" aria-label={t.sections}>
      {order.map(id => (
        <Link key={id} to={path(id, params)} aria-current={id === section ? 'page' : undefined}>
          {t.project.sections[id][0]}
        </Link>
      ))}
    </nav>
  )
}

export function ProjectCouncil({
  t, section, locale, onManagement, chainSlot, walletSlot,
}: Props & { locale: Locale; chainSlot?: HTMLElement | null; walletSlot?: HTMLElement | null; onManagement: (enabled: boolean) => void }) {
  const [params, setParams] = useSearchParams()
  const [title, notice] = t.project.sections[section]
  const location = useLocation()
  const initialKey = useRef(location.key)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [section])
  if (liveProject && Dashboard) return (
    <Suspense fallback={<ProjectLoading label={t.loading} />}>
      <Dashboard chainSlot={chainSlot} walletSlot={walletSlot} onManagement={onManagement} t={t} locale={locale} section={section} />
    </Suspense>
  )
  const group = topics[locale][section]
  const item = params.get('item') ?? '0'
  return (
    <section className="wrap static-preview" data-interacted={initialKey.current !== location.key || undefined} aria-labelledby="chapter">
      <PreviewTitle title={title} notice={notice} art={temple} t={t} />
      <div className="preview-columns">
        <div className="ledger">
          <GuideHeading locale={locale} responses={section === 5} />
          <GuideSearch key={`${location.key}-${locale}`} t={t} locale={locale} section={section} hall="project" />
          <div className="entries" key={section}>
            {group.map(([label, rule], i) => {
              const Icon = icons[section][i]!
              const open = item === String(i)
              const id = 'topic-' + i
              return (
                <div className="entry" key={id}>
                  <button type="button" aria-expanded={open} aria-controls={id} onClick={() => {
                    const next = new URLSearchParams(params)
                    next.set('item', open ? 'none' : String(i))
                    setParams(next)
                  }}>
                    <Icon aria-hidden="true" size={21} />
                    {label}
                    <ChevronDown aria-hidden="true" size={18} />
                  </button>
                  <p id={id} hidden={!open}>{rule}</p>
                </div>
              )
            })}
          </div>
        </div>
        <aside className="crosslinks" aria-labelledby="related">
          <h2 id="related">{t.project.related}</h2>
          {related[section].map(id => {
            const Icon = sections[id]
            return (
              <Link key={id} to={path(id, params)}>
                <Icon aria-hidden="true" size={19} />
                {t.project.sections[id][0]}
                <ChevronRight aria-hidden="true" size={17} />
              </Link>
            )
          })}
        </aside>
      </div>
    </section>
  )
}
