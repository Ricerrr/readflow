import { Router } from 'express'
import authMiddleware from '../middleware/auth'
import { db } from '../utils/db'

const router = Router()
router.use(authMiddleware)

// GET /api/stats/summary — React 图表消费的聚合数据
router.get('/summary', (req, res) => {
  const userId = req.userId
  const books = db
    .prepare('SELECT status, category, total_pages, current_page FROM books WHERE user_id = ?')
    .all(userId) as Array<{
    status: string
    category: string | null
    total_pages: number | null
    current_page: number
  }>
  const sessions = db
    .prepare(`
      SELECT s.duration_minutes, s.session_date FROM reading_sessions s
      JOIN books b ON b.id = s.book_id WHERE b.user_id = ?
    `)
    .all(userId) as Array<{ duration_minutes: number; session_date: string }>

  const totalMinutes = sessions.reduce((sum, s) => sum + s.duration_minutes, 0)
  const category: Record<string, number> = {}
  books.forEach((b) => {
    const key = b.category || '未分类'
    category[key] = (category[key] || 0) + 1
  })

  res.json({
    totalBooks: books.length,
    finishedBooks: books.filter((b) => b.status === 'finished').length,
    readingBooks: books.filter((b) => b.status === 'reading').length,
    totalMinutes,
    totalSessions: sessions.length,
    category,
  })
})

// GET /api/stats/monthly — 最近 6 个月阅读时长（分钟）
router.get('/monthly', (req, res) => {
  const rows = db
    .prepare(`
      SELECT substr(s.session_date, 1, 7) AS month, SUM(s.duration_minutes) AS minutes
      FROM reading_sessions s JOIN books b ON b.id = s.book_id
      WHERE b.user_id = ? GROUP BY month ORDER BY month
    `)
    .all(req.userId) as Array<{ month: string; minutes: number }>
  const map = new Map(rows.map((r) => [r.month, r.minutes]))
  const labels: string[] = []
  const values: number[] = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    labels.push(`${d.getMonth() + 1}月`)
    values.push(map.get(key) || 0)
  }
  res.json({ labels, values })
})

// GET /api/stats/category — 分类数量占比
router.get('/category', (req, res) => {
  const rows = db
    .prepare(`
      SELECT COALESCE(b.category, '未分类') AS name, COUNT(*) AS value
      FROM books b WHERE b.user_id = ? GROUP BY name ORDER BY value DESC
    `)
    .all(req.userId) as Array<{ name: string; value: number }>
  res.json(rows)
})

export default router
