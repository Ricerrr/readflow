import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useBooksStore } from '../../stores/books'
import type { Book } from '../../types'

const makeBook = (overrides: Partial<Book> = {}): Book => ({
  id: Math.floor(Math.random() * 1000),
  user_id: 1,
  title: '测试书籍',
  author: '作者',
  cover_url: null,
  category: '技术',
  status: 'reading',
  total_pages: 100,
  current_page: 0,
  created_at: '2026-01-01',
  tags: [],
  ...overrides,
})

describe('stores/books.ts', () => {
  beforeEach(() => { setActivePinia(createPinia()) })

  it('1. 初始为空', () => {
    expect(useBooksStore().books).toHaveLength(0)
  })

  it('2. add 后 length++', () => {
    const store = useBooksStore()
    store.add(makeBook())
    expect(store.books).toHaveLength(1)
  })

  it('3. remove 后 length--', () => {
    const store = useBooksStore()
    const b = makeBook({ id: 42 })
    store.add(b)
    store.remove(42)
    expect(store.books).toHaveLength(0)
  })

  it('4. 按 category 筛选', () => {
    const store = useBooksStore()
    store.setBooks([makeBook({ category: '技术' }), makeBook({ category: '文学' })])
    store.category = '技术'
    expect(store.filtered).toHaveLength(1)
    expect(store.filtered[0].category).toBe('技术')
  })

  it('5. 按 status 筛选', () => {
    const store = useBooksStore()
    store.setBooks([makeBook({ status: 'finished' }), makeBook({ status: 'reading' })])
    store.status = 'finished'
    expect(store.filtered).toHaveLength(1)
    expect(store.filtered[0].status).toBe('finished')
  })
})
