import { Router } from 'express'
import authMiddleware from '../middleware/auth'
import { db } from '../utils/db'

const router = Router()
router.use(authMiddleware)

interface BookRow {
  id: number
  user_id: number
  title: string
  author: string | null
  cover_url: string | null
  category: string | null
  status: string
  total_pages: number | null
  current_page: number
  created_at: string
  tags?: string[]
}

function attachTags(book: BookRow): BookRow {
  const rows = db
    .prepare('SELECT t.name FROM tags t JOIN book_tags bt ON t.id = bt.tag_id WHERE bt.book_id = ?')
    .all(book.id) as Array<{ name: string }>
  return { ...book, tags: rows.map((r) => r.name) }
}

function syncTags(bookId: number, tags: string[]): void {
  db.prepare('DELETE FROM book_tags WHERE book_id = ?').run(bookId)
  const insertTag = db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)')
  const getTag = db.prepare('SELECT id FROM tags WHERE name = ?')
  const link = db.prepare('INSERT INTO book_tags (book_id, tag_id) VALUES (?, ?)')
  for (const name of tags.map((t) => t.trim()).filter(Boolean)) {
    insertTag.run(name)
    const tag = getTag.get(name) as { id: number }
    link.run(bookId, tag.id)
  }
}

// GET /api/books?q=&category=&status=
router.get('/', (req, res) => {
  const q = (req.query.q as string) || ''
  const category = req.query.category as string | undefined
  const status = req.query.status as string | undefined
  const conditions = ['user_id = @userId', '(title LIKE @q OR author LIKE @q)']
  const params: Record<string, unknown> = { userId: req.userId, q: `%${q}%` }
  if (category) {
    conditions.push('category = @category')
    params.category = category
  }
  if (status) {
    conditions.push('status = @status')
    params.status = status
  }
  const rows = db
    .prepare(`SELECT * FROM books WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC`)
    .all(params) as BookRow[]
  res.json(rows.map(attachTags))
})

// POST /api/books
router.post('/', (req, res) => {
  const { title, author, coverUrl, category, status, totalPages, currentPage, tags } = req.body as {
    title?: string
    author?: string
    coverUrl?: string
    category?: string
    status?: string
    totalPages?: number
    currentPage?: number
    tags?: string[]
  }
  if (!title?.trim()) return res.status(400).json({ error: '书名不能为空' })
  const info = db
    .prepare(`
      INSERT INTO books (user_id, title, author, cover_url, category, status, total_pages, current_page)
      VALUES (@userId, @title, @author, @coverUrl, @category, @status, @totalPages, @currentPage)
    `)
    .run({
      userId: req.userId,
      title: title.trim(),
      author: author || null,
      coverUrl: coverUrl || null,
      category: category || null,
      status: status || 'reading',
      totalPages: totalPages || null,
      currentPage: currentPage || 0,
    })
  const id = Number(info.lastInsertRowid)
  if (Array.isArray(tags)) syncTags(id, tags)
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(id) as BookRow
  res.status(201).json(attachTags(book))
})

// GET /api/books/:id
router.get('/:id', (req, res) => {
  const book = db
    .prepare('SELECT * FROM books WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.userId) as BookRow | undefined
  if (!book) return res.status(404).json({ error: '书籍不存在' })
  const sessions = db
    .prepare('SELECT * FROM reading_sessions WHERE book_id = ? ORDER BY session_date DESC')
    .all(book.id)
  res.json({ ...attachTags(book), sessions })
})

// PUT /api/books/:id
router.put('/:id', (req, res) => {
  const existing = db
    .prepare('SELECT * FROM books WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.userId) as BookRow | undefined
  if (!existing) return res.status(404).json({ error: '书籍不存在' })
  const body = req.body as {
    title?: string
    author?: string | null
    coverUrl?: string | null
    category?: string | null
    status?: string
    totalPages?: number | null
    currentPage?: number
    tags?: string[]
  }
  const merged = {
    id: existing.id,
    title: body.title ?? existing.title,
    author: body.author ?? existing.author,
    coverUrl: body.coverUrl ?? existing.cover_url,
    category: body.category ?? existing.category,
    status: body.status ?? existing.status,
    totalPages: body.totalPages ?? existing.total_pages,
    currentPage: body.currentPage ?? existing.current_page,
  }
  db.prepare(`
    UPDATE books SET title=@title, author=@author, cover_url=@coverUrl, category=@category,
      status=@status, total_pages=@totalPages, current_page=@currentPage WHERE id=@id
  `).run(merged)
  if (Array.isArray(body.tags)) syncTags(existing.id, body.tags)
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(existing.id) as BookRow
  res.json(attachTags(book))
})

// DELETE /api/books/:id
router.delete('/:id', (req, res) => {
  const result = db
    .prepare('DELETE FROM books WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.userId)
  if (result.changes === 0) return res.status(404).json({ error: '书籍不存在' })
  res.status(204).end()
})

export default router
