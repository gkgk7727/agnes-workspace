/**
 * 화면에서 쓰는 사이트 한 건의 모양.
 * 실제 내용은 Supabase 데이터베이스에 있고, 이 파일에는 형식만 남아 있다.
 * (예전에는 여기에 목록이 고정돼 있었지만, 이제 데이터베이스가 원본이다)
 */
export type Bookmark = {
  id: string
  title: string
  url: string
  /** 보관함 이름 */
  category: string
  description?: string
  memo?: string
  image?: string
  tags?: string[]
}

/** 다른 보관함을 지웠을 때 사이트가 모이는 기본 보관함의 처음 이름 */
export const FALLBACK_CATEGORY = '기타'
