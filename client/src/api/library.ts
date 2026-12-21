import { api } from './request'

export interface LibraryBook {
  title: string
  chapters: number
  words: number
}

export async function fetchLibrary() {
  const { data } = await api.get<LibraryBook[]>('/library')
  return data
}

export async function importClassics(titles?: string[]) {
  const { data } = await api.post<{ added: Array<{ id: number; title: string }>; skipped: number }>(
    '/library/import',
    { titles }
  )
  return data
}
