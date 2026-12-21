<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { createBook, fetchBook, updateBook, type BookInput } from '../api/books'
import { useBooksStore } from '../stores/books'

const props = defineProps<{ id?: string }>()
const router = useRouter()
const store = useBooksStore()
const isEdit = computed(() => Boolean(props.id))
const error = ref('')
const saving = ref(false)
const form = reactive<BookInput>({
  title: '',
  author: '',
  coverUrl: '',
  category: '技术',
  status: 'reading',
  totalPages: 300,
  currentPage: 0,
  tags: [],
})
const tagInput = ref('')
const categories = ['技术', '文学', '历史', '哲学', '其他']
const statuses = [
  { value: 'reading', label: '在读' },
  { value: 'finished', label: '已读完' },
  { value: 'paused', label: '暂停' },
]

function addTag() {
  const name = tagInput.value.trim()
  if (name && !form.tags?.includes(name)) form.tags?.push(name)
  tagInput.value = ''
}

onMounted(async () => {
  if (!props.id) return
  try {
    const book = await fetchBook(Number(props.id))
    Object.assign(form, {
      title: book.title,
      author: book.author || '',
      coverUrl: book.cover_url || '',
      category: book.category || '其他',
      status: book.status,
      totalPages: book.total_pages || 0,
      currentPage: book.current_page,
      tags: [...book.tags],
    })
  } catch (e: any) {
    error.value = e.response?.data?.error || '加载失败'
  }
})

async function submit() {
  error.value = ''
  saving.value = true
  try {
    if (isEdit.value) {
      const updated = await updateBook(Number(props.id), form)
      store.update(updated)
    } else {
      const created = await createBook(form)
      store.add(created)
    }
    router.push('/')
  } catch (e: any) {
    error.value = e.response?.data?.error || '保存失败'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-2xl py-6">
    <RouterLink to="/" class="mb-4 inline-block text-sm text-brand-600 hover:underline">← 返回书架</RouterLink>
    <h1 class="mb-6 text-2xl font-bold text-gray-900">{{ isEdit ? '编辑书籍' : '添加新书' }}</h1>
    <form class="card space-y-4 p-6" @submit.prevent="submit">
      <div>
        <label class="mb-1 block text-sm font-medium text-gray-700">书名 *</label>
        <input v-model="form.title" class="input" required placeholder="例如：Vue.js 设计与实现" />
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="mb-1 block text-sm font-medium text-gray-700">作者</label>
          <input v-model="form.author" class="input" placeholder="作者姓名" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-gray-700">分类</label>
          <select v-model="form.category" class="input">
            <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-gray-700">封面 URL</label>
        <input v-model="form.coverUrl" class="input" placeholder="https://…（留空显示默认图标）" />
      </div>
      <div class="grid gap-4 sm:grid-cols-3">
        <div>
          <label class="mb-1 block text-sm font-medium text-gray-700">总页数</label>
          <input v-model.number="form.totalPages" type="number" min="0" class="input" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-gray-700">当前页</label>
          <input v-model.number="form.currentPage" type="number" min="0" class="input" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-gray-700">状态</label>
          <select v-model="form.status" class="input">
            <option v-for="s in statuses" :key="s.value" :value="s.value">{{ s.label }}</option>
          </select>
        </div>
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-gray-700">标签</label>
        <div class="flex gap-2">
          <input v-model="tagInput" class="input" placeholder="输入标签后回车" @keyup.enter.prevent="addTag" />
          <button type="button" class="btn-secondary" @click="addTag">添加</button>
        </div>
        <div v-if="form.tags?.length" class="mt-2 flex flex-wrap gap-1">
          <span v-for="tag in form.tags" :key="tag" class="badge bg-brand-50 text-brand-700">
            {{ tag }}
            <button type="button" class="ml-1 text-brand-400" @click="form.tags = form.tags?.filter(t => t !== tag)">×</button>
          </span>
        </div>
      </div>
      <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{{ error }}</p>
      <div class="flex justify-end gap-2 pt-2">
        <RouterLink to="/" class="btn-secondary">取消</RouterLink>
        <button type="submit" class="btn-primary" :disabled="saving">{{ saving ? '保存中…' : '保存' }}</button>
      </div>
    </form>
  </div>
</template>
