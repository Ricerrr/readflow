<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { fetchCategory, fetchMonthly, fetchSummary } from '../api/stats'
import type { CategoryStat, StatsSummary } from '../types'
import '@/components/react/StatsChart'

const summary = ref<StatsSummary | null>(null)
const monthly = ref<number[]>([])
const labels = ref<string[]>([])
const category = ref<CategoryStat[]>([])
const loading = ref(true)
const error = ref('')

// 年度目标环形图（纯 SVG，避免与 React 图表重复依赖）
const target = computed(() => summary.value?.finishedBooks || 0)
const targetTotal = computed(() => 12)
const ringPercent = computed(() => Math.min(100, Math.round(target.value / targetTotal.value * 100)))
const ringDash = computed(() => `${ringPercent.value * 2.64} 264`)

onMounted(async () => {
  try {
    const [s, m, c] = await Promise.all([fetchSummary(), fetchMonthly(), fetchCategory()])
    summary.value = s
    monthly.value = m.values
    labels.value = m.labels
    category.value = c
  } catch (e: any) {
    error.value = e.response?.data?.error || '统计数据加载失败'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="py-6">
    <h1 class="mb-1 text-2xl font-bold text-gray-900">📊 阅读统计</h1>
    <p class="mb-6 text-sm text-gray-500">用数据看见你的阅读习惯</p>

    <p v-if="error" class="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{{ error }}</p>

    <div class="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
      <div class="card p-4">
        <p class="text-xs text-gray-500">书籍总数</p>
        <p class="mt-1 text-2xl font-bold text-gray-900">{{ summary?.totalBooks ?? '—' }}</p>
      </div>
      <div class="card p-4">
        <p class="text-xs text-gray-500">已读完</p>
        <p class="mt-1 text-2xl font-bold text-emerald-600">{{ summary?.finishedBooks ?? '—' }}</p>
      </div>
      <div class="card p-4">
        <p class="text-xs text-gray-500">累计阅读</p>
        <p class="mt-1 text-2xl font-bold text-brand-600">{{ summary?.totalMinutes ?? '—' }}<span class="ml-1 text-sm font-normal">分钟</span></p>
      </div>
      <div class="card flex items-center gap-3 p-4">
        <svg viewBox="0 0 100 100" class="h-14 w-14 -rotate-90">
          <circle cx="50" cy="50" r="42" fill="none" stroke="#e5e7eb" stroke-width="10" />
          <circle cx="50" cy="50" r="42" fill="none" stroke="#2474f5" stroke-width="10"
            stroke-linecap="round" :stroke-dasharray="ringDash" />
        </svg>
        <div>
          <p class="text-xs text-gray-500">年度目标 {{ targetTotal }} 本</p>
          <p class="mt-1 text-lg font-bold text-gray-900">{{ target }} 本 · {{ ringPercent }}%</p>
        </div>
      </div>
    </div>

    <!-- Vue 壳 → Web Component → React + ECharts（跨框架亮点） -->
    <stats-chart
      :monthly="JSON.stringify(monthly)"
      :category="JSON.stringify(category)"
      :labels="JSON.stringify(labels)"
      :loading="loading ? 'true' : 'false'"
      :error="error || ''"
    />
  </div>
</template>
