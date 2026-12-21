<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import type { Book } from '../types'
import ProgressBar from './ProgressBar.vue'

const props = defineProps<{ book: Book }>()
const emit = defineEmits<{ (e: 'delete', id: number): void }>()
const router = useRouter()

const percent = computed(() => {
  if (!props.book.total_pages) return 0
  return Math.min(100, Math.round((props.book.current_page / props.book.total_pages) * 100))
})

const statusText: Record<string, string> = {
  reading: '在读',
  finished: '已读完',
  paused: '暂停',
}
const statusClass: Record<string, string> = {
  reading: 'bg-brand-50 text-brand-700',
  finished: 'bg-emerald-50 text-emerald-700',
  paused: 'bg-amber-50 text-amber-700',
}
</script>

<template>
  <article
    class="card group flex cursor-pointer flex-col overflow-hidden transition hover:shadow-md"
    :data-book-id="book.id"
    @click="router.push(`/books/${book.id}`)"
  >
    <div class="flex h-40 items-center justify-center overflow-hidden bg-gradient-to-br from-brand-50 to-indigo-100">
      <img
        v-if="book.cover_url"
        :src="book.cover_url"
        :alt="book.title"
        class="h-full w-full object-cover"
        loading="lazy"
      />
      <span v-else class="text-4xl">📚</span>
    </div>
    <div class="flex flex-1 flex-col gap-2 p-4">
      <div class="flex items-start justify-between gap-2">
        <h3 class="line-clamp-1 flex-1 text-sm font-semibold text-gray-900" :title="book.title">
          {{ book.title }}
        </h3>
        <span class="badge shrink-0" :class="statusClass[book.status] || statusClass.reading">
          {{ statusText[book.status] || book.status }}
        </span>
      </div>
      <p class="line-clamp-1 text-xs text-gray-500">{{ book.author || '未知作者' }}</p>
      <div v-if="book.tags?.length" class="flex flex-wrap gap-1">
        <span v-for="tag in book.tags" :key="tag" class="badge bg-gray-100 text-gray-600">{{ tag }}</span>
      </div>
      <div class="mt-auto pt-2">
        <ProgressBar :value="percent" />
        <p class="mt-1 text-xs text-gray-400">
          {{ book.current_page }} / {{ book.total_pages || '?' }} 页
        </p>
      </div>
    </div>
    <div class="flex items-center justify-between border-t border-gray-100 px-4 py-2">
      <button
        class="text-xs text-brand-600 opacity-0 transition group-hover:opacity-100"
        @click.stop="router.push(`/books/${book.id}/read`)"
      >
        阅读 →
      </button>
      <button
        class="text-xs text-red-500 opacity-0 transition group-hover:opacity-100"
        @click.stop="emit('delete', book.id)"
      >
        删除
      </button>
    </div>
  </article>
</template>
