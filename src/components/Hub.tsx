import { useMemo, useRef, useState } from 'react'
import type { Bookmark } from '../data/bookmarks'
import { useBookmarks } from '../hooks/useBookmarks'
import BookmarkForm from './BookmarkForm'
import BookmarkModal from './BookmarkModal'
import CategoryManager from './CategoryManager'
import SiteIcon from './SiteIcon'

const ALL = '전체'

type Props = {
  isAdmin: boolean
  authReady: boolean
  onLoginClick: () => void
}

/** 히어로의 알약 버튼과 같은 형태 */
const pill = (active: boolean) =>
  `inline-flex items-center justify-center rounded-full border px-4 py-[0.35em] text-[13px] whitespace-nowrap transition-colors duration-200 sm:px-5 sm:text-[14px] ${
    active
      ? 'border-black bg-black text-white'
      : 'border-black/10 bg-white text-black hover:bg-black hover:text-white'
  }`

export default function Hub({ isAdmin, authReady, onLoginClick }: Props) {
  const {
    bookmarks,
    categories,
    fallback,
    countOf,
    ready,
    error,
    add,
    update,
    remove,
    addCategory,
    renameCategory,
    removeCategory,
    moveCategory,
    exportJson,
    importJson,
  } = useBookmarks()

  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState(ALL)
  const [selected, setSelected] = useState<Bookmark | null>(null)
  const [editing, setEditing] = useState<Bookmark | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [managerOpen, setManagerOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return bookmarks.filter((b) => {
      if (activeCategory !== ALL && b.category !== activeCategory) return false
      if (!q) return true
      return [b.title, b.url, b.description, b.memo, b.category, ...(b.tags ?? [])]
        .filter(Boolean)
        .some((v) => (v as string).toLowerCase().includes(q))
    })
  }, [bookmarks, query, activeCategory])

  /** 보관함 순서대로 묶는다 */
  const grouped = useMemo(() => {
    return categories
      .map((c) => [c, filtered.filter((b) => b.category === c)] as const)
      .filter(([, items]) => items.length > 0)
  }, [categories, filtered])

  return (
    <section id="hub" className="relative z-[2]" style={{ backgroundColor: '#f0efec' }}>
      <div className="mx-auto max-w-6xl px-5 pt-28 pb-20 sm:px-8 sm:pt-32 md:px-10">
        {/* ── 머리말 ───────────────────────────── */}
        <div className="border-t border-black/15 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-8">
            <div className="max-w-md">
              <p className="text-[11px] tracking-[0.28em] text-black/40">목차</p>
              <h2
                className="mt-4 text-[25px] leading-[1.05] tracking-tight text-black sm:text-[42px]"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                안녕하세요.
                <br />
                저의 공간을 소개합니다!
              </h2>
              <p className="mt-5 text-[14px] leading-relaxed text-black/55 sm:text-[15px]">
                바이브 코딩으로 만들어 모아둔 사이트입니다. 이름을 누르면 요약이 열리고, 거기서
                새 탭으로 넘어갑니다.
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 sm:items-end">
              <p className="text-[11px] tracking-[0.28em] text-black/35">
                사이트 {bookmarks.length} · 보관함 {categories.length}
              </p>
              <div className="flex flex-wrap gap-2 sm:justify-end">
                {!authReady ? null : isAdmin ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(null)
                        setFormOpen(true)
                      }}
                      className={pill(true)}
                    >
                      사이트 추가
                    </button>
                    <button
                      type="button"
                      onClick={() => setManagerOpen(true)}
                      className={pill(false)}
                    >
                      보관함 관리
                    </button>
                    <button type="button" onClick={exportJson} className={pill(false)}>
                      내보내기
                    </button>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className={pill(false)}
                    >
                      불러오기
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={onLoginClick} className={pill(true)}>
                    관리자 로그인
                  </button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0]
                    if (f) {
                      try {
                        await importJson(f)
                        setActiveCategory(ALL)
                      } catch {
                        alert('파일을 읽지 못했습니다. 내보내기로 만든 JSON인지 확인해 주세요.')
                      }
                    }
                    e.target.value = ''
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {error && (
          <p className="mt-8 rounded-2xl bg-red-50 px-5 py-4 text-[14px] leading-relaxed text-red-700">
            {error}
          </p>
        )}

        {/* ── 검색 + 보관함 필터 ─────────────────── */}
        <div className="mt-14 flex flex-col gap-4 border-t border-black/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveCategory(ALL)}
              className={pill(activeCategory === ALL)}
            >
              {ALL}
            </button>
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setActiveCategory(c)}
                className={pill(activeCategory === c)}
              >
                {c}
                <span className="ml-1.5 opacity-40">{countOf(c)}</span>
              </button>
            ))}
          </div>

          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="이름, 주소, 메모, 태그 검색"
            className="w-full shrink-0 rounded-full border border-black/10 bg-white px-5 py-2.5 text-[14px] text-black outline-none transition-colors placeholder:text-black/30 focus:border-black sm:w-64"
          />
        </div>

        {/* ── 목록 ──────────────────────────────── */}
        {!ready ? (
          <p className="mt-20 mb-10 text-[15px] text-black/45">불러오는 중…</p>
        ) : grouped.length === 0 ? (
          <p className="mt-20 mb-10 text-[15px] text-black/45">조건에 맞는 사이트가 없습니다.</p>
        ) : (
          <div className="mt-16 space-y-16">
            {grouped.map(([category, items], gi) => (
              <div key={category}>
                <div className="flex items-baseline gap-4 border-b border-black/15 pb-4">
                  <span className="text-[12px] tabular-nums text-black/30">
                    {String(gi + 1).padStart(2, '0')}
                  </span>
                  <h3
                    className="text-[24px] leading-none tracking-tight text-black sm:text-[30px]"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    {category}
                  </h3>
                  <span className="text-[12px] tabular-nums text-black/30">{items.length}</span>
                </div>

                <ul className="divide-y divide-black/[0.08]">
                  {items.map((b) => (
                    <li key={b.id}>
                      <button
                        type="button"
                        onClick={() => setSelected(b)}
                        className="group grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-4 py-5 text-left sm:grid-cols-[2.5rem_auto_1fr_auto] sm:gap-x-6"
                      >
                        <span className="hidden text-[12px] tabular-nums text-black/25 transition-colors group-hover:text-black/60 sm:block">
                          {String(items.indexOf(b) + 1).padStart(2, '0')}
                        </span>

                        <SiteIcon
                          url={b.url}
                          title={b.title}
                          image={b.image}
                          size={30}
                          className="transition-transform duration-300 group-hover:scale-110"
                        />

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-[17px] tracking-tight text-black transition-transform duration-300 group-hover:translate-x-1 sm:text-[21px]">
                              {b.title}
                            </span>
                            {b.tags?.slice(0, 2).map((t) => (
                              <span
                                key={t}
                                className="hidden shrink-0 rounded-full border border-black/12 px-2.5 py-[0.15em] text-[11px] text-black/45 sm:inline"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                          <p className="mt-1 truncate text-[13px] text-black/45 transition-transform duration-300 group-hover:translate-x-1 sm:text-[14px]">
                            {b.description ?? b.url}
                          </p>
                        </div>

                        <span
                          className="shrink-0 text-[17px] text-black/20 transition-all duration-300 group-hover:translate-x-1 group-hover:text-black"
                          aria-hidden="true"
                        >
                          ↗
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {/* ── 꼬리말 ────────────────────────────── */}
        <div className="mt-24 border-t border-black/15 pt-6">
          <p className="text-[12px] leading-relaxed text-black/40">
            작업공간 안에 있는 모든 내용은 Agnes 주인소유입니다. 무단사용 금지 적발시 법적조치
            하겠습니다
          </p>
        </div>
      </div>

      {selected && !formOpen && (
        <BookmarkModal
          bookmark={selected}
          canEdit={isAdmin}
          onClose={() => setSelected(null)}
          onEdit={(bm) => {
            setEditing(bm)
            setFormOpen(true)
          }}
          onDelete={(id) => void remove(id)}
        />
      )}

      {formOpen && (
        <BookmarkForm
          initial={editing}
          categories={categories}
          onCancel={() => {
            setFormOpen(false)
            setEditing(null)
          }}
          onSubmit={(value) => {
            if ('id' in value) {
              void update(value)
              setSelected(value)
            } else {
              void add(value)
              setSelected(null)
            }
            setFormOpen(false)
            setEditing(null)
          }}
        />
      )}

      {managerOpen && (
        <CategoryManager
          categories={categories}
          fallback={fallback}
          countOf={countOf}
          onAdd={(name) => void addCategory(name)}
          onRename={(from, to) => {
            void renameCategory(from, to)
            setActiveCategory((c) => (c === from ? to : c))
          }}
          onRemove={(name) => {
            void removeCategory(name)
            setActiveCategory((c) => (c === name ? ALL : c))
          }}
          onMove={(name, dir) => void moveCategory(name, dir)}
          onClose={() => setManagerOpen(false)}
        />
      )}
    </section>
  )
}
