import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

type Props = {
  onClose: () => void
  onSignIn: (email: string, password: string) => Promise<string | null>
}

const field =
  'w-full rounded-2xl border border-black/12 bg-white px-4 py-3 text-[15px] text-black outline-none transition-colors placeholder:text-black/30 focus:border-black'

const label = 'block text-[12px] tracking-wide text-black/50 uppercase mb-1.5'

export default function LoginPanel({ onClose, onSignIn }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.trim()) return setError('이메일을 입력해 주세요.')
    if (!password) return setError('비밀번호를 입력해 주세요.')

    setBusy(true)
    const message = await onSignIn(email.trim(), password)
    setBusy(false)
    if (message) {
      setError(message)
      setPassword('')
      return
    }
    onClose()
  }

  return createPortal(
    <div
      className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label="관리자 로그인"
        className="modal-in w-full max-w-sm rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8"
      >
        <h2
          className="text-[22px] text-black sm:text-[26px]"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          관리자 로그인
        </h2>

        <p className="mt-2 text-[13px] leading-relaxed text-black/50">
          로그인하면 사이트 추가·수정·삭제 기능이 나타납니다. 다른 사람은 목록을 볼 수만 있습니다.
        </p>

        <div className="mt-6 space-y-4">
          <div>
            <label className={label} htmlFor="login-email">
              이메일
            </label>
            <input
              id="login-email"
              type="email"
              autoFocus
              autoComplete="username"
              className={field}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className={label} htmlFor="login-pw">
              비밀번호
            </label>
            <input
              id="login-pw"
              type="password"
              autoComplete="current-password"
              className={field}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        {error && <p className="mt-4 text-[13px] leading-relaxed text-red-600">{error}</p>}

        <div className="mt-7 flex items-center gap-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-black px-6 py-[0.55em] text-[14px] text-white transition-colors duration-200 hover:bg-black/80 disabled:opacity-50"
          >
            {busy ? '확인 중…' : '로그인'}
          </button>
          <button
            type="button"
            onClick={onClose}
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
