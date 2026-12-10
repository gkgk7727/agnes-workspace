import { useEffect, useState } from 'react'
import { useTypewriter } from '../hooks/useTypewriter'

const TYPED_TEXT = '소중한 작업공간 입니다\n아껴주세요!'

const EMAIL = 'tpghk87@gmail.com'

function CopyIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="3.6" y="3.6" width="7" height="7" rx="1.2" />
      <rect x="1.4" y="1.4" width="7" height="7" rx="1.2" />
    </svg>
  )
}

export default function Hero() {
  const { displayed, done } = useTypewriter(TYPED_TEXT, 38, 600)
  const [pillVisible, setPillVisible] = useState(false)
  const [copied, setCopied] = useState(false)

  // 타이핑이 끝나길 기다리지 않고, 로드 400ms 뒤에 독립적으로 등장
  useEffect(() => {
    const t = setTimeout(() => setPillVisible(true), 400)
    return () => clearTimeout(t)
  }, [])

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* 클립보드 권한이 없는 환경은 조용히 넘어간다 */
    }
  }

  return (
    <section
      id="top"
      className="relative z-[1] flex h-screen flex-col justify-end overflow-hidden px-5 pb-24 sm:px-8 md:justify-center md:px-10 md:pb-0"
    >
      <div className="relative z-10 max-w-xl">
        {/* 1. 타이프라이터 */}
        <p
          className="mb-5 whitespace-pre-line text-black sm:mb-6"
          style={{
            fontSize: 'clamp(22px, 4.6vw, 32px)',
            lineHeight: 1.35,
            fontWeight: 400,
            minHeight: '92px',
          }}
        >
          {displayed}
          {!done && (
            <span className="cursor-blink ml-[2px] inline-block h-[1.1em] w-[2px] bg-black align-middle" />
          )}
        </p>

        {/* 2. 연락처 */}
        <div
          className="flex flex-wrap gap-y-1"
          style={{
            opacity: pillVisible ? 1 : 0,
            transform: pillVisible ? 'translateY(0)' : 'translateY(8px)',
            transition: 'opacity 0.4s ease, transform 0.4s ease',
          }}
        >
          <button
            type="button"
            onClick={copyEmail}
            // 배경 영상의 밝은 프레임에서도 읽히도록 옅은 어두운 판을 깔았다
            className="mx-[0.2em] mb-[0.4em] inline-flex items-center justify-center gap-2 rounded-full border border-white bg-black/25 px-4 py-[0.3em] text-[13px] whitespace-nowrap text-white backdrop-blur-[2px] transition-colors duration-200 hover:bg-white hover:text-black sm:gap-3 sm:px-5 sm:text-[15px]"
          >
            <span>
              연락처: <span className="underline underline-offset-1">{EMAIL}</span>
            </span>
            <CopyIcon />
          </button>

          {copied && (
            <span className="fade-in mx-[0.2em] mb-[0.4em] inline-flex items-center text-[13px] text-white sm:text-[15px]">
              복사했습니다
            </span>
          )}
        </div>
      </div>

      {/* 아래 보관함으로 내려가는 안내 */}
      <a
        href="#hub"
        className="absolute bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-2.5 rounded-full border border-black/15 bg-white/85 px-6 py-3 text-[15px] tracking-tight text-black shadow-sm backdrop-blur-sm transition-colors duration-200 hover:bg-black hover:text-white sm:text-[17px]"
      >
        <span>보관함 열기</span>
        <span aria-hidden="true" className="animate-nudge text-[16px]">
          ↓
        </span>
      </a>
    </section>
  )
}
