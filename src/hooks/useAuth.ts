import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

/**
 * 로그인 상태. 로그인한 사람만 추가·수정·삭제 기능이 화면에 나타난다.
 * 실제 차단은 데이터베이스 규칙이 하므로, 화면을 속여도 데이터는 바뀌지 않는다.
 */
export function useAuth() {
  const [email, setEmail] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let alive = true

    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return
      setEmail(data.session?.user.email ?? null)
      setReady(true)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user.email ?? null)
    })

    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [])

  /** 맞으면 null, 틀리면 사람이 읽을 수 있는 오류 문구 */
  const signIn = useCallback(async (mail: string, password: string): Promise<string | null> => {
    const { error } = await supabase.auth.signInWithPassword({ email: mail, password })
    if (!error) return null
    if (/invalid login credentials/i.test(error.message)) {
      return '이메일 또는 비밀번호가 맞지 않습니다.'
    }
    if (/email not confirmed/i.test(error.message)) {
      return '계정이 아직 승인되지 않았습니다. Supabase에서 Auto Confirm을 켜주세요.'
    }
    return `로그인에 실패했습니다: ${error.message}`
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  return { ready, email, isAdmin: email !== null, signIn, signOut }
}
