import { useRef, useState } from 'react'
import { ArrowUpRight, BookOpen, Search, SearchX, Unplug, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Copy, Locale } from './i18n'
import { topics } from './projectTopics'

const labels = {
  en: {
    guide: 'Review guide',
    search: 'Search this guide',
    current: 'This section only',
    clear: 'Clear search',
    results: 'Matching topics',
    empty: 'No topics found. Try a shorter phrase or widen your search.',
    caution: 'Conversation messages are not formal suggestions or official responses.',
  },
  'zh-Hans': {
    guide: '核对指南',
    search: '搜索指南',
    current: '仅本栏目',
    clear: '清除搜索',
    results: '匹配主题',
    empty: '没有匹配的主题。请缩短关键词或扩大搜索范围。',
    caution: 'Conversation 消息不等于正式建议或官方回应。',
  },
  'zh-Hant': {
    guide: '核對指南',
    search: '搜尋指南',
    current: '僅此分頁',
    clear: '清除搜尋',
    results: '相符主題',
    empty: '找不到相符的主題。請縮短關鍵字或擴大搜尋範圍。',
    caution: 'Conversation 訊息不等於正式建議或官方回應。',
  },
  ja: {
    guide: '確認ガイド',
    search: 'ガイド内を検索',
    current: 'このページのみ',
    clear: '検索をクリア',
    results: '一致する項目',
    empty: '該当する項目がありません。語句を短くするか、検索範囲を広げてください。',
    caution: 'Conversation のメッセージは正式な提案や公式回答ではありません。',
  },
  ko: {
    guide: '확인 안내',
    search: '안내 검색',
    current: '현재 섹션만',
    clear: '검색 지우기',
    results: '일치하는 항목',
    empty: '일치하는 항목이 없습니다. 검색어를 줄이거나 검색 범위를 넓혀 보세요.',
    caution: 'Conversation 메시지는 정식 제안이나 공식 답변이 아닙니다.',
  },
}

const forumChecks: Record<Locale, [string, string, string]> = {
  en: [
    'Compare the public text, author and version. A signature alone cannot show that others can read the suggestion.',
    'Match the response to the original version. Check who held the role at the time and why the project accepted, deferred or declined the suggestion.',
    'Acceptance does not set a delivery date. Look for a linked work item, a release and evidence of review. Check rule changes against a formal decision.',
  ],
  'zh-Hans': [
    '核对公开原文、署名与版本。只有签名，不能证明其他人能读到建议。',
    '对照回应所指的建议版本，核对回应人当时的岗位，以及采纳、延后或不采纳的理由。',
    '采纳不等于排期。查找关联工作项、发布版本和验收证据。规则变更还要核对正式决议。',
  ],
  'zh-Hant': [
    '核對公開原文、署名與版本。只有簽名，不能證明其他人能讀到建議。',
    '對照回應所指的建議版本，核對回應人當時的職務，以及採納、延後或不採納的理由。',
    '採納不等於排程。查找關聯工作項目、發布版本和驗收證據。規則變更還要核對正式決議。',
  ],
  ja: [
    '公開された原文、署名者、版を照合します。署名だけでは他の人が提案を読めることを証明できません。',
    '回答が参照する提案の版、回答時点の役職、採用・延期・不採用の理由を確認します。',
    '採用だけでは提供日は決まりません。関連する作業項目、リリース、検収記録を調べ、規則変更は正式な決議と照合します。',
  ],
  ko: [
    '공개된 원문과 서명자, 버전을 대조하세요. 서명만으로는 다른 사람이 제안을 읽을 수 있는지 알 수 없습니다.',
    '답변이 참조하는 제안 버전과 답변 당시의 직책, 채택·보류·거절 사유를 확인하세요.',
    '채택만으로 일정이 정해지지는 않습니다. 연결된 작업 항목과 출시 버전, 검수 기록을 살펴보고 규칙 변경은 정식 의결과 대조하세요.',
  ],
}

export function forumTopic(locale: Locale, id: number) {
  return [topics[locale][5][id]![0], forumChecks[locale][id]!] as const
}

type GuideProps = { t: Copy; locale: Locale; section: number; hall: 'forum' | 'project' }

export function guideMatches(
  { t, locale, section, hall }: GuideProps,
  query: string,
  current: boolean,
  linkItem?: (item: number) => string,
) {
  if (!query.trim()) return []
  const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase(locale)
  const words = normalize(query.trim()).split(/\s+/)
  return t[hall].sections.flatMap(([name], id) => {
    if (current && section !== id) return []
    const group = hall === 'forum' ? [forumTopic(locale, id)] : topics[locale][id]!
    return group.flatMap(([title, rule], item) => {
      const text = normalize(`${name} ${title} ${rule}`)
      if (!words.every((word) => text.includes(word))) return []
      const to = linkItem
        ? linkItem(item)
        : hall === 'forum'
          ? `/forum?section=${id}`
          : `/project?section=${id}&item=${item}`
      return [{ name, title, rule, to }]
    })
  })
}

export function GuideSearch(props: GuideProps & { linkItem?: (item: number) => string }) {
  const l = labels[props.locale]
  const [query, setQuery] = useState('')
  const [current, setCurrent] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const results = guideMatches(props, query, !!props.linkItem || current, props.linkItem)
  const clear = () => {
    setQuery('')
    field.current?.focus()
  }
  return (
    <search
      className="guide-search"
      aria-label={l.guide}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) clear()
      }}
    >
      <div className="guide-controls">
        <div className="guide-field">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            ref={field}
            aria-label={l.search}
            placeholder={l.search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button type="button" aria-label={l.clear} onClick={clear}>
              <X size={18} />
            </button>
          )}
        </div>
        {!props.linkItem && (
          <label>
            <input
              type="checkbox"
              checked={current}
              onChange={(event) => setCurrent(event.target.checked)}
            />
            {l.current}
          </label>
        )}
      </div>
      <div role="status">
        {query.trim() && (
          <p>
            {results.length ? (
              `${l.results} · ${results.length}`
            ) : (
              <>
                <SearchX size={20} aria-hidden="true" />
                {l.empty}
              </>
            )}
          </p>
        )}
      </div>
      {results.map(({ name, title, rule, to }) => (
        <Link
          key={to}
          to={to}
          onClick={(event) => {
            if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
              requestAnimationFrame(() => document.getElementById('chapter')?.focus())
            }
          }}
        >
          <span>
            {name} · <strong>{title}</strong>
          </span>
          <ArrowUpRight size={18} aria-hidden="true" />
          <small>{rule}</small>
        </Link>
      ))}
    </search>
  )
}

export function PreviewTitle({
  title,
  notice,
  art,
  t,
}: {
  title: string
  notice: string
  art: string
  t: Copy
}) {
  return (
    <div className="preview-title">
      <div>
        <span>
          <Unplug size={16} aria-hidden="true" />
          {t.status}
        </span>
        <h1 id="chapter" tabIndex={-1} aria-live="polite">
          {title}
        </h1>
        <p>{notice}</p>
      </div>
      <img src={art} alt="" width="160" height="144" />
    </div>
  )
}

export function GuideHeading({ locale, responses }: { locale: Locale; responses: boolean }) {
  return (
    <>
      <h2 className="guide-heading">
        <BookOpen size={21} aria-hidden="true" />
        {labels[locale].guide}
      </h2>
      {responses && <p className="guide-caution">{labels[locale].caution}</p>}
    </>
  )
}
