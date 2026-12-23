import { useEffect, useState } from 'react'
import { ChevronsRight, Landmark, MessagesSquare, Unplug, Wallet } from 'lucide-react'
import { Link, NavLink, Route, Routes, useMatch, useSearchParams } from 'react-router-dom'
import { liveProject } from './liveProject'
import { ProjectCouncil, ProjectNav, projectSection } from './ProjectCouncil'
import { Button } from './button'
import { HeroBackground, type Entry } from './HeroBackground'
import { gameAddress, publicAddress } from './gameAddress'
import { restrictHomeZoom } from './homeZoom'
import { Language, useLanguage } from './Language'
import type { Copy } from './i18n'

const emblem = new URL('./logo.svg?inline', import.meta.url).href
const gameEmblem = new URL('./game-emblem.svg', import.meta.url).href
const wordmark = new URL('./wordmark.svg', import.meta.url).href

const brand = 'My AI World Council'
const halls = [
  { path: '/forum', key: 'forum', icon: MessagesSquare, art: new URL('./quill.svg', import.meta.url).href },
  { path: '/project', key: 'project', icon: Landmark, art: new URL('./temple.svg', import.meta.url).href },
] as const

function Home({ t, first }: { t: Copy; first: boolean }) {
  useEffect(restrictHomeZoom, [])
  const [entry, setEntry] = useState<Entry>(() =>
    first && typeof window !== 'undefined' && !matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'approach'
      : 'ready',
  )
  const game = gameAddress(
    liveProject ? 'http://127.0.0.1:4177/#/vara' : import.meta.env?.VITE_GAME_URL,
    globalThis.location?.hostname,
  )
  return (
    <section className="hero" data-entry={entry}>
      <HeroBackground t={t} opening={entry === 'approach'} reveal={setEntry} />
      <div className="invitation" inert={entry === 'approach'}>
        <div className="caption">
          <h1>{t.title}</h1>
          <p>{t.tagline}</p>
        </div>
        {game ? (
          <a className="play-game" href={game} target="_blank" rel="noopener noreferrer">
            <img className="game-emblem" src={gameEmblem} alt="" draggable={false} />
            <span>{import.meta.env?.VITE_GAME_PREVIEW === 'true' ? t.preview : t.game}</span>
            <ChevronsRight aria-hidden="true" size={22} strokeWidth={2.6} />
          </a>
        ) : (
          <span className="play-game" aria-disabled="true">{t.gameUnavailable}</span>
        )}
        <div className="portals">
          {halls.map(({ key, icon: Icon, path, art }) => (
            <Button key={key} asChild variant={key === 'forum' ? 'outline' : 'default'}>
              <Link to={path} title={t[key].description}>
                <img className="arcana" src={art} alt="" />
                <Icon aria-hidden="true" size={20} />
                <span>{t[key].enter}</span>
              </Link>
            </Button>
          ))}
        </div>
      </div>
    </section>
  )
}

function Forum({ t }: { t: Copy }) {
  const hall = halls[0]
  const { name, sections } = t[hall.key]
  const [params] = useSearchParams()
  const selected = sections.find((_, i) => String(i) === params.get('section')) ?? sections[0]
  return (
    <section className="wrap detail">
      <nav aria-label={t.navigation} className="hall-links">
        {halls.map(({ path, key }) => (
          <NavLink key={key} to={path}>
            {t[key].name}
          </NavLink>
        ))}
      </nav>
      <h1>{name}</h1>
      <p>{t[hall.key].description}</p>
      <div className="panel">
        <nav
          aria-label={t.sections}
          className="flex flex-wrap gap-2 border-b border-stone-200 pb-5"
        >
          {sections.map(([name], i) => (
            <Link
              key={name}
              to={i ? '?section=' + i : hall.path}
              aria-current={name === selected[0] ? 'page' : undefined}
              className="rounded-lg px-4 py-2 text-sm hover:bg-stone-100 aria-[current]:bg-primary aria-[current]:text-white"
            >
              {name}
            </Link>
          ))}
        </nav>
        <div aria-live="polite" className="mx-auto max-w-lg py-16 text-center">
          <Unplug className="mx-auto mb-4 text-primary" />
          <h2>{selected[0]}</h2>
          <p className="mt-4">{selected[1]}</p>
        </div>
      </div>
    </section>
  )
}

export function App() {
  const home = useMatch('/') !== null
  const project = useMatch('/project') !== null
  const [params, setParams] = useSearchParams()
  const section = projectSection(params)
  const [firstHome, setFirstHome] = useState(home)
  useEffect(() => {
    if (!home) setFirstHome(false)
  }, [home])
  const language = useLanguage()
  const { t } = language
  const website = home && publicAddress(import.meta.env?.VITE_WEBSITE_URL)
  const logo = (
    <>
      <img className="emblem" src={emblem} alt="" />
      {project ? <span>{t.project.name}</span> : <img className="wordmark" src={wordmark} alt={brand} />}
    </>
  )
  return (
    <>
      <header className={home ? 'overlay' : project ? 'council-bar' : 'masthead'}>
        <div className="bar">
          {website ? (
            <a href={website} className="brand" referrerPolicy="no-referrer" aria-label={`My AI World — ${t.home}`}>
              {logo}
            </a>
          ) : (
            <Link to="/" className="brand" aria-label={`${brand} — ${t.home}`}>
              {logo}
            </Link>
          )}
          {project && <ProjectNav t={t} section={section} />}
          <div className="tools">
            <Language {...language} />
            {project && liveProject ? (
              <button
                className="wallet"
                type="button"
                aria-label={t.wallet}
                title={t.wallet}
                disabled={params.has('at')}
                aria-expanded={!params.has('at') && params.has('duties')}
                onClick={() => {
                  const next = new URLSearchParams(params)
                  if (next.has('duties')) next.delete('duties')
                  else next.set('duties', '1')
                  setParams(next)
                  window.scrollTo(0, 0)
                }}
              >
                <Wallet aria-hidden="true" size={22} />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  popoverTarget="wallet-status"
                  className="wallet"
                  aria-label={t.wallet}
                  title={t.wallet}
                >
                  <Wallet aria-hidden="true" size={22} />
                </button>
                <aside popover="auto" id="wallet-status" aria-label={t.wallet}>
                  <strong>{t.status}</strong>
                  <p>{t.walletNotice}</p>
                </aside>
              </>
            )}
          </div>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home t={t} first={firstHome} />} />
          <Route path="/forum" element={<Forum t={t} />} />
          <Route path="/project" element={<ProjectCouncil t={t} locale={language.locale} section={section} />} />
          <Route
            path="*"
            element={
              <section className="wrap detail">
                <h1>{t.missing}</h1>
                <Link to="/">{t.back}</Link>
              </section>
            }
          />
        </Routes>
      </main>
      {!home && (
        <footer className="wrap flex flex-wrap justify-between gap-2">
          <span>My AI World Council</span>
          <span>{t.footer}</span>
        </footer>
      )}
    </>
  )
}
