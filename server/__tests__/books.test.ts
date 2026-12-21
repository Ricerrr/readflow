import { describe, it, expect, beforeAll } from 'vitest'
import request from 'supertest'

// 测试使用内存数据库，避免污染真实 data.db
process.env.DB_PATH = ':memory:'
process.env.JWT_SECRET = 'test-secret'

const { default: app } = await import('../src/app')
const { initSchema, seedData } = await import('../src/db/schema')

let token = ''

beforeAll(async () => {
  initSchema()
  seedData()
  const res = await request(app).post('/api/auth/login').send({ username: 'demo1', password: '123456' })
  token = res.body.token
})

describe('server /api/books', () => {
  it('1. 未登录访问 /api/books 返回 401', async () => {
    const res = await request(app).get('/api/books')
    expect(res.status).toBe(401)
  })

  it('2. GET /api/books 返回书籍列表', async () => {
    const res = await request(app).get('/api/books').set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body.length).toBeGreaterThan(0)
  })

  it('3. POST /api/books 新建书籍', async () => {
    const res = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '测试新书', author: '测试', category: '技术', tags: ['测试'] })
    expect(res.status).toBe(201)
    expect(res.body.title).toBe('测试新书')
    expect(res.body.tags).toContain('测试')
  })

  it('4. PUT /api/books/:id 更新书籍', async () => {
    const created = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '待更新' })
    const res = await request(app)
      .put(`/api/books/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '已更新', status: 'finished' })
    expect(res.status).toBe(200)
    expect(res.body.title).toBe('已更新')
    expect(res.body.status).toBe('finished')
  })

  it('5. DELETE /api/books/:id 删除书籍', async () => {
    const created = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '待删除' })
    const res = await request(app)
      .delete(`/api/books/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(204)
  })
})
