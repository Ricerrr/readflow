import { describe, it, expect, vi, beforeEach } from 'vitest'
import { api } from '../../api/request'
import { fetchBooks, createBook } from '../../api/books'

vi.mock('../../api/request', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('api/books.ts', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('1. 成功返回书籍列表', async () => {
    const books = [{ id: 1, title: '测试书' }]
    vi.mocked(api.get).mockResolvedValueOnce({ data: books })
    const result = await fetchBooks()
    expect(result).toEqual(books)
    expect(api.get).toHaveBeenCalledWith('/books', { params: {} })
  })

  it('2. 401 错误向上传递（由拦截器跳登录）', async () => {
    vi.mocked(api.get).mockRejectedValueOnce({ response: { status: 401 } })
    await expect(fetchBooks()).rejects.toMatchObject({ response: { status: 401 } })
  })

  it('3. 网络错误处理', async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error('Network Error'))
    await expect(fetchBooks()).rejects.toThrow('Network Error')
  })

  it('4. 空列表返回 []', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: [] })
    expect(await fetchBooks()).toEqual([])
  })

  it('5. createBook 发送 POST 请求', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: { id: 2, title: '新书' } })
    const result = await createBook({ title: '新书' })
    expect(api.post).toHaveBeenCalledWith('/books', { title: '新书' })
    expect(result.title).toBe('新书')
  })
})
