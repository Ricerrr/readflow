import { api } from './request'
import type { User } from '../types'

export async function login(username: string, password: string) {
  const { data } = await api.post<{ token: string; user: User }>('/auth/login', { username, password })
  return data
}

export async function register(username: string, password: string) {
  const { data } = await api.post<{ token: string; user: User }>('/auth/register', { username, password })
  return data
}
