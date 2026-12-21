import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import BookCard from '../components/BookCard.vue'
import type { Book } from '../types'

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))

const book = (overrides: Partial<Book> = {}): Book => ({
  id: 1,
  user_id: 1,
  title: 'Vue.js 设计与实现',
  author: '尤雨溪',
  cover_url: null,
  category: '技术',
  status: 'reading',
  total_pages: 100,
  current_page: 50,
  created_at: '2026-01-01',
  tags: ['前端'],
  ...overrides,
})

describe('BookCard.vue', () => {
  it('1. 正确渲染标题与作者 props', () => {
    const wrapper = mount(BookCard, { props: { book: book() } })
    expect(wrapper.text()).toContain('Vue.js 设计与实现')
    expect(wrapper.text()).toContain('尤雨溪')
  })

  it('2. 点击删除按钮 emit delete 事件', async () => {
    const wrapper = mount(BookCard, { props: { book: book() } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('delete')).toEqual([[1]])
  })

  it('3. tags 为空时不显示标签', () => {
    const wrapper = mount(BookCard, { props: { book: book({ tags: [] }) } })
    expect(wrapper.text()).not.toContain('前端')
  })

  it('4. 进度 0% 时显示 0%', () => {
    const wrapper = mount(BookCard, { props: { book: book({ current_page: 0 }) } })
    expect(wrapper.text()).toContain('0%')
  })

  it('5. 长标题使用 line-clamp-1 截断', () => {
    const wrapper = mount(BookCard, {
      props: { book: book({ title: '一本标题非常非常非常长的书籍'.repeat(5) }) },
    })
    expect(wrapper.find('h3').classes()).toContain('line-clamp-1')
  })
})
