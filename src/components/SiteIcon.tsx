import { useEffect, useState } from 'react'

function hostOf(url: string) {
  try {
    return new URL(url).origin
  } catch {
    return ''
  }
}

type Props = {
  url: string
  title: string
  image?: string
  size?: number
  className?: string
}

/**
 * 대표 이미지가 있으면 그것을, 없으면 해당 사이트의 favicon을,
 * 둘 다 실패하면 첫 글자 모노그램을 보여준다. (외부 API를 쓰지 않는다)
 */
export default function SiteIcon({ url, title, image, size = 40, className = '' }: Props) {
  const origin = hostOf(url)
  const candidates = [image, origin ? `${origin}/favicon.ico` : undefined].filter(
    Boolean,
  ) as string[]

  const [index, setIndex] = useState(0)
  useEffect(() => setIndex(0), [url, image])

  const src = candidates[index]

  if (!src) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-full bg-black text-white ${className}`}
        style={{ width: size, height: size, fontFamily: 'var(--font-heading)' }}
        aria-hidden="true"
      >
        <span style={{ fontSize: size * 0.42 }}>{title.slice(0, 1).toUpperCase()}</span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setIndex((i) => i + 1)}
      className={`shrink-0 rounded-full bg-white object-cover ring-1 ring-black/10 ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
