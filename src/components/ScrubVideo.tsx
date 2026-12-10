import { useEffect, useRef, useState } from 'react'

const VIDEO_SRC =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260530_042513_df96a13b-6155-4f6e-8b93-c9dee66fba08.mp4'

const SENSITIVITY = 0.8

/**
 * 전체화면 배경 영상.
 * 자동재생하지 않고, 마우스의 좌우 이동량만큼 앞뒤로 감긴다.
 */
export default function ScrubVideo() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  const targetTimeRef = useRef(0)
  const seekingRef = useRef(false)
  const prevXRef = useRef<number | null>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    // 실제 seek 실행 — 진행 중이면 중복 요청하지 않는다(seek 폭주 방지)
    const applySeek = () => {
      if (seekingRef.current) return
      const duration = video.duration
      if (!duration || Number.isNaN(duration)) return
      const target = targetTimeRef.current
      if (Math.abs(target - video.currentTime) < 0.01) return
      seekingRef.current = true
      video.currentTime = target
    }

    const handleSeeked = () => {
      seekingRef.current = false
      // 그 사이에 목표 지점이 더 움직였으면 이어서 따라간다
      if (Math.abs(targetTimeRef.current - video.currentTime) > 0.01) {
        applySeek()
      }
    }

    const handleMouseMove = (e: MouseEvent) => {
      const duration = video.duration
      if (!duration || Number.isNaN(duration)) return

      if (prevXRef.current === null) {
        prevXRef.current = e.clientX
        return
      }

      const delta = e.clientX - prevXRef.current
      prevXRef.current = e.clientX
      if (delta === 0) return

      const offset = (delta / window.innerWidth) * SENSITIVITY * duration
      const next = targetTimeRef.current + offset
      targetTimeRef.current = Math.min(Math.max(next, 0), duration)
      applySeek()
    }

    const handleLoaded = () => {
      targetTimeRef.current = 0
      try {
        video.currentTime = 0
      } catch {
        /* 일부 브라우저에서 메타데이터 직후 seek이 거부될 수 있어 무시 */
      }
    }

    video.addEventListener('loadedmetadata', handleLoaded)
    video.addEventListener('seeked', handleSeeked)
    window.addEventListener('mousemove', handleMouseMove)

    return () => {
      video.removeEventListener('loadedmetadata', handleLoaded)
      video.removeEventListener('seeked', handleSeeked)
      window.removeEventListener('mousemove', handleMouseMove)
    }
  }, [])

  return (
    <>
      {/* 영상을 못 불러오는 환경(코덱 미지원·오프라인)에서도 흰 배경 위 흰 글자가 되지 않도록 */}
      {failed && (
        <div
          className="fixed inset-0 z-0"
          style={{ background: 'linear-gradient(135deg, #d9d9d9 0%, #8e8e8e 55%, #4a4a4a 100%)' }}
          aria-hidden="true"
        />
      )}
      <video
        ref={videoRef}
        src={VIDEO_SRC}
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        onError={() => setFailed(true)}
        className="fixed inset-0 z-0 h-full w-full object-cover"
        style={{ objectPosition: '70% center' }}
      />
    </>
  )
}
