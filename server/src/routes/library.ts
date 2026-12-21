import { Router } from 'express'
import authMiddleware from '../middleware/auth'
import { db } from '../utils/db'
import { findBookContent, listLibrary, serializeContent } from '../db/bookLibrary'

const router = Router()
router.use(authMiddleware)

const AUTHORS: Record<string, string> = {
  '三国演义': '罗贯中', '水浒传': '施耐庵', '西游记': '吴承恩', '红楼梦': '曹雪芹',
  '封神演义': '许仲琳', '儒林外史': '吴敬梓', '喻世明言': '冯梦龙',
  '警世通言': '冯梦龙', '醒世恒言': '冯梦龙', '道德经': '老子',
}

// GET /api/library — 可添加的公版书清单
router.get('/', (_req, res) => {
  res.json(listLibrary())
})

// POST /api/library/import — 把公版书导入当前用户书架（已存在则跳过）
router.post('/import', (req, res) => {
  const titles = (req.body as { titles?: string[] }).titles
  const all = listLibrary()
  const targets = Array.isArray(titles) && titles.length
    ? all.filter((b) => titles.includes(b.title))
    : all

  const exists = db.prepare('SELECT id FROM books WHERE user_id = ? AND title = ?')
  const insert = db.prepare(`
    INSERT INTO books (user_id, title, author, cover_url, category, status, total_pages, current_page, content)
    VALUES (?, ?, ?, ?, '古典', 'reading', ?, 0, ?)
  `)
  const added = []
  for (const item of targets) {
    const existing = exists.get(req.userId, item.title)
    if (existing) continue
    const content = findBookContent(item.title)
    if (!content) continue
    const pages = Math.max(1, item.chapters)
    const info = insert.run(
      req.userId,
      item.title,
      AUTHORS[item.title] || '佚名',
      `https://picsum.photos/seed/${encodeURIComponent(item.title)}/200/280`,
      pages,
      serializeContent(content)
    )
    added.push({ id: Number(info.lastInsertRowid), title: item.title })
  }
  res.status(201).json({ added, skipped: targets.length - added.length })
})

export default router
