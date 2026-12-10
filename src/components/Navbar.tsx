type Props = {
  isAdmin: boolean
  ready: boolean
  onLoginClick: () => void
  onLogout: () => void
}

/** 우상단 단추 — 히어로의 알약 버튼과 같은 형태 */
const adminBtn =
  'rounded-full border border-black/15 bg-white/70 px-4 py-[0.35em] text-[13px] whitespace-nowrap text-black backdrop-blur-sm transition-colors duration-200 hover:bg-black hover:text-white sm:text-[14px]'

export default function Navbar({ isAdmin, ready, onLoginClick, onLogout }: Props) {
  return (
    <header className="fixed top-0 left-0 z-10 flex w-full items-center px-5 py-4 sm:px-8 sm:py-5">
      {/* 가운데 제목 — 오른쪽 단추가 있어도 화면 정중앙에 오도록 따로 띄운다 */}
      <a
        href="#top"
        className="absolute left-1/2 -translate-x-1/2 text-[21px] tracking-tight text-black transition-opacity hover:opacity-60 sm:text-[26px]"
        style={{ fontFamily: 'var(--font-heading)' }}
      >
        Agnes의 작업공간
      </a>

      <div className="ml-auto">
        {!ready ? null : isAdmin ? (
          <button type="button" onClick={onLogout} className={adminBtn}>
            로그아웃
          </button>
        ) : (
          <button type="button" onClick={onLoginClick} className={adminBtn}>
            관리자 로그인
          </button>
        )}
      </div>
    </header>
  )
}
