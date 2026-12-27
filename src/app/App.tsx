import { emblem, wordmark } from '@myaiworld/assets/branding'
import { useEffect, useState } from 'react'
import { Wallet } from 'lucide-react'
import { Link, Route, Routes, useMatch, useSearchParams } from 'react-router-dom'
import { liveProject } from '@/project/session/liveProject'
import { ProjectCouncil, ProjectNav, projectSection } from '@/project/ProjectCouncil'
import { Forum } from '@/forum/Forum'
import { publicAddress } from '@/shared/gameAddress'
import { Language, useLanguage } from '@/shared/Language'

import { halls } from '@/shared/halls'
import { Home } from '@/home/Home'

const brand = 'My AI World Council'

export function App() {
  const home = useMatch('/') !== null
  const project = useMatch('/project') !== null
  const [params, setParams] = useSearchParams()
  const section = projectSection(params)
  const [firstHome, setFirstHome] = useState(home)
  const [canManage, setCanManage] = useState(false)
  useEffect(() => {
    if (!home) setFirstHome(false)
  }, [home])
  const language = useLanguage()
  const { t } = language
  const website = home && publicAddress(import.meta.env?.VITE_WEBSITE_URL)
  const logo = (
    <>
      <img className="emblem" src={emblem} alt="" />
      {project ? (
        <span>{t.project.name}</span>
      ) : (
        <img className="wordmark" src={wordmark} alt={brand} />
      )}
    </>
  )
  return (
    <>
      <header className={home ? 'overlay' : project ? 'council-bar' : 'masthead'}>
        <div className="bar">
          {website ? (
            <a
              href={website}
              className="brand"
              referrerPolicy="no-referrer"
              aria-label={`My AI World — ${t.home}`}
            >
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
                disabled={!canManage || params.has('at')}
                aria-expanded={canManage && !params.has('at') && params.has('duties')}
                onClick={() => {
                  const next = new URLSearchParams(params)
                  if (next.has('duties')) {
                    for (const key of ['duties', 'action', 'role']) next.delete(key)
                  } else next.set('duties', '1')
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
          <Route path="/" element={<Home liveProject={liveProject} t={t} first={firstHome} />} />
          <Route path="/forum" element={<Forum t={t} locale={language.locale} halls={halls} />} />
          <Route
            path="/project"
            element={
              <ProjectCouncil
                onManagement={setCanManage}
                t={t}
                locale={language.locale}
                section={section}
              />
            }
          />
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
