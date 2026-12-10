import { useCallback, useEffect, useMemo, useState } from 'react'
import { FALLBACK_CATEGORY, type Bookmark } from '../data/bookmarks'
import { supabase, type ShelfRow, type SiteRow } from '../lib/supabase'

type Shelf = { id: string; name: string; position: number; isFallback: boolean }

function toBookmark(row: SiteRow, shelfName: string): Bookmark {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    category: shelfName,
    description: row.description ?? undefined,
    memo: row.memo ?? undefined,
    image: row.image ?? undefined,
    tags: row.tags ?? [],
  }
}

export function useBookmarks() {
  const [shelves, setShelves] = useState<Shelf[]>([])
  const [rows, setRows] = useState<SiteRow[]>([])
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /** 데이터베이스에서 전부 다시 읽어온다 */
  const reload = useCallback(async () => {
    const [shelfRes, siteRes] = await Promise.all([
      supabase.from('shelves').select('*').order('position'),
      supabase.from('sites').select('*').order('position'),
    ])

    if (shelfRes.error || siteRes.error) {
      setError(
        '목록을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요. ' +
          '(무료 요금제는 한동안 아무도 안 들어오면 데이터베이스가 잠시 멈출 수 있습니다)',
      )
      setReady(true)
      return
    }

    setError(null)
    setShelves(
      (shelfRes.data as ShelfRow[]).map((s) => ({
        id: s.id,
        name: s.name,
        position: s.position,
        isFallback: s.is_fallback,
      })),
    )
    setRows(siteRes.data as SiteRow[])
    setReady(true)
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const nameById = useMemo(() => {
    const m = new Map<string, string>()
    for (const s of shelves) m.set(s.id, s.name)
    return m
  }, [shelves])

  const idByName = useMemo(() => {
    const m = new Map<string, string>()
    for (const s of shelves) m.set(s.name, s.id)
    return m
  }, [shelves])

  const bookmarks = useMemo<Bookmark[]>(
    () => rows.map((r) => toBookmark(r, (r.shelf_id && nameById.get(r.shelf_id)) || FALLBACK_CATEGORY)),
    [rows, nameById],
  )

  const categories = useMemo(() => shelves.map((s) => s.name), [shelves])

  const fallback = useMemo(
    () => shelves.find((s) => s.isFallback)?.name ?? shelves[shelves.length - 1]?.name ?? FALLBACK_CATEGORY,
    [shelves],
  )

  const countOf = useCallback(
    (category: string) => bookmarks.filter((b) => b.category === category).length,
    [bookmarks],
  )

  /** 없는 보관함이면 새로 만들고 id를 돌려준다 */
  const ensureShelf = useCallback(
    async (name: string): Promise<string | null> => {
      const existing = idByName.get(name)
      if (existing) return existing
      const nextPos = shelves.length ? Math.max(...shelves.map((s) => s.position)) + 1 : 1
      const { data, error: e } = await supabase
        .from('shelves')
        .insert({ name, position: nextPos, is_fallback: false })
        .select('id')
        .single()
      if (e) {
        setError(`보관함 '${name}'을 만들지 못했습니다: ${e.message}`)
        return null
      }
      return (data as { id: string }).id
    },
    [idByName, shelves],
  )

  /* ---------- 사이트 ---------- */

  const add = useCallback(
    async (bm: Omit<Bookmark, 'id'>) => {
      const shelfId = await ensureShelf(bm.category)
      if (!shelfId) return
      const same = rows.filter((r) => r.shelf_id === shelfId)
      const nextPos = same.length ? Math.max(...same.map((r) => r.position)) + 1 : 1
      const { error: e } = await supabase.from('sites').insert({
        shelf_id: shelfId,
        title: bm.title,
        url: bm.url,
        description: bm.description ?? null,
        memo: bm.memo ?? null,
        image: bm.image ?? null,
        tags: bm.tags ?? [],
        position: nextPos,
      })
      if (e) setError(`추가하지 못했습니다: ${e.message}`)
      await reload()
    },
    [ensureShelf, rows, reload],
  )

  const update = useCallback(
    async (bm: Bookmark) => {
      const shelfId = await ensureShelf(bm.category)
      if (!shelfId) return
      const { error: e } = await supabase
        .from('sites')
        .update({
          shelf_id: shelfId,
          title: bm.title,
          url: bm.url,
          description: bm.description ?? null,
          memo: bm.memo ?? null,
          image: bm.image ?? null,
          tags: bm.tags ?? [],
        })
        .eq('id', bm.id)
      if (e) setError(`수정하지 못했습니다: ${e.message}`)
      await reload()
    },
    [ensureShelf, reload],
  )

  const remove = useCallback(
    async (id: string) => {
      const { error: e } = await supabase.from('sites').delete().eq('id', id)
      if (e) setError(`삭제하지 못했습니다: ${e.message}`)
      await reload()
    },
    [reload],
  )

  /* ---------- 보관함 ---------- */

  const addCategory = useCallback(
    async (name: string) => {
      const value = name.trim()
      if (!value || idByName.has(value)) return
      await ensureShelf(value)
      await reload()
    },
    [ensureShelf, idByName, reload],
  )

  /** 이름만 바꾸면 그 안의 사이트는 자동으로 따라온다 (사이트가 이름이 아닌 번호로 연결돼 있어서) */
  const renameCategory = useCallback(
    async (from: string, to: string) => {
      const next = to.trim()
      const id = idByName.get(from)
      if (!next || !id || next === from || idByName.has(next)) return
      const { error: e } = await supabase.from('shelves').update({ name: next }).eq('id', id)
      if (e) setError(`이름을 바꾸지 못했습니다: ${e.message}`)
      await reload()
    },
    [idByName, reload],
  )

  /** 보관함을 지우고, 안에 있던 사이트는 기본 보관함으로 옮긴다 */
  const removeCategory = useCallback(
    async (name: string) => {
      const id = idByName.get(name)
      const fallbackId = shelves.find((s) => s.isFallback)?.id
      if (!id || !fallbackId || id === fallbackId) return

      const moving = rows.filter((r) => r.shelf_id === id)
      if (moving.length) {
        const { error: moveErr } = await supabase
          .from('sites')
          .update({ shelf_id: fallbackId })
          .eq('shelf_id', id)
        if (moveErr) {
          setError(`사이트를 옮기지 못했습니다: ${moveErr.message}`)
          await reload()
          return
        }
      }
      const { error: e } = await supabase.from('shelves').delete().eq('id', id)
      if (e) setError(`보관함을 지우지 못했습니다: ${e.message}`)
      await reload()
    },
    [idByName, shelves, rows, reload],
  )

  const moveCategory = useCallback(
    async (name: string, dir: -1 | 1) => {
      const i = shelves.findIndex((s) => s.name === name)
      const j = i + dir
      if (i < 0 || j < 0 || j >= shelves.length) return
      const a = shelves[i]
      const b = shelves[j]
      const [{ error: e1 }, { error: e2 }] = await Promise.all([
        supabase.from('shelves').update({ position: b.position }).eq('id', a.id),
        supabase.from('shelves').update({ position: a.position }).eq('id', b.id),
      ])
      if (e1 || e2) setError('순서를 바꾸지 못했습니다.')
      await reload()
    },
    [shelves, reload],
  )

  /* ---------- 백업 ---------- */

  const exportJson = useCallback(() => {
    const payload = {
      version: 3,
      exportedAt: new Date().toISOString(),
      shelves: shelves.map((s) => ({ name: s.name, position: s.position, isFallback: s.isFallback })),
      sites: bookmarks.map((b) => ({
        title: b.title,
        url: b.url,
        category: b.category,
        description: b.description ?? null,
        memo: b.memo ?? null,
        image: b.image ?? null,
        tags: b.tags ?? [],
      })),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    // 파일명은 ASCII로 — 일부 브라우저가 한글 파일명을 버린다
    a.download = `bookmarks-${new Date().toISOString().slice(0, 10)}.json`
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, [shelves, bookmarks])

  /** 백업 파일의 사이트를 지금 목록에 더한다 (기존 내용은 지우지 않는다) */
  const importJson = useCallback(
    async (file: File) => {
      const parsed = JSON.parse(await file.text()) as {
        shelves?: { name: string }[]
        sites?: { title: string; url: string; category?: string }[]
        categories?: string[]
        added?: { title: string; url: string; category?: string }[]
      }

      // 새 형식(version 3)과 예전 형식을 모두 받아들인다
      const shelfNames = parsed.shelves?.map((s) => s.name) ?? parsed.categories ?? []
      const siteList = parsed.sites ?? parsed.added ?? []

      for (const name of shelfNames) {
        if (name && !idByName.has(name)) await ensureShelf(name)
      }

      const existing = new Set(bookmarks.map((b) => `${b.title}|${b.url}`))
      for (const s of siteList) {
        if (!s?.title || !s?.url) continue
        if (existing.has(`${s.title}|${s.url}`)) continue
        const shelfId = await ensureShelf(s.category || fallback)
        if (!shelfId) continue
        await supabase.from('sites').insert({
          shelf_id: shelfId,
          title: s.title,
          url: s.url,
          description: (s as { description?: string }).description ?? null,
          memo: (s as { memo?: string }).memo ?? null,
          image: (s as { image?: string }).image ?? null,
          tags: (s as { tags?: string[] }).tags ?? [],
          position: 999,
        })
      }
      await reload()
    },
    [ensureShelf, idByName, bookmarks, fallback, reload],
  )

  return {
    bookmarks,
    categories,
    fallback,
    countOf,
    ready,
    error,
    reload,
    add,
    update,
    remove,
    addCategory,
    renameCategory,
    removeCategory,
    moveCategory,
    exportJson,
    importJson,
  }
}
