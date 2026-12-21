import { Router } from 'express'
import authMiddleware from '../middleware/auth'
import { db } from '../utils/db'

const router = Router()
router.use(authMiddleware)

// POST /api/books/:id/sessions
router.post('/:id/sessions', (req, res) => {
  const book = db
    .prepare('SELECT * FROM books WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.userId) as { id: number; total_pages: number | null } | undefined
  if (!book) return res.status(404).json({ error: '书籍不存在' })

  const { startPage, endPage, durationMinutes, sessionDate } = req.body as {
    startPage?: number
    endPage?: number
    durationMinutes?: number
    sessionDate?: string
  }
  if (
    typeof startPage !== 'number' ||
    typeof endPage !== 'number' ||
    endPage < startPage ||
    typeof durationMinutes !== 'number' ||
    durationMinutes <= 0
  ) {
    return res.status(400).json({ error: '阅读记录参数不合法' })
  }
  const date = sessionDate || new Date().toISOString().slice(0, 10)
  const info = db
    .prepare(`
      INSERT INTO reading_sessions (book_id, start_page, end_page, duration_minutes, session_date)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(book.id, startPage, endPage, durationMinutes, date)

  // 同步书籍当前页
  db.prepare(`
    UPDATE books SET current_page = MAX(current_page, ?),
      status = CASE WHEN total_pages IS NOT NULL AND ? >= total_pages THEN 'finished' ELSE status END
    WHERE id = ?
  `).run(endPage, endPage, book.id)

  const session = db.prepare('SELECT * FROM reading_sessions WHERE id = ?').get(info.lastInsertRowid)
  res.status(201).json(session)
})

// DELETE /api/books/:id/sessions/:sessionId
router.delete('/:id/sessions/:sessionId', (req, res) => {
  const result = db
    .prepare(`
      DELETE FROM reading_sessions WHERE id = ? AND book_id IN (SELECT id FROM books WHERE id = ? AND user_id = ?)
    `)
    .run(req.params.sessionId, req.params.id, req.userId)
  if (result.changes === 0) return res.status(404).json({ error: '记录不存在' })
  res.status(204).end()
})

export default router
