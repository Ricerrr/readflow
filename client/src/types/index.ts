export type BookStatus = 'reading' | 'finished' | 'paused'

export interface ReadingSession {
  id: number
  book_id: number
  start_page: number | null
  end_page: number | null
  duration_minutes: number
  session_date: string
  created_at: string
}

export interface Book {
  id: number
  user_id: number
  title: string
  author: string | null
  cover_url: string | null
  category: string | null
  status: BookStatus
  total_pages: number | null
  current_page: number
  created_at: string
  tags: string[]
  content?: string | null
  sessions?: ReadingSession[]
}

export interface User {
  id: number
  username: string
  targetBooksPerYear?: number
}

export interface StatsSummary {
  totalBooks: number
  finishedBooks: number
  readingBooks: number
  totalMinutes: number
  totalSessions: number
  category: Record<string, number>
}

export interface MonthlyStats {
  labels: string[]
  values: number[]
}

export interface CategoryStat {
  name: string
  value: number
}
