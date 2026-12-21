import { api } from './request'
import type { StatsSummary, MonthlyStats, CategoryStat } from '../types'

export async function fetchSummary() {
  const { data } = await api.get<StatsSummary>('/stats/summary')
  return data
}

export async function fetchMonthly() {
  const { data } = await api.get<MonthlyStats>('/stats/monthly')
  return data
}

export async function fetchCategory() {
  const { data } = await api.get<CategoryStat[]>('/stats/category')
  return data
}
