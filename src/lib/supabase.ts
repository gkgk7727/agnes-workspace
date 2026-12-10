import { createClient } from '@supabase/supabase-js'

/**
 * Supabase 연결 정보.
 *
 * 아래 두 값은 공개해도 되는 값이다. 브라우저로 내려가도 안전하도록 설계돼 있고,
 * 실제 보호는 데이터베이스 쪽 규칙(RLS)이 한다 — 로그인하지 않으면 읽기만 되고 못 고친다.
 *
 * 절대 여기에 넣으면 안 되는 것: Secret key / service_role 키.
 * 그 키는 모든 규칙을 무시하므로 브라우저로 내려가면 안 된다.
 */
const SUPABASE_URL = 'https://xdnxztytkqemjrjbqnyk.supabase.co'
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_1uKWvxOaHPx_jpYnSdaXGQ_6Qkz28Yd'

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})

/** 데이터베이스의 보관함 한 줄 */
export type ShelfRow = {
  id: string
  name: string
  position: number
  is_fallback: boolean
}

/** 데이터베이스의 사이트 한 줄 */
export type SiteRow = {
  id: string
  shelf_id: string | null
  title: string
  url: string
  description: string | null
  memo: string | null
  image: string | null
  tags: string[] | null
  position: number
}
