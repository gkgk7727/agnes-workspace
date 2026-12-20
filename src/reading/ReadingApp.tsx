import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import {
  STATUS_LABEL,
  coverUrls,
  deleteBook,
  listBooks,
  removeCoverFiles,
  saveBook,
  searchBooks,
  uploadCover,
  type Book,
  type BookHit,
  type BookInput,
  type Status,
} from './api'

type Sort = 'new' | 'old' | 'rating' | 'title'
type Filter = 'all' | Status

const SORT_LABEL: Record<Sort, string> = {
  new: '최근 기록순',
  old: '오래된 순',
  rating: '별점 높은 순',
  title: '제목 가나다순',
}

const PLATFORMS = ['카카오페이지', '네이버 시리즈', '리디', '문피아', '노벨피아', '조아라', '밀리의 서재', '종이책', '전자책']
const GENRES = ['로판', '로맨스', '판타지', '현판', '무협', 'BL', 'GL', '미스터리', '스릴러', 'SF', '라이트노벨', '순문학']

const today = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const fmtDate = (d: string) => d.replaceAll('-', '.')

function Stars({ value, size = 'md' }: { value: number | null; size?: 'sm' | 'md' }) {
  if (!value) return <span className={`stars ${size} none`}>별점 없음</span>
  return (
    <span className={`stars ${size}`} aria-label={`별점 ${value}점`}>
      {'★'.repeat(value)}
      <span className="off">{'★'.repeat(5 - value)}</span>
    </span>
  )
}

function StatusDot({ status }: { status: Status }) {
  return (
    <span className={`badge st-${status}`}>
      <i />
      {STATUS_LABEL[status]}
    </span>
  )
}

/* ───────────────────────── 로그인 ───────────────────────── */

function Login({ onSignIn }: { onSignIn: (e: string, p: string) => Promise<string | null> }) {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <form
      className="card login"
      onSubmit={async (e) => {
        e.preventDefault()
        setErr('')
        if (!email.trim() || !pw) return setErr('이메일과 비밀번호를 입력해 주세요.')
        setBusy(true)
        const m = await onSignIn(email.trim(), pw)
        setBusy(false)
        if (m) {
          setErr(m)
          setPw('')
        }
      }}
    >
      <div className="hatch" />
      <div className="pad">
        <p className="mono dim">PRIVATE · 본인만 보는 기록</p>
        <h2>로그인하고 기록 보기</h2>
        <p className="dim">작업공간과 같은 계정으로 들어가요. 기록은 로그인한 본인만 볼 수 있어요.</p>
        <label className="lbl">이메일</label>
        <input className="inp" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="lbl">비밀번호</label>
        <input className="inp" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        {err && <p className="err">{err}</p>}
        <button className="btn primary wide" disabled={busy}>
          {busy ? '확인 중…' : '로그인'}
        </button>
      </div>
    </form>
  )
}

/* ───────────────────────── 표지 그림 ───────────────────────── */

function Cover({ src, title, className = '' }: { src?: string; title: string; className?: string }) {
  const [broken, setBroken] = useState(false)
  if (!src || broken) {
    return (
      <div className={`cover empty ${className}`}>
        <span>{title}</span>
      </div>
    )
  }
  return <img className={`cover ${className}`} src={src} alt={`${title} 표지`} loading="lazy" onError={() => setBroken(true)} />
}

/* ───────────────────────── 모달 틀 ───────────────────────── */

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])
  return (
    <div className="overlay" onClick={onClose} role="presentation">
      <div className={`card modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span className="mono">{title}</span>
          <button className="btn ghost sm" onClick={onClose} aria-label="닫기">
            닫기 <kbd>Esc</kbd>
          </button>
        </div>
        <div className="hatch" />
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

/* ───────────────────────── 상세 보기 ───────────────────────── */

function Detail({
  book,
  urls,
  onEdit,
  onDelete,
  onClose,
}: {
  book: Book
  urls: Record<string, string>
  onEdit: () => void
  onDelete: () => void
  onClose: () => void
}) {
  const [shown, setShown] = useState(!book.spoiler)
  const [pick, setPick] = useState(0)
  const quotes = (book.quotes ?? '')
    .split('\n')
    .map((q) => q.trim())
    .filter(Boolean)

  return (
    <Modal title="기록 보기" onClose={onClose} wide>
      <div className="detail">
        <div className="detail-covers">
          <Cover src={urls[book.covers[pick]]} title={book.title} className="big" />
          {book.covers.length > 1 && (
            <div className="thumbs">
              {book.covers.map((c, i) => (
                <button key={c} className={`thumb ${i === pick ? 'on' : ''}`} onClick={() => setPick(i)} aria-label={`그림 ${i + 1}`}>
                  <Cover src={urls[c]} title="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="detail-text">
          <div className="row gap">
            <StatusDot status={book.status} />
            <span className="mono dim">기록 {fmtDate(book.recorded_on)}</span>
          </div>
          <h2 className="detail-title">{book.title}</h2>
          <p className="mono dim">
            {[book.author, book.platform].filter(Boolean).join(' · ') || '작가·플랫폼 미입력'}
          </p>
          <Stars value={book.rating} />
          {book.genres.length > 0 && (
            <div className="tags">
              {book.genres.map((g) => (
                <span key={g} className="tag">
                  #{g}
                </span>
              ))}
            </div>
          )}

          {!shown ? (
            <button className="spoiler-cover" onClick={() => setShown(true)}>
              <span className="badge st-spoiler">
                <i />
                스포일러 있음
              </span>
              <span>눌러서 내용·평가 보기</span>
            </button>
          ) : (
            <>
              <section>
                <h3 className="lbl">대략적인 내용</h3>
                <p className="prose">{book.summary || <span className="dim">아직 안 적었어요.</span>}</p>
              </section>
              <section>
                <h3 className="lbl">최종 평가</h3>
                <p className="prose">{book.review ? <mark>{book.review}</mark> : <span className="dim">아직 안 적었어요.</span>}</p>
              </section>
              {quotes.length > 0 && (
                <section>
                  <h3 className="lbl">인상 깊은 문장</h3>
                  {quotes.map((q, i) => (
                    <blockquote key={i}>{q}</blockquote>
                  ))}
                </section>
              )}
            </>
          )}

          <div className="row gap end actions">
            <button className="btn ghost danger" onClick={onDelete}>
              삭제
            </button>
            <button className="btn primary" onClick={onEdit}>
              고치기
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

/* ───────────────────────── 쓰기·고치기 ───────────────────────── */

const emptyInput = (): BookInput => ({
  title: '',
  author: '',
  platform: '',
  status: 'done',
  rating: null,
  genres: [],
  recorded_on: today(),
  summary: '',
  review: '',
  quotes: '',
  spoiler: false,
  covers: [],
})

function Editor({
  book,
  urls: initialUrls,
  onSaved,
  onClose,
}: {
  book: Book | null
  urls: Record<string, string>
  onSaved: (b: Book) => void
  onClose: () => void
}) {
  const [f, setF] = useState<BookInput>(() => {
    if (!book) return emptyInput()
    const { id: _i, created_at: _c, updated_at: _u, ...rest } = book
    return rest
  })
  const [urls, setUrls] = useState<Record<string, string>>(initialUrls)
  const [genreText, setGenreText] = useState('')
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(0)
  const [err, setErr] = useState('')
  const [hits, setHits] = useState<BookHit[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [searchErr, setSearchErr] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  /** 이번에 새로 올렸다가 저장 안 하고 닫으면 지울 그림 */
  const uploadedNow = useRef<string[]>([])
  const saved = useRef(false)

  const set = <K extends keyof BookInput>(k: K, v: BookInput[K]) => setF((p) => ({ ...p, [k]: v }))

  const addGenre = (g: string) => {
    const t = g.trim().replace(/^#/, '')
    if (!t) return
    setF((p) => (p.genres.includes(t) ? p : { ...p, genres: [...p.genres, t] }))
    setGenreText('')
  }

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setErr('')
    const list = Array.from(files)
    setUploading((n) => n + list.length)
    for (const file of list) {
      try {
        const path = await uploadCover(file)
        uploadedNow.current.push(path)
        const u = await coverUrls([path])
        setUrls((p) => ({ ...p, ...u }))
        setF((p) => ({ ...p, covers: [...p.covers, path] }))
      } catch (e) {
        setErr(`그림을 올리지 못했어요: ${(e as Error).message}`)
      } finally {
        setUploading((n) => n - 1)
      }
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const close = useCallback(() => {
    if (!saved.current && uploadedNow.current.length) void removeCoverFiles(uploadedNow.current)
    onClose()
  }, [onClose])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!f.title.trim()) return setErr('책 제목은 꼭 적어 주세요.')
    if (uploading) return setErr('그림을 올리는 중이에요. 잠시만 기다려 주세요.')
    setBusy(true)
    setErr('')
    const clean = (s: string | null) => (s && s.trim() ? s.trim() : null)
    const pendingGenre = genreText.trim().replace(/^#/, '')
    const genres = pendingGenre && !f.genres.includes(pendingGenre) ? [...f.genres, pendingGenre] : f.genres
    try {
      const out = await saveBook(
        {
          ...f,
          genres,
          title: f.title.trim(),
          author: clean(f.author),
          platform: clean(f.platform),
          summary: clean(f.summary),
          review: clean(f.review),
          quotes: clean(f.quotes),
        },
        book?.id,
      )
      saved.current = true
      // 고치면서 뺀 예전 표지는 저장소에서도 지움
      if (book) void removeCoverFiles(book.covers.filter((c) => !f.covers.includes(c)))
      onSaved(out)
    } catch (e2) {
      setErr(`저장하지 못했어요: ${(e2 as Error).message}`)
      setBusy(false)
    }
  }

  /** 자동으로 채운 값. 사용자가 손대지 않았으면 다른 책을 고를 때 바꿔 준다 */
  const auto = useRef<{ cover?: string; author?: string; summary?: string }>({})
  const [picked, setPicked] = useState(-1)
  const lastQuery = useRef(book ? book.title.trim() : '')
  const reqNo = useRef(0)

  const applyHit = useCallback((h: BookHit) => {
    const a = auto.current
    setF((p) => {
      let covers = p.covers
      if (h.cover) {
        const rest = covers.filter((c) => c !== a.cover && c !== h.cover)
        covers = [h.cover, ...rest]
      }
      return {
        ...p,
        covers,
        author: !p.author || p.author === a.author ? h.authors || p.author : p.author,
        summary: !p.summary || p.summary === a.summary ? h.description || p.summary : p.summary,
      }
    })
    if (h.cover) setUrls((u) => ({ ...u, [h.cover!]: h.cover! }))
    auto.current = { cover: h.cover ?? a.cover, author: h.authors || a.author, summary: h.description || a.summary }
  }, [])

  const runSearch = useCallback(
    async (q: string, autoPick: boolean) => {
      if (!q) return setSearchErr('제목을 먼저 적어 주세요.')
      const no = ++reqNo.current
      lastQuery.current = q
      setSearching(true)
      setSearchErr('')
      try {
        const r = await searchBooks(q)
        if (no !== reqNo.current) return
        setHits(r)
        setPicked(-1)
        if (!r.length) setSearchErr('찾은 책이 없어요. 책으로 안 나온 연재작은 안 나올 수 있어요. 표지는 사진으로 올려 주세요.')
        else if (autoPick) {
          applyHit(r[0])
          setPicked(0)
        }
      } catch (e) {
        if (no !== reqNo.current) return
        setHits(null)
        setSearchErr(`${(e as Error).message} 표지는 사진으로 올려 주세요.`)
      } finally {
        if (no === reqNo.current) setSearching(false)
      }
    },
    [applyHit],
  )

  // 제목을 쓰고 잠깐 멈추면 자동 검색 → 첫 결과로 표지·작가·줄거리 채우기
  // (이미 표지가 있는 기록을 고칠 때는 자동으로 하지 않음. 검색 버튼은 언제나 사용 가능)
  const autoOn = !book || book.covers.length === 0
  useEffect(() => {
    const q = f.title.trim()
    if (!autoOn || q.length < 2 || q === lastQuery.current) return
    const t = setTimeout(() => void runSearch(q, true), 900)
    return () => clearTimeout(t)
  }, [f.title, autoOn, runSearch])

  const moveCover = (i: number) => setF((p) => ({ ...p, covers: [p.covers[i], ...p.covers.filter((_, j) => j !== i)] }))
  const dropCover = (i: number) => setF((p) => ({ ...p, covers: p.covers.filter((_, j) => j !== i) }))

  return (
    <Modal title={book ? '기록 고치기' : '새 기록'} onClose={close} wide>
      <form className="editor" onSubmit={submit}>
        <div className="ed-left">
          <span className="lbl">책 표지·그림</span>
          <div className="cover-grid">
            {f.covers.map((c, i) => (
              <div key={c} className="cover-slot">
                <Cover src={urls[c]} title="" />
                {i === 0 ? <span className="main-flag mono">대표</span> : null}
                <div className="slot-btns">
                  {i > 0 && (
                    <button type="button" className="btn ghost xs" onClick={() => moveCover(i)}>
                      대표로
                    </button>
                  )}
                  <button type="button" className="btn ghost xs danger" onClick={() => dropCover(i)}>
                    빼기
                  </button>
                </div>
              </div>
            ))}
            <button type="button" className="cover-add" onClick={() => fileRef.current?.click()}>
              <span className="plus">+</span>
              <span>{uploading ? `올리는 중 ${uploading}` : '사진 올리기'}</span>
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => void onFiles(e.target.files)} />
          <p className="hint">여러 장 올릴 수 있어요. 첫 장이 목록에 보이는 대표 표지예요.</p>
        </div>

        <div className="ed-right">
          <label className="lbl">
            책 제목 <span className="req">필수</span>
          </label>
          <div className="row gap">
            <input className="inp grow" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="예: 전지적 독자 시점" autoFocus />
            <button type="button" className="btn ghost" onClick={() => void runSearch(f.title.trim(), picked < 0)} disabled={searching}>
              {searching ? '찾는 중…' : '책 검색'}
            </button>
          </div>
          {autoOn && !hits && !searchErr && <p className="hint">제목을 쓰면 표지·작가·줄거리를 자동으로 찾아 넣어요.</p>}
          {searchErr && <p className="hint warn">{searchErr}</p>}
          {hits && hits.length > 0 && (
            <div className="hits">
              <p className="hint">
                {picked >= 0 ? '다른 책이면 맞는 걸 눌러 주세요. 손으로 고친 칸은 안 바뀌어요.' : '맞는 책을 누르면 표지·작가·줄거리를 채워요.'}
              </p>
              {hits.map((h, i) => (
                <button
                  type="button"
                  key={i}
                  className={`hit ${i === picked ? 'on' : ''}`}
                  onClick={() => {
                    applyHit(h)
                    setPicked(i)
                  }}
                >
                  {h.cover ? <img src={h.cover} alt="" loading="lazy" /> : <span className="noimg" />}
                  <span>
                    <b>{h.title}</b>
                    <span className="mono dim">{[h.authors, h.publisher, h.published.slice(0, 4)].filter(Boolean).join(' · ')}</span>
                  </span>
                  {i === picked && <span className="badge st-done picked"><i />선택됨</span>}
                </button>
              ))}
            </div>
          )}

          <div className="two">
            <div>
              <label className="lbl">작가</label>
              <input className="inp" value={f.author ?? ''} onChange={(e) => set('author', e.target.value)} />
            </div>
            <div>
              <label className="lbl">플랫폼</label>
              <input className="inp" list="platforms" value={f.platform ?? ''} onChange={(e) => set('platform', e.target.value)} placeholder="고르거나 직접 입력" />
              <datalist id="platforms">
                {PLATFORMS.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="two">
            <div>
              <label className="lbl">기록한 날짜</label>
              <input className="inp mono" type="date" value={f.recorded_on} onChange={(e) => set('recorded_on', e.target.value || today())} />
            </div>
            <div>
              <span className="lbl">읽은 상태</span>
              <div className="seg">
                {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
                  <button type="button" key={s} className={`seg-btn st-${s} ${f.status === s ? 'on' : ''}`} onClick={() => set('status', s)}>
                    <i />
                    {STATUS_LABEL[s]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <span className="lbl">별점 <span className="dim">· 같은 별을 한 번 더 누르면 지워져요</span></span>
          <div className="star-pick" role="radiogroup" aria-label="별점">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                role="radio"
                aria-checked={f.rating === n}
                className={f.rating && n <= f.rating ? 'on' : ''}
                onClick={() => set('rating', f.rating === n ? null : n)}
              >
                ★
              </button>
            ))}
            <span className="mono dim">{f.rating ? `${f.rating} / 5` : '없음'}</span>
          </div>

          <label className="lbl">장르·태그</label>
          <div className="tag-input">
            {f.genres.map((g) => (
              <span key={g} className="tag">
                #{g}
                <button type="button" onClick={() => set('genres', f.genres.filter((x) => x !== g))} aria-label={`${g} 빼기`}>
                  ×
                </button>
              </span>
            ))}
            <input
              list="genres"
              value={genreText}
              onChange={(e) => {
                const v = e.target.value
                if (v.endsWith(',')) addGenre(v.slice(0, -1))
                else setGenreText(v)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addGenre(genreText)
                }
              }}
              onBlur={() => addGenre(genreText)}
              placeholder={f.genres.length ? '' : '로판, 회귀… (Enter로 추가)'}
            />
            <datalist id="genres">
              {GENRES.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </div>

          <label className="lbl">대략적인 내용</label>
          <textarea className="inp" rows={5} value={f.summary ?? ''} onChange={(e) => set('summary', e.target.value)} placeholder="줄거리를 간단히" />

          <label className="lbl">최종 평가</label>
          <textarea className="inp" rows={4} value={f.review ?? ''} onChange={(e) => set('review', e.target.value)} placeholder="읽고 난 뒤 내 생각" />

          <label className="lbl">인상 깊은 문장 <span className="dim">· 한 줄에 한 문장</span></label>
          <textarea className="inp" rows={3} value={f.quotes ?? ''} onChange={(e) => set('quotes', e.target.value)} />

          <label className="check">
            <input type="checkbox" checked={f.spoiler} onChange={(e) => set('spoiler', e.target.checked)} />
            <span>
              <b>스포일러 가리기</b> <span className="dim">· 내용·평가를 눌러야 보이게</span>
            </span>
          </label>

          {err && <p className="err">{err}</p>}
          <div className="row gap end">
            <button type="button" className="btn ghost" onClick={close}>
              취소
            </button>
            <button className="btn primary" disabled={busy || uploading > 0}>
              {busy ? '저장 중…' : '저장'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

/* ───────────────────────── 화면 전체 ───────────────────────── */

export default function ReadingApp() {
  const { ready, email, signIn, signOut } = useAuth()
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(false)
  const [loadErr, setLoadErr] = useState('')
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('new')
  const [viewing, setViewing] = useState<Book | null>(null)
  const [editing, setEditing] = useState<Book | 'new' | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadErr('')
    try {
      const list = await listBooks()
      setBooks(list)
      const all = list.flatMap((b) => b.covers)
      if (all.length) setUrls(await coverUrls(all))
    } catch (e) {
      setLoadErr((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (email) void load()
    else setBooks([])
  }, [email, load])

  // 단축키: N 새 기록, / 검색
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!email || viewing || editing) return
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'n' || e.key === 'N' || e.key === 'ㅜ') {
        e.preventDefault()
        setEditing('new')
      } else if (e.key === '/') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [email, viewing, editing])

  const counts = useMemo(() => {
    const c = { all: books.length, reading: 0, done: 0, dropped: 0 }
    for (const b of books) c[b.status]++
    return c
  }, [books])

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = books.filter((b) => {
      if (filter !== 'all' && b.status !== filter) return false
      if (!needle) return true
      return [b.title, b.author, b.platform, ...b.genres].some((s) => s?.toLowerCase().includes(needle))
    })
    const by: Record<Sort, (a: Book, b: Book) => number> = {
      new: (a, b) => b.recorded_on.localeCompare(a.recorded_on) || b.created_at.localeCompare(a.created_at),
      old: (a, b) => a.recorded_on.localeCompare(b.recorded_on) || a.created_at.localeCompare(b.created_at),
      rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.recorded_on.localeCompare(a.recorded_on),
      title: (a, b) => a.title.localeCompare(b.title, 'ko'),
    }
    return [...list].sort(by[sort])
  }, [books, q, filter, sort])

  const onSaved = async (b: Book) => {
    setBooks((list) => {
      const i = list.findIndex((x) => x.id === b.id)
      if (i < 0) return [b, ...list]
      const copy = [...list]
      copy[i] = b
      return copy
    })
    if (b.covers.length) {
      const u = await coverUrls(b.covers)
      setUrls((p) => ({ ...p, ...u }))
    }
    setEditing(null)
    setViewing(b)
  }

  const onDelete = async (b: Book) => {
    if (!window.confirm(`'${b.title}' 기록을 지울까요?\n표지 그림도 함께 지워지고 되돌릴 수 없어요.`)) return
    try {
      await deleteBook(b)
      setBooks((list) => list.filter((x) => x.id !== b.id))
      setViewing(null)
    } catch (e) {
      window.alert(`지우지 못했어요: ${(e as Error).message}`)
    }
  }

  return (
    <div className="page">
      <header className="top">
        <div className="wrap top-in">
          <span className="dot" />
          <b>읽은 소설 기록지</b>
          {email && <span className="mono dim hide-sm">{counts.all}권</span>}
          <span className="grow" />
          <a className="btn ghost sm" href="../">
            작업공간
          </a>
          {email && (
            <button className="btn ghost sm" onClick={() => void signOut()}>
              로그아웃
            </button>
          )}
        </div>
      </header>

      <main className="wrap">
        <section className="hero">
          <p className="mono dim">READING LOG · 나만 보는 독서 기록</p>
          <h1>
            읽은 소설을 <mark>한 장씩</mark> 남겨 두는 곳
          </h1>
        </section>

        {!ready ? (
          <p className="mono dim">불러오는 중…</p>
        ) : !email ? (
          <Login onSignIn={signIn} />
        ) : (
          <>
            <div className="stats">
              {(['all', 'reading', 'done', 'dropped'] as Filter[]).map((k) => (
                <button key={k} className={`stat ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>
                  <span className="mono num">{counts[k]}</span>
                  <span className={k === 'all' ? '' : `badge st-${k}`}>
                    {k !== 'all' && <i />}
                    {k === 'all' ? '전체' : STATUS_LABEL[k]}
                  </span>
                </button>
              ))}
            </div>

            <div className="toolbar">
              <div className="search">
                <input ref={searchRef} className="inp" value={q} onChange={(e) => setQ(e.target.value)} placeholder="제목·작가·플랫폼·태그 검색" />
                <kbd className="hide-sm">/</kbd>
              </div>
              <select className="inp sel" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="정렬">
                {(Object.keys(SORT_LABEL) as Sort[]).map((s) => (
                  <option key={s} value={s}>
                    {SORT_LABEL[s]}
                  </option>
                ))}
              </select>
              <button className="btn primary" onClick={() => setEditing('new')}>
                + 새 기록 <kbd className="hide-sm inv">N</kbd>
              </button>
            </div>

            {loadErr && (
              <p className="err">
                목록을 불러오지 못했어요: {loadErr}{' '}
                <button className="btn ghost xs" onClick={() => void load()}>
                  다시 시도
                </button>
              </p>
            )}

            {loading && !books.length ? (
              <p className="mono dim">불러오는 중…</p>
            ) : books.length === 0 ? (
              <div className="card empty-box">
                <div className="hatch" />
                <div className="pad">
                  <h2>아직 기록이 없어요</h2>
                  <p className="dim">첫 번째로 읽은 소설을 남겨 보세요. 표지 사진, 제목, 날짜, 내용, 평가를 적을 수 있어요.</p>
                  <button className="btn primary" onClick={() => setEditing('new')}>
                    + 첫 기록 쓰기
                  </button>
                </div>
              </div>
            ) : shown.length === 0 ? (
              <p className="dim">조건에 맞는 기록이 없어요.</p>
            ) : (
              <div className="grid">
                {shown.map((b) => (
                  <button key={b.id} className="card book" onClick={() => setViewing(b)}>
                    <Cover src={urls[b.covers[0]]} title={b.title} />
                    <div className="book-body">
                      <div className="row between">
                        <StatusDot status={b.status} />
                        <span className="mono dim xs">{fmtDate(b.recorded_on).slice(2)}</span>
                      </div>
                      <b className="book-title">{b.title}</b>
                      <span className="mono dim xs ellipsis">{[b.author, b.platform].filter(Boolean).join(' · ') || ' '}</span>
                      <Stars value={b.rating} size="sm" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="maker mono">만든이: 김지희</footer>

      {viewing && !editing && (
        <Detail
          book={viewing}
          urls={urls}
          onClose={() => setViewing(null)}
          onEdit={() => setEditing(viewing)}
          onDelete={() => void onDelete(viewing)}
        />
      )}
      {editing && (
        <Editor
          book={editing === 'new' ? null : editing}
          urls={urls}
          onClose={() => setEditing(null)}
          onSaved={(b) => void onSaved(b)}
        />
      )}
    </div>
  )
}
