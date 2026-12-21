<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { fetchBooks, deleteBook } from '../api/books'
import { fetchLibrary, importClassics, type LibraryBook } from '../api/library'
import { useBooksStore } from '../stores/books'
import BookCard from '../components/BookCard.vue'
import EmptyState from '../components/EmptyState.vue'

const router = useRouter()
const store = useBooksStore()
const loading = ref(true)
const error = ref('')
const categories = ['技术', '文学', '历史', '哲学', '古典']
const showLibrary = ref(false)
const library = ref<LibraryBook[]>([])
const importing = ref(false)
const importMsg = ref('')

async function openLibrary() {
  showLibrary.value = true
  importMsg.value = ''
  try { library.value = await fetchLibrary() } catch { /* 忽略 */ }
}

async function doImport() {
  importing.value = true
  try {
    const res = await importClassics()
    importMsg.value = `已添加 ${res.added.length} 本，跳过 ${res.skipped} 本`
    await load()
  } catch {
    importMsg.value = '导入失败'
  } finally {
    importing.value = false
  }
}
const statuses = [
  { value: '', label: '全部状态' },
  { value: 'reading', label: '在读' },
  { value: 'finished', label: '已读完' },
  { value: 'paused', label: '暂停' },
]

async function load() {
  loading.value = true
  error.value = ''
  try {
    const list = await fetchBooks({
      q: store.keyword,
      category: store.category,
      status: store.status,
    })
    store.setBooks(list)
  } catch (e: any) {
    error.value = e.response?.data?.error || '加载失败'
  } finally {
    loading.value = false
  }
}

async function remove(id: number) {
  if (!confirm('确定删除这本书吗？')) return
  await deleteBook(id)
  store.remove(id)
}

watch(() => [store.keyword, store.category, store.status], () => {
  const timer = setTimeout(load, 250)
  return () => clearTimeout(timer)
})

onMounted(load)
</script>

<template>
  <div class="py-6">
    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">我的书架</h1>
        <p class="mt-1 text-sm text-gray-500">共 {{ store.books.length }} 本书 · 当前显示 {{ store.filtered.length }} 本</p>
      </div>
      <div class="flex gap-2">
        <button class="btn-secondary" @click="openLibrary">📚 添加经典</button>
        <RouterLink to="/books/new" class="btn-primary">＋ 添加书籍</RouterLink>
      </div>
    </div>

    <div class="card mb-5 flex flex-wrap items-center gap-3 p-3">
      <input v-model="store.keyword" class="input max-w-xs flex-1" placeholder="搜索书名或作者…" />
      <select v-model="store.category" class="input w-auto">
        <option value="">全部分类</option>
        <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
      </select>
      <select v-model="store.status" class="input w-auto">
        <option v-for="s in statuses" :key="s.value" :value="s.value">{{ s.label }}</option>
      </select>
      <button class="btn-secondary" @click="store.resetFilters()">重置</button>
    </div>

    <p v-if="error" class="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{{ error }}</p>

    <div v-if="loading" class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 md:grid-cols-4">
      <div v-for="i in 8" :key="i" class="card h-72 animate-pulse bg-gray-50" />
    </div>
    <div v-else-if="store.filtered.length" class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      <BookCard v-for="book in store.filtered" :key="book.id" :book="book" @delete="remove" />
    </div>
    <EmptyState
      v-else
      title="书架上还没有书"
      description="添加第一本书，开始记录你的阅读旅程吧"
      icon="📚"
    >
      <RouterLink to="/books/new" class="btn-primary">添加书籍</RouterLink>
    </EmptyState>

    <!-- 公版书库弹窗 -->
    <div v-if="showLibrary" class="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" @click.self="showLibrary = false">
      <div class="card max-h-[80vh] w-full max-w-2xl overflow-y-auto p-6">
        <div class="mb-4 flex items-center justify-between">
          <div>
            <h2 class="text-lg font-bold">📚 公版经典书库</h2>
            <p class="mt-1 text-xs text-gray-500">10 本中国古典名著全文 · 公共领域 · 一键加入书架</p>
          </div>
          <button class="text-gray-400 hover:text-gray-600" @click="showLibrary = false">✕</button>
        </div>
        <div class="grid gap-2 sm:grid-cols-2">
          <div v-for="b in library" :key="b.title" class="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2">
            <div>
              <p class="text-sm font-medium">{{ b.title }}</p>
              <p class="text-xs text-gray-400">{{ b.chapters }} 回 · {{ (b.words / 10000).toFixed(1) }} 万字</p>
            </div>
            <span class="badge bg-emerald-50 text-emerald-700">公版</span>
          </div>
        </div>
        <p v-if="importMsg" class="mt-4 text-sm text-brand-600">{{ importMsg }}</p>
        <div class="mt-5 flex justify-end gap-2">
          <button class="btn-secondary" @click="showLibrary = false">关闭</button>
          <button class="btn-primary" :disabled="importing" @click="doImport">
            {{ importing ? '导入中…' : '全部加入书架' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
