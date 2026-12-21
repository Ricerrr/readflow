import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { db } from '../utils/db'

const router = Router()
const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me'

router.post('/register', (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string }
  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' })
  }
  if (username.length < 3 || password.length < 6) {
    return res.status(400).json({ error: '用户名至少 3 位，密码至少 6 位' })
  }
  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username)
  if (exists) return res.status(409).json({ error: '用户名已存在' })

  const hash = bcrypt.hashSync(password, 10)
  const info = db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(username, hash)
  const userId = Number(info.lastInsertRowid)
  const token = jwt.sign({ userId }, SECRET, { expiresIn: '7d' })
  res.status(201).json({ token, user: { id: userId, username } })
})

router.post('/login', (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string }
  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' })
  }
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as
    | { id: number; username: string; password_hash: string; target_books_per_year: number }
    | undefined
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: '用户名或密码错误' })
  }
  const token = jwt.sign({ userId: user.id }, SECRET, { expiresIn: '7d' })
  res.json({
    token,
    user: { id: user.id, username: user.username, targetBooksPerYear: user.target_books_per_year },
  })
})

export default router
