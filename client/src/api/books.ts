import { api } from './request'
import type { Book, ReadingSession } from '../types'

export interface BookInput {
  title: string
  author?: string
  coverUrl?: string
  category?: string
  status?: string
  totalPages?: number
  currentPage?: number
  tags?: string[]
}

export interface BookFilters {
  q?: string
  category?: string
  status?: string
}

export async function fetchBooks(filters: BookFilters = {}) {
  const { data } = await api.get<Book[]>('/books', { params: filters })
  return data
}

export async function fetchBook(id: number) {
  const { data } = await api.get<Book>(`/books/${id}`)
  return data
}

export async function createBook(input: BookInput) {
  const { data } = await api.post<Book>('/books', input)
  return data
}

export async function updateBook(id: number, input: Partial<BookInput>) {
  const { data } = await api.put<Book>(`/books/${id}`, input)
  return data
}

export async function deleteBook(id: number) {
  await api.delete(`/books/${id}`)
}

export async function addSession(
  bookId: number,
  payload: { startPage: number; endPage: number; durationMinutes: number; sessionDate?: string }
) {
  const { data } = await api.post<ReadingSession>(`/books/${bookId}/sessions`, payload)
  return data
}
