/**
 * 公版书全文库：从本地 JSON 文件按书名加载章节与段落。
 * 文件由 scripts/fetch-books.mjs 生成，位于 src/db/books/。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BOOKS_DIR = path.join(__dirname, 'books')

export interface BookChapter {
  title: string
  paragraphs: string[]
}
export interface BookContent {
  title: string
  chapters: BookChapter[]
}

/** 书库文件里的书名 -> 用户书架里显示的书名 */
const TITLE_ALIASES: Record<string, string> = {
  '三国演义': '三国演义',
  '水浒传': '水浒传',
  '西游记': '西游记',
  '红楼梦': '红楼梦',
  '封神演义': '封神演义',
  '儒林外史': '儒林外史',
  '喻世明言': '喻世明言',
  '警世通言': '警世通言',
  '醒世恒言': '醒世恒言',
  '道德经': '道德经',
}

const cache = new Map<string, BookContent | null>()

/** 按展示书名查找书库正文（找不到返回 null） */
export function findBookContent(title: string): BookContent | null {
  if (cache.has(title)) return cache.get(title)!
  const file = path.join(BOOKS_DIR, `${title}.json`)
  let result: BookContent | null = null
  try {
    if (fs.existsSync(file)) {
      result = JSON.parse(fs.readFileSync(file, 'utf8')) as BookContent
    }
  } catch { /* 文件损坏则忽略 */ }
  cache.set(title, result)
  return result
}

/** 列出书库中可供添加的公版书（供前端“添加经典”使用） */
export function listLibrary(): Array<{ title: string; chapters: number; words: number }> {
  return Object.values(TITLE_ALIASES)
    .map((title) => {
      const content = findBookContent(title)
      if (!content) return null
      const words = content.chapters.reduce(
        (sum, c) => sum + c.paragraphs.reduce((s, p) => s + p.length, 0),
        0
      )
      return { title, chapters: content.chapters.length, words }
    })
    .filter((x): x is { title: string; chapters: number; words: number } => x !== null)
}

/** 把正文序列化成存入数据库的字符串（章节结构） */
export function serializeContent(content: BookContent): string {
  return JSON.stringify(content)
}

/** 兼容旧格式：段落数组 -> 单章节结构 */
export function normalizeContent(raw: string | null): BookContent | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (parsed && Array.isArray(parsed.chapters)) return parsed as BookContent
    if (Array.isArray(parsed)) {
      return { title: '', chapters: [{ title: '正文', paragraphs: parsed }] }
    }
  } catch { /* ignore */ }
  return null
}
