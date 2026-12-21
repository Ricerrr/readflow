<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { addSession, deleteBook, fetchBook } from '../api/books'
import { useBooksStore } from '../stores/books'
import type { Book } from '../types'
import ProgressBar from '../components/ProgressBar.vue'

const props = defineProps<{ id: string }>()
const router = useRouter()
const store = useBooksStore()
const book = ref<Book | null>(null)
const loading = ref(true)
const error = ref('')
const showForm = ref(false)
const formError = ref('')
const form = reactive({
  startPage: 0,
  endPage: 0,
  durationMinutes: 30,
  sessionDate: new Date().toISOString().slice(0, 10),
})

async function load() {
  loading.value = true
  try {
    book.value = await fetchBook(Number(props.id))
    form.startPage = book.value.current_page
    form.endPage = book.value.current_page
  } catch (e: any) {
    error.value = e.response?.data?.error || '加载失败'
  } finally {
    loading.value = false
  }
}

async function submitSession() {
  formError.value = ''
  try {
    await addSession(Number(props.id), {
      startPage: Number(form.startPage),
      endPage: Number(form.endPage),
      durationMinutes: Number(form.durationMinutes),
      sessionDate: form.sessionDate,
    })
    showForm.value = false
    await load()
  } catch (e: any) {
    formError.value = e.response?.data?.error || '添加失败'
  }
}

async function remove() {
  if (!confirm('确定删除这本书吗？')) return
  await deleteBook(Number(props.id))
  store.remove(Number(props.id))
  router.push('/')
}

onMounted(load)
</script>

<template>
  <div class="py-6">
    <RouterLink to="/" class="mb-4 inline-block text-sm text-brand-600 hover:underline">← 返回书架</RouterLink>

    <p v-if="loading" class="py-16 text-center text-gray-400">加载中…</p>
    <p v-else-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{{ error }}</p>

    <template v-else-if="book">
      <div class="card flex flex-col gap-6 p-6 sm:flex-row">
        <div class="flex h-56 w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-50">
          <img v-if="book.cover_url" :src="book.cover_url" :alt="book.title" class="h-full w-full object-cover" />
          <span v-else class="text-5xl">📚</span>
        </div>
        <div class="flex-1">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 class="text-2xl font-bold text-gray-900">{{ book.title }}</h1>
              <p class="mt-1 text-sm text-gray-500">{{ book.author || '未知作者' }} · {{ book.category || '未分类' }}</p>
            </div>
            <div class="flex gap-2">
              <RouterLink :to="`/books/${book.id}/read`" class="btn-primary">📖 开始阅读</RouterLink>
              <RouterLink :to="`/books/${book.id}/edit`" class="btn-secondary">编辑</RouterLink>
              <button class="btn-danger" @click="remove">删除</button>
            </div>
          </div>
          <div v-if="book.tags?.length" class="mt-3 flex flex-wrap gap-1">
            <span v-for="tag in book.tags" :key="tag" class="badge bg-gray-100 text-gray-600">{{ tag }}</span>
          </div>
          <div class="mt-6 max-w-md">
            <ProgressBar :value="book.total_pages ? Math.round(book.current_page / book.total_pages * 100) : 0" />
            <p class="mt-1 text-xs text-gray-400">已读 {{ book.current_page }} / {{ book.total_pages || '?' }} 页</p>
          </div>
        </div>
      </div>

      <section class="card mt-6 p-6">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="text-lg font-semibold">阅读记录 <span class="text-sm font-normal text-gray-400">({{ book.sessions?.length || 0 }})</span></h2>
          <button class="btn-primary" @click="showForm = !showForm">{{ showForm ? '取消' : '＋ 记录一次阅读' }}</button>
        </div>

        <form v-if="showForm" class="mb-5 grid gap-3 rounded-lg bg-gray-50 p-4 sm:grid-cols-4" @submit.prevent="submitSession">
          <div><label class="mb-1 block text-xs text-gray-500">起始页</label><input v-model.number="form.startPage" type="number" min="0" class="input" /></div>
          <div><label class="mb-1 block text-xs text-gray-500">结束页</label><input v-model.number="form.endPage" type="number" min="0" class="input" /></div>
          <div><label class="mb-1 block text-xs text-gray-500">时长(分钟)</label><input v-model.number="form.durationMinutes" type="number" min="1" class="input" /></div>
          <div><label class="mb-1 block text-xs text-gray-500">日期</label><input v-model="form.sessionDate" type="date" class="input" /></div>
          <p v-if="formError" class="text-sm text-red-500 sm:col-span-4">{{ formError }}</p>
          <button type="submit" class="btn-primary sm:col-span-4">保存记录</button>
        </form>

        <div v-if="book.sessions?.length" class="divide-y divide-gray-100">
          <div v-for="s in book.sessions" :key="s.id" class="flex items-center justify-between py-3 text-sm">
            <div>
              <span class="font-medium text-gray-800">P{{ s.start_page }} → P{{ s.end_page }}</span>
              <span class="ml-3 text-gray-400">{{ s.session_date }}</span>
            </div>
            <span class="badge bg-brand-50 text-brand-700">{{ s.duration_minutes }} 分钟</span>
          </div>
        </div>
        <p v-else class="py-8 text-center text-sm text-gray-400">还没有阅读记录</p>
      </section>
    </template>
  </div>
</template>
