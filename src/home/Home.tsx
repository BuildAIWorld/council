import { gameEmblem } from '@myaiworld/assets/branding'
import { useEffect,useState } from 'react'
import { ChevronsRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/shared/button'
import { HeroBackground,type Entry } from './HeroBackground'
import { gameAddress } from '@/shared/gameAddress'
import { restrictHomeZoom } from './homeZoom'
import type { Copy } from '@/shared/i18n'
import { halls } from '@/shared/halls'

export function Home({ t, first, liveProject }: { t: Copy; first: boolean; liveProject: boolean }) {
  useEffect(restrictHomeZoom, [])
  const [entry, setEntry] = useState<Entry>(() =>
    first &&
    typeof window !== 'undefined' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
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
          <span className="play-game" aria-disabled="true">
            {t.gameUnavailable}
          </span>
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
