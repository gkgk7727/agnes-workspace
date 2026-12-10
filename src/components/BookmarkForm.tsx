import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { FALLBACK_CATEGORY, type Bookmark } from '../data/bookmarks'

type Props = {
  initial?: Bookmark | null
  categories: string[]
  onCancel: () => void
  onSubmit: (value: Bookmark | Omit<Bookmark, 'id'>) => void
}

const NEW_CATEGORY = '__new__'

const field =
  'w-full rounded-2xl border border-black/12 bg-white px-4 py-3 text-[15px] text-black outline-none transition-colors placeholder:text-black/30 focus:border-black'

const label = 'block text-[12px] tracking-wide text-black/50 uppercase mb-1.5'

function normalizeUrl(raw: string) {
  const v = raw.trim()
  if (!v) return v
  return /^https?:\/\//i.test(v) ? v : `https://${v}`
}

export default function BookmarkForm({ initial, categories, onCancel, onSubmit }: Props) {
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [category, setCategory] = useState(FALLBACK_CATEGORY)
  const [newCategory, setNewCategory] = useState('')
  const [description, setDescription] = useState('')
  const [memo, setMemo] = useState('')
  const [image, setImage] = useState('')
  const [tags, setTags] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setTitle(initial?.title ?? '')
    setUrl(initial?.url ?? '')
    setCategory(initial?.category ?? categories[0] ?? FALLBACK_CATEGORY)
    setNewCategory('')
    setDescription(initial?.description ?? '')
    setMemo(initial?.memo ?? '')
    setImage(initial?.image ?? '')
    setTags((initial?.tags ?? []).join(', '))
    setError('')
  }, [initial, categories])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const finalUrl = normalizeUrl(url)
    const finalCategory =
      category === NEW_CATEGORY ? newCategory.trim() : category.trim() || FALLBACK_CATEGORY

    if (!title.trim()) return setError('이름을 입력해 주세요.')
    if (!finalUrl) return setError('주소를 입력해 주세요.')
    try {
      new URL(finalUrl)
    } catch {
      return setError('주소 형식이 올바르지 않습니다.')
    }
    if (category === NEW_CATEGORY && !finalCategory) {
      return setError('새 보관함 이름을 입력해 주세요.')
    }

    const value = {
      title: title.trim(),
      url: finalUrl,
      category: finalCategory,
      description: description.trim() || undefined,
      memo: memo.trim() || undefined,
      image: image.trim() || undefined,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    }

    onSubmit(initial ? { ...value, id: initial.id } : value)
  }

  return createPortal(
    <div
      className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onCancel}
      role="presentation"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="modal-in max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8"
      >
        <h2
          className="text-[22px] text-black sm:text-[26px]"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          {initial ? '사이트 수정' : '사이트 추가'}
        </h2>

        <div className="mt-6 space-y-4">
          <div>
            <label className={label} htmlFor="bf-title">
              이름 *
            </label>
            <input
              id="bf-title"
              className={field}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 국가법령정보센터"
            />
          </div>

          <div>
            <label className={label} htmlFor="bf-url">
              주소 *
            </label>
            <input
              id="bf-url"
              className={field}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="www.law.go.kr"
            />
          </div>

          <div>
            <label className={label} htmlFor="bf-category">
              보관함 *
            </label>
            <select
              id="bf-category"
              className={`${field} appearance-none bg-[length:10px] bg-[right_1.1rem_center] bg-no-repeat pr-10`}
              style={{
                backgroundImage:
                  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6' fill='none' stroke='black' stroke-width='1.2'><path d='M1 1l4 4 4-4'/></svg>\")",
              }}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value={NEW_CATEGORY}>+ 새 보관함 만들기…</option>
            </select>

            {category === NEW_CATEGORY && (
              <input
                autoFocus
                className={`${field} mt-2`}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="새 보관함 이름"
              />
            )}
          </div>

          <div>
            <label className={label} htmlFor="bf-desc">
              한 줄 설명
            </label>
            <input
              id="bf-desc"
              className={field}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="목록과 요약창에 함께 표시됩니다"
            />
          </div>

          <div>
            <label className={label} htmlFor="bf-memo">
              메모
            </label>
            <textarea
              id="bf-memo"
              className={`${field} min-h-[90px] resize-y`}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="나중에 볼 때 도움이 될 내용"
            />
          </div>

          <div>
            <label className={label} htmlFor="bf-image">
              대표 이미지 주소 (선택)
            </label>
            <input
              id="bf-image"
              className={field}
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="비워두면 사이트 아이콘을 사용합니다"
            />
          </div>

          <div>
            <label className={label} htmlFor="bf-tags">
              태그 (쉼표로 구분)
            </label>
            <input
              id="bf-tags"
              className={field}
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="법령, 공식"
            />
          </div>
        </div>

        {error && <p className="mt-4 text-[13px] text-red-600">{error}</p>}

        <div className="mt-7 flex items-center gap-2">
          <button
            type="submit"
            className="rounded-full bg-black px-6 py-[0.55em] text-[14px] text-white transition-colors duration-200 hover:bg-black/80"
          >
            {initial ? '저장' : '추가'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-black/15 px-6 py-[0.55em] text-[14px] text-black transition-colors duration-200 hover:bg-black hover:text-white"
          >
            취소
          </button>
        </div>
      </form>
    </div>,
    document.body,
  )
}
