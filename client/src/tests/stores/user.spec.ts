import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useUserStore } from '../../stores/user'

describe('stores/user.ts', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('1. 初始无 token', () => {
    expect(useUserStore().token).toBe('')
  })

  it('2. login 设置 token 与 username', () => {
    const store = useUserStore()
    store.login('test-token', 'demo1')
    expect(store.token).toBe('test-token')
    expect(store.username).toBe('demo1')
    expect(localStorage.getItem('rf_token')).toBe('test-token')
  })

  it('3. logout 清除 token', () => {
    const store = useUserStore()
    store.login('test-token', 'demo1')
    store.logout()
    expect(store.token).toBe('')
    expect(store.username).toBe('')
    expect(localStorage.getItem('rf_token')).toBeNull()
  })
})
