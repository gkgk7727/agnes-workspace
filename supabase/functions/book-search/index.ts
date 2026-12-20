// 읽은 소설 기록지 — 카카오(다음) 책 검색 중계.
// 카카오 REST API 키는 Supabase 비밀값 KAKAO_REST_KEY 에만 두고 브라우저에는 내보내지 않는다.
// 로그인한 사람만 부를 수 있다(verify_jwt).

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

type KakaoDoc = {
  title: string
  contents: string
  authors: string[]
  translators: string[]
  publisher: string
  thumbnail: string
  isbn: string
  url: string
  datetime: string
}

/** 카카오 썸네일 주소 안의 fname(원본 그림)을 꺼낸다. 실제로 열리는지 확인되면 그걸 쓰고, 아니면 썸네일 그대로. */
async function bestCover(thumb: string): Promise<string> {
  if (!thumb) return ''
  try {
    const fname = new URL(thumb).searchParams.get('fname')
    if (!fname) return thumb
    const big = fname.replace(/^http:/, 'https:')
    const ctl = new AbortController()
    const t = setTimeout(() => ctl.abort(), 2500)
    const res = await fetch(big, { method: 'HEAD', signal: ctl.signal })
    clearTimeout(t)
    const type = res.headers.get('content-type') ?? ''
    return res.ok && type.startsWith('image/') ? big : thumb
  } catch {
    return thumb
  }
}

async function kakao(key: string, query: string, byTitle: boolean): Promise<KakaoDoc[]> {
  const u = new URL('https://dapi.kakao.com/v3/search/book')
  u.searchParams.set('query', query)
  u.searchParams.set('size', '10')
  if (byTitle) u.searchParams.set('target', 'title')
  const res = await fetch(u, { headers: { Authorization: `KakaoAK ${key}` } })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`kakao ${res.status}: ${text.slice(0, 200)}`)
  }
  const data = (await res.json()) as { documents?: KakaoDoc[] }
  return data.documents ?? []
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'method' }, 405)

  const key = Deno.env.get('KAKAO_REST_KEY')
  if (!key) return json({ error: 'no_key' }, 503)

  let query = ''
  try {
    query = String(((await req.json()) as { query?: unknown }).query ?? '').trim()
  } catch {
    return json({ error: 'bad_request' }, 400)
  }
  if (query.length < 1 || query.length > 100) return json({ error: 'bad_query' }, 400)

  try {
    let docs = await kakao(key, query, true)
    if (!docs.length) docs = await kakao(key, query, false)
    const items = await Promise.all(
      docs.slice(0, 8).map(async (d) => ({
        title: d.title,
        authors: d.authors.join(', '),
        translators: d.translators.join(', '),
        publisher: d.publisher,
        description: d.contents,
        thumbnail: d.thumbnail || null,
        cover: d.thumbnail ? await bestCover(d.thumbnail) : null,
        isbn: d.isbn,
        url: d.url,
        published: d.datetime ? d.datetime.slice(0, 10) : '',
      })),
    )
    return json({ items })
  } catch (e) {
    const msg = (e as Error).message
    const status = /kakao 401|kakao 403/.test(msg) ? 502 : 500
    return json({ error: 'kakao_failed', detail: msg }, status)
  }
})
