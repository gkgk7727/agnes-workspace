import { useState } from 'react'
import { createPortal } from 'react-dom'

type Props = {
  categories: string[]
  /** 다른 보관함을 지웠을 때 사이트가 모이는 보관함 — 이것만 삭제할 수 없다 */
  fallback: string
  countOf: (category: string) => number
  onAdd: (name: string) => void
  onRename: (from: string, to: string) => void
  onRemove: (name: string) => void
  onMove: (name: string, dir: -1 | 1) => void
  onClose: () => void
}

export default function CategoryManager({
  categories,
  fallback,
  countOf,
  onAdd,
  onRename,
  onRemove,
  onMove,
  onClose,
}: Props) {
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [fresh, setFresh] = useState('')

  const iconBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-full text-black/35 transition-colors hover:bg-black/[0.06] hover:text-black disabled:pointer-events-none disabled:opacity-25'

  const commit = (name: string) => {
    const next = draft.trim()
    if (next && next !== name) onRename(name, next)
    setEditing(null)
  }

  return createPortal(
    <div
      className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="보관함 관리"
        className="modal-in max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              className="text-[22px] text-black sm:text-[26px]"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              보관함 관리
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-black/50">
              이름을 눌러 바꾸거나 ↑↓로 순서를 옮길 수 있습니다. 기본으로 들어 있는 보관함
              이름도 모두 바꿀 수 있습니다. 보관함을 지우면 그 안의 사이트는 ‘{fallback}’으로
              옮겨집니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="-mt-1 -mr-1 shrink-0 rounded-full p-2 text-black/50 transition-colors hover:bg-black/5 hover:text-black"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          </button>
        </div>

        <ul className="mt-6 divide-y divide-black/[0.07] border-y border-black/[0.07]">
          {categories.map((name, i) => {
            const count = countOf(name)
            return (
              <li key={name} className="flex items-center gap-2 py-2.5">
                <span className="w-7 shrink-0 text-[12px] tabular-nums text-black/25">
                  {String(i + 1).padStart(2, '0')}
                </span>

                {editing === name ? (
                  <input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={() => commit(name)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commit(name)
                      if (e.key === 'Escape') setEditing(null)
                    }}
                    className="min-w-0 flex-1 rounded-xl border border-black bg-white px-3 py-1.5 text-[15px] text-black outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(name)
                      setDraft(name)
                    }}
                    className="min-w-0 flex-1 truncate py-1.5 text-left text-[15px] text-black transition-opacity hover:opacity-55"
                    title="이름 바꾸기"
                  >
                    {name}
                    <span className="ml-2 text-[12px] text-black/30">{count}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onMove(name, -1)}
                  disabled={i === 0}
                  aria-label={`${name} 위로`}
                  className={iconBtn}
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => onMove(name, 1)}
                  disabled={i === categories.length - 1}
                  aria-label={`${name} 아래로`}
                  className={iconBtn}
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const msg =
                      count > 0
                        ? `‘${name}’ 보관함을 지우고 사이트 ${count}건을 ‘${fallback}’으로 옮길까요?`
                        : `‘${name}’ 보관함을 지울까요?`
                    if (confirm(msg)) onRemove(name)
                  }}
                  disabled={name === fallback}
                  aria-label={`${name} 삭제`}
                  title={
                    name === fallback
                      ? '다른 보관함을 지울 때 사이트가 모이는 곳이라 지울 수 없습니다 (이름은 바꿀 수 있습니다)'
                      : '삭제'
                  }
                  className={iconBtn}
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            onAdd(fresh)
            setFresh('')
          }}
          className="mt-5 flex gap-2"
        >
          <input
            value={fresh}
            onChange={(e) => setFresh(e.target.value)}
            placeholder="새 보관함 이름"
            className="min-w-0 flex-1 rounded-full border border-black/12 bg-white px-5 py-2.5 text-[15px] text-black outline-none transition-colors placeholder:text-black/30 focus:border-black"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-black px-6 py-2.5 text-[14px] text-white transition-colors duration-200 hover:bg-black/80"
          >
            추가
          </button>
        </form>

        <div className="mt-7">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-black/15 px-6 py-[0.55em] text-[14px] text-black transition-colors duration-200 hover:bg-black hover:text-white"
          >
            닫기
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
