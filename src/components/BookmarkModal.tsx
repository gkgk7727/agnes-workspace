import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Bookmark } from '../data/bookmarks'
import SiteIcon from './SiteIcon'

type Props = {
  bookmark: Bookmark
  /** 잠금이 풀린 상태에서만 수정·삭제 버튼을 보여준다 */
  canEdit: boolean
  onClose: () => void
  onEdit: (bm: Bookmark) => void
  onDelete: (id: string) => void
}

function prettyUrl(url: string) {
  try {
    const u = new URL(url)
    return u.host + (u.pathname === '/' ? '' : u.pathname)
  } catch {
    return url
  }
}

export default function BookmarkModal({ bookmark, canEdit, onClose, onEdit, onDelete }: Props) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return createPortal(
    <div
      className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={bookmark.title}
        onClick={(e) => e.stopPropagation()}
        className="modal-in max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl outline-none sm:rounded-3xl sm:p-8"
      >
        <div className="flex items-start gap-4">
          <SiteIcon url={bookmark.url} title={bookmark.title} image={bookmark.image} size={48} />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] tracking-wide text-black/45 uppercase">
              {bookmark.category}
            </p>
            <h2
              className="mt-1 text-[24px] leading-tight break-words text-black sm:text-[28px]"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              {bookmark.title}
            </h2>
            <p className="mt-1 text-[13px] break-all text-black/50">{prettyUrl(bookmark.url)}</p>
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

        {bookmark.description && (
          <p className="mt-5 text-[15px] leading-relaxed text-black/75">{bookmark.description}</p>
        )}

        {bookmark.memo && (
          <div className="mt-4 rounded-2xl bg-black/[0.04] p-4">
            <p className="text-[11px] tracking-wide text-black/45 uppercase">메모</p>
            <p className="mt-1 text-[14px] leading-relaxed whitespace-pre-wrap text-black/80">
              {bookmark.memo}
            </p>
          </div>
        )}

        {bookmark.tags && bookmark.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {bookmark.tags.map((t) => (
              <span
                key={t}
                className="rounded-full border border-black/10 px-3 py-[0.2em] text-[12px] text-black/60"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-2">
          <a
            href={bookmark.url}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-[0.55em] text-[14px] text-white transition-colors duration-200 hover:bg-black/80"
          >
            새 탭에서 열기
            <span aria-hidden="true">↗</span>
          </a>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(bookmark.url)}
            className="rounded-full border border-black/15 px-5 py-[0.55em] text-[14px] text-black transition-colors duration-200 hover:bg-black hover:text-white"
          >
            주소 복사
          </button>
          {canEdit && (
            <>
              <button
                type="button"
                onClick={() => onEdit(bookmark)}
                className="rounded-full border border-black/15 px-5 py-[0.55em] text-[14px] text-black transition-colors duration-200 hover:bg-black hover:text-white"
              >
                수정
              </button>
              <button
                type="button"
                onClick={() => {
                  onDelete(bookmark.id)
                  onClose()
                }}
                className="ml-auto rounded-full px-4 py-[0.55em] text-[14px] text-black/40 transition-colors duration-200 hover:text-black"
              >
                삭제
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
