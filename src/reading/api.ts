import { supabase } from '../lib/supabase'

/**
 * 읽은 소설 기록지 — 데이터 읽기·쓰기.
 *
 * 표 public.reading_log 와 표지 저장소 reading-covers 는 "본인만" 규칙(RLS)이라
 * 로그인한 사람 자기 기록만 보이고 고칠 수 있다. 로그인 안 하면 아무것도 안 보인다.
 */

export type Status = 'reading' | 'done' | 'dropped'

export const STATUS_LABEL: Record<Status, string> = {
  reading: '읽는 중',
  done: '완독',
  dropped: '하차',
}

export type Book = {
  id: string
  title: string
  author: string | null
  platform: string | null
  status: Status
  rating: number | null
  genres: string[]
  recorded_on: string // YYYY-MM-DD
  summary: string | null
  review: string | null
  quotes: string | null
  spoiler: boolean
  /** 저장소 경로(본인 폴더/파일) 또는 http 로 시작하는 바깥 그림 주소. 첫 번째가 대표 표지 */
  covers: string[]
  created_at: string
  updated_at: string
}

export type BookInput = Omit<Book, 'id' | 'created_at' | 'updated_at'>

const TABLE = 'reading_log'
const BUCKET = 'reading-covers'

export async function listBooks(): Promise<Book[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .order('recorded_on', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []) as Book[]
}

export async function saveBook(input: BookInput, id?: string): Promise<Book> {
  const query = id
    ? supabase.from(TABLE).update(input).eq('id', id).select().single()
    : supabase.from(TABLE).insert(input).select().single()
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data as Book
}

export async function deleteBook(book: Book): Promise<void> {
  const { error } = await supabase.from(TABLE).delete().eq('id', book.id)
  if (error) throw new Error(error.message)
  const paths = book.covers.filter((c) => !isExternal(c))
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths)
}

/** 저장소에서 지울 표지(수정하다 뺀 그림) */
export async function removeCoverFiles(paths: string[]): Promise<void> {
  const own = paths.filter((c) => !isExternal(c))
  if (own.length) await supabase.storage.from(BUCKET).remove(own)
}

export const isExternal = (c: string) => /^https?:\/\//i.test(c)

/** 큰 사진은 긴 변 1400px JPEG 로 줄여서 올린다. 줄이기 실패(예: HEIC)면 원본 그대로. */
async function shrink(file: File): Promise<Blob> {
  if (file.type === 'image/gif') return file
  try {
    const bmp = await createImageBitmap(file)
    const max = 1400
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
    if (scale === 1 && file.size < 600_000) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    bmp.close()
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.86))
    return blob ?? file
  } catch {
    return file
  }
}

export async function uploadCover(file: File): Promise<string> {
  const { data: u } = await supabase.auth.getUser()
  if (!u.user) throw new Error('로그인이 필요합니다.')
  const blob = await shrink(file)
  const type = blob.type || file.type
  if (!/^image\/(jpeg|png|webp|gif)$/.test(type)) {
    throw new Error('JPG, PNG, WEBP, GIF 그림만 올릴 수 있어요.')
  }
  const ext = type.split('/')[1].replace('jpeg', 'jpg')
  const path = `${u.user.id}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: type })
  if (error) throw new Error(error.message)
  return path
}

/** 비공개 저장소라 그림 주소를 1시간짜리 서명 주소로 받아 온다 */
const urlCache = new Map<string, { url: string; until: number }>()

export async function coverUrls(paths: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  const need: string[] = []
  const now = Date.now()
  for (const p of paths) {
    if (isExternal(p)) out[p] = p
    else {
      const hit = urlCache.get(p)
      if (hit && hit.until > now) out[p] = hit.url
      else need.push(p)
    }
  }
  if (need.length) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(need, 3600)
    for (const row of data ?? []) {
      if (row.signedUrl && row.path) {
        out[row.path] = row.signedUrl
        urlCache.set(row.path, { url: row.signedUrl, until: now + 50 * 60 * 1000 })
      }
    }
  }
  return out
}

/**
 * 카카오(다음) 책 검색. Supabase 서버 기능 book-search 를 거쳐 부른다(열쇠는 서버에만 있음).
 * 종이책·e북 위주라 책으로 안 나온 연재 웹소설은 안 나올 수 있다.
 */
export type BookHit = {
  title: string
  authors: string
  publisher: string
  description: string
  /** 표지(가능하면 큰 그림) */
  cover: string | null
  published: string
}

export class SearchError extends Error {
  constructor(public code: 'no_key' | 'failed', message: string) {
    super(message)
  }
}

export async function searchBooks(q: string): Promise<BookHit[]> {
  const { data, error } = await supabase.functions.invoke('book-search', { body: { query: q } })
  if (error) {
    let code = ''
    try {
      const ctx = (error as { context?: Response }).context
      if (ctx && typeof ctx.json === 'function') code = ((await ctx.json()) as { error?: string }).error ?? ''
    } catch {
      /* 무시 */
    }
    if (code === 'no_key') throw new SearchError('no_key', '책 검색 열쇠가 아직 설정되지 않았어요.')
    throw new SearchError('failed', '책 검색이 지금 안 돼요.')
  }
  const items = ((data as { items?: (BookHit & { thumbnail?: string | null })[] })?.items ?? []).map((h) => ({
    title: h.title,
    authors: h.authors,
    publisher: h.publisher,
    description: h.description,
    cover: h.cover || h.thumbnail || null,
    published: h.published,
  }))
  return items
}
