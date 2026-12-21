import { db } from '../utils/db'
import bcrypt from 'bcryptjs'
import { getBookContent } from './contents'

/** 建表（幂等） */
export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      target_books_per_year INTEGER DEFAULT 12,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      author TEXT,
      cover_url TEXT,
      category TEXT,
      status TEXT DEFAULT 'reading',
      total_pages INTEGER,
      current_page INTEGER DEFAULT 0,
      content TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reading_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      start_page INTEGER,
      end_page INTEGER,
      duration_minutes INTEGER,
      session_date DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL
    );

    CREATE TABLE IF NOT EXISTS book_tags (
      book_id INTEGER REFERENCES books(id) ON DELETE CASCADE,
      tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (book_id, tag_id)
    );

    CREATE INDEX IF NOT EXISTS idx_books_user ON books(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_book ON reading_sessions(book_id);
  `)

  // 迁移：旧库补 content 列
  const columns = db.prepare('PRAGMA table_info(books)').all() as Array<{ name: string }>
  if (!columns.some((c) => c.name === 'content')) {
    db.exec('ALTER TABLE books ADD COLUMN content TEXT')
  }
}

/** 为任何缺少正文的书籍补齐内容（含迁移过来的旧库） */
export function ensureContents(): void {
  const allBooks = db.prepare('SELECT id, title, content FROM books').all() as Array<{
    id: number
    title: string
    content: string | null
  }>
  const fill = db.prepare('UPDATE books SET content = ? WHERE id = ?')
  allBooks.forEach((b) => {
    if (!b.content) fill.run(JSON.stringify(getBookContent(b.title)), b.id)
  })
}

/** 首次空库时写入演示数据 */
export function seedData(): void {
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }
  if (row.count > 0) return

  const hash = bcrypt.hashSync('123456', 10)
  const insertUser = db.prepare(
    'INSERT INTO users (username, password_hash, target_books_per_year) VALUES (?, ?, ?)'
  )
  const users = [['demo1', 12], ['demo2', 20], ['demo3', 8]] as const
  const userIds = users.map(([name, target]) =>
    Number(insertUser.run(name, hash, target).lastInsertRowid)
  )
  const u1 = userIds[0]
  const u2 = userIds[1]

  const insertBook = db.prepare(`
    INSERT INTO books (user_id, title, author, cover_url, category, status, total_pages, current_page, content)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const books: Array<[number, string, string, string, string, number, number]> = [
    [u1, 'Vue.js 设计与实现', '尤雨溪', '技术', 'reading', 780, 420],
    [u1, 'TypeScript 编程', 'Borichev', '技术', 'finished', 620, 620],
    [u1, '活着', '余华', '文学', 'finished', 191, 191],
    [u1, '人类简史', '尤瓦尔·赫拉利', '历史', 'reading', 440, 260],
    [u1, '刻意练习', '安德斯·艾利克森', '哲学', 'reading', 320, 90],
    [u1, '深入理解计算机系统', 'Randal E. Bryant', '技术', 'paused', 737, 150],
    [u1, '万历十五年', '黄仁宇', '历史', 'finished', 288, 288],
    [u1, '小王子', '圣埃克苏佩里', '文学', 'finished', 128, 128],
    [u2, '重构：改善既有代码的设计', 'Martin Fowler', '技术', 'reading', 448, 210],
    [u2, '百年孤独', '加西亚·马尔克斯', '文学', 'reading', 360, 75],
  ]
  const bookIds = books.map(([uid, title, author, category, status, total, current]) =>
    Number(
      insertBook.run(
        uid,
        title,
        author,
        `https://picsum.photos/seed/${encodeURIComponent(title)}/200/280`,
        category,
        status,
        total,
        current,
        JSON.stringify(getBookContent(title))
      ).lastInsertRowid
    )
  )

  const insertSession = db.prepare(`
    INSERT INTO reading_sessions (book_id, start_page, end_page, duration_minutes, session_date)
    VALUES (?, ?, ?, ?, ?)
  `)
  // 覆盖近 8 个月，保证统计图表有数据
  const monthOffsets = [7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0, 0]
  monthOffsets.forEach((offset, i) => {
    const date = new Date()
    date.setMonth(date.getMonth() - offset, 10 + (i % 15))
    const dateStr = date.toISOString().slice(0, 10)
    insertSession.run(bookIds[i % bookIds.length], i * 10, i * 10 + 25, 20 + (i % 5) * 10, dateStr)
  })

  const insertTag = db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)')
  ;['前端', '后端', '经典', '必读'].forEach((name) => insertTag.run(name))
  const tagRows = db.prepare('SELECT id, name FROM tags').all() as Array<{ id: number; name: string }>
  const tagMap = new Map(tagRows.map((t) => [t.name, t.id]))
  const insertBookTag = db.prepare('INSERT OR IGNORE INTO book_tags (book_id, tag_id) VALUES (?, ?)')
  const tagAssignments: Array<[number, string]> = [
    [0, '前端'], [1, '前端'], [1, '必读'], [2, '经典'], [3, '经典'], [4, '必读'],
    [5, '后端'], [6, '经典'], [7, '经典'], [8, '后端'], [9, '经典'],
  ]
  tagAssignments.forEach(([bookIndex, tagName]) => {
    insertBookTag.run(bookIds[bookIndex], tagMap.get(tagName))
  })
}
