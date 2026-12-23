"use client"

/**
 * 读者本地状态仓库（零依赖 · SSR 安全 · 跨组件即时同步）
 * 1) 阅读排版偏好（字号 / 行距 / 字族）
 * 2) 稍后阅读收藏夹（书签）
 * 3) 最近阅读历史（供 ⌘K 快速续读）
 */

export type ReaderFontSize = "sm" | "md" | "lg"
export type ReaderLineHeight = "normal" | "relaxed"
export type ReaderFontFamily = "auto" | "serif" | "sans"

export interface ReaderPrefs {
  fontSize: ReaderFontSize
  lineHeight: ReaderLineHeight
  fontFamily: ReaderFontFamily
}

export interface SavedArticle {
  id: string
  title: string
  titleZh?: string
  category?: string
  readTime?: string
  at: number
}

export const DEFAULT_READER_PREFS: ReaderPrefs = {
  fontSize: "md",
  lineHeight: "normal",
  fontFamily: "auto",
}

const PREFS_KEY = "sl-reader-prefs"
const BOOKMARKS_KEY = "sl-bookmarks"
const RECENT_KEY = "sl-recent-reads"
export const READER_STORE_EVENT = "sl-reader-store"

function emit() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(READER_STORE_EVENT))
  }
}

export function getReaderPrefs(): ReaderPrefs {
  if (typeof window === "undefined") return DEFAULT_READER_PREFS
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return DEFAULT_READER_PREFS
    const parsed = JSON.parse(raw)
    return {
      fontSize: parsed.fontSize === "sm" || parsed.fontSize === "lg" ? parsed.fontSize : "md",
      lineHeight: parsed.lineHeight === "relaxed" ? "relaxed" : "normal",
      fontFamily: parsed.fontFamily === "serif" || parsed.fontFamily === "sans" ? parsed.fontFamily : "auto",
    }
  } catch {
    return DEFAULT_READER_PREFS
  }
}

export function saveReaderPrefs(patch: Partial<ReaderPrefs>): ReaderPrefs {
  const next = { ...getReaderPrefs(), ...patch }
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next))
  } catch {}
  emit()
  return next
}

export function resetReaderPrefs(): ReaderPrefs {
  try {
    localStorage.removeItem(PREFS_KEY)
  } catch {}
  emit()
  return DEFAULT_READER_PREFS
}

export function readerPrefsStyle(prefs: ReaderPrefs): React.CSSProperties {
  const sizeMap: Record<ReaderFontSize, string> = {
    sm: "15px",
    md: "16.5px",
    lg: "18.5px",
  }
  const lhMap: Record<ReaderLineHeight, string> = {
    normal: "1.85",
    relaxed: "2.1",
  }
  return {
    ["--reader-size" as any]: sizeMap[prefs.fontSize],
    ["--reader-lh" as any]: lhMap[prefs.lineHeight],
  }
}

export function getBookmarks(): SavedArticle[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function isBookmarked(id: string): boolean {
  return getBookmarks().some((x) => x.id === id)
}

export function toggleBookmark(item: Omit<SavedArticle, "at">): boolean {
  const list = getBookmarks()
  const exists = list.some((x) => x.id === item.id)
  const next = exists
    ? list.filter((x) => x.id !== item.id)
    : [{ ...item, at: Date.now() }, ...list].slice(0, 30)
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next))
  } catch {}
  emit()
  return !exists
}

export function getRecentReads(): SavedArticle[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function recordRecentRead(item: Omit<SavedArticle, "at">): void {
  if (typeof window === "undefined" || !item.id) return
  const list = getRecentReads().filter((x) => x.id !== item.id)
  const next = [{ ...item, at: Date.now() }, ...list].slice(0, 6)
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {}
  emit()
}
