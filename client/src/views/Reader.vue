<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { addSession, fetchBook, updateBook } from '../api/books'
import type { Book } from '../types'

interface Chapter { title: string; paragraphs: string[] }
interface Content { title: string; chapters: Chapter[] }

const props = defineProps<{ id: string }>()
const router = useRouter()

const book = ref<Book | null>(null)
const loading = ref(true)
const error = ref('')
const chapterIndex = ref(0)
const paraIndex = ref(0)
const fontSize = ref(19)
const dark = ref(false)
const showSettings = ref(false)
const showCatalog = ref(false)

const sessionStartPage = ref(0)
const enteredAt = ref(Date.now())

const content = computed<Content | null>(() => {
  if (!book.value?.content) return null
  try {
    const parsed = JSON.parse(book.value.content)
    if (parsed && Array.isArray(parsed.chapters)) return parsed as Content
    if (Array.isArray(parsed)) return { title: '', chapters: [{ title: '正文', paragraphs: parsed }] }
  } catch { /* ignore */ }
  return null
})

const chapters = computed<Chapter[]>(() => content.value?.chapters || [])
const chapter = computed<Chapter | null>(() => chapters.value[chapterIndex.value] || null)
const parasPerPage = 3
const chapterPages = computed(() =>
  chapter.value ? Math.max(1, Math.ceil(chapter.value.paragraphs.length / parasPerPage)) : 1
)
const currentParagraphs = computed(() =>
  chapter.value
    ? chapter.value.paragraphs.slice(paraIndex.value * parasPerPage, (paraIndex.value + 1) * parasPerPage)
    : []
)

// 全局进度：按章节权重（各章段落数）计算
const totalParagraphs = computed(() =>
  chapters.value.reduce((sum, c) => sum + c.paragraphs.length, 0)
)
const readParagraphs = computed(() => {
  let sum = 0
  for (let i = 0; i < chapterIndex.value; i++) sum += chapters.value[i].paragraphs.length
  return sum + (paraIndex.value + 1) * parasPerPage
})
const progress = computed(() =>
  totalParagraphs.value ? Math.min(100, Math.round(readParagraphs.value / totalParagraphs.value * 100)) : 0
)

function goNext() {
  if (!chapter.value) return
  if (paraIndex.value < chapterPages.value - 1) {
    paraIndex.value++
  } else if (chapterIndex.value < chapters.value.length - 1) {
    chapterIndex.value++
    paraIndex.value = 0
  }
}
function goPrev() {
  if (paraIndex.value > 0) {
    paraIndex.value--
  } else if (chapterIndex.value > 0) {
    chapterIndex.value--
    paraIndex.value = Math.max(0, chapters.value[chapterIndex.value].paragraphs.length / parasPerPage - 1)
    paraIndex.value = Math.floor(paraIndex.value)
  }
}
function jumpTo(index: number) {
  chapterIndex.value = index
  paraIndex.value = 0
  showCatalog.value = false
}

function onKey(e: KeyboardEvent) {
  if (showCatalog.value) return
  if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); goNext() }
  if (e.key === 'ArrowLeft') { e.preventDefault(); goPrev() }
}

let syncTimer: ReturnType<typeof setTimeout> | null = null
async function syncProgress() {
  if (!book.value) return
  const total = book.value.total_pages || chapters.value.length
  const page = Math.max(1, Math.round(progress.value / 100 * total))
  try { await updateBook(book.value.id, { currentPage: page }) } catch { /* 静默 */ }
}
watch([chapterIndex, paraIndex], () => {
  if (syncTimer) clearTimeout(syncTimer)
  syncTimer = setTimeout(syncProgress, 800)
})

async function leave() {
  if (!book.value) return router.back()
  const endPage = Math.max(1, Math.round(progress.value / 100 * (book.value.total_pages || chapters.value.length)))
  const minutes = Math.max(1, Math.round((Date.now() - enteredAt.value) / 60000))
  try {
    await addSession(book.value.id, {
      startPage: sessionStartPage.value,
      endPage,
      durationMinutes: minutes,
    })
  } catch { /* 忽略 */ }
  router.back()
}

onMounted(async () => {
  window.addEventListener('keydown', onKey)
  try {
    book.value = await fetchBook(Number(props.id))
    sessionStartPage.value = book.value.current_page || 0
    // 依进度定位到相应章节
    const total = book.value.total_pages || chapters.value.length
    const ratio = total ? book.value.current_page / total : 0
    chapterIndex.value = Math.min(chapters.value.length - 1, Math.floor(ratio * chapters.value.length))
  } catch (e: any) {
    error.value = e.response?.data?.error || '加载失败'
  } finally {
    loading.value = false
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  if (syncTimer) clearTimeout(syncTimer)
})
</script>

<template>
  <div
    class="min-h-screen transition-colors"
    :class="dark ? 'bg-stone-900 text-stone-200' : 'bg-[#f4efe6] text-stone-800'"
  >
    <div class="mx-auto flex min-h-screen max-w-3xl flex-col px-5 py-4">
      <!-- 顶部工具栏 -->
      <header class="flex items-center justify-between gap-3 py-2">
        <button class="rounded-lg px-3 py-1.5 text-sm hover:bg-black/5 dark:hover:bg-white/10" @click="leave">
          ← 返回
        </button>
        <div class="min-w-0 flex-1 text-center">
          <p class="truncate text-sm font-medium">{{ book?.title || '加载中…' }}</p>
          <p class="truncate text-xs opacity-60">
            {{ chapter?.title || '' }} · {{ paraIndex + 1 }}/{{ chapterPages }} 页 · {{ progress }}%
          </p>
        </div>
        <div class="flex items-center gap-1">
          <button class="rounded-lg px-3 py-1.5 text-sm hover:bg-black/5 dark:hover:bg-white/10" @click="showCatalog = !showCatalog">
            ☰ 目录
          </button>
          <div class="relative">
            <button class="rounded-lg px-3 py-1.5 text-sm hover:bg-black/5 dark:hover:bg-white/10" @click="showSettings = !showSettings">
              ⚙ 设置
            </button>
            <div
              v-if="showSettings"
              class="absolute right-0 top-10 z-20 w-48 rounded-xl border border-black/10 bg-white p-3 text-stone-800 shadow-lg dark:border-white/10 dark:bg-stone-800 dark:text-stone-100"
            >
              <p class="mb-1 text-xs opacity-60">字号</p>
              <div class="mb-3 flex items-center gap-2">
                <button class="rounded border px-2 py-1 text-sm" @click="fontSize = Math.max(15, fontSize - 1)">A-</button>
                <span class="flex-1 text-center text-sm">{{ fontSize }}px</span>
                <button class="rounded border px-2 py-1 text-sm" @click="fontSize = Math.min(28, fontSize + 1)">A+</button>
              </div>
              <button class="w-full rounded-lg border px-2 py-1.5 text-sm" @click="dark = !dark">
                {{ dark ? '☀ 日间模式' : '🌙 夜间模式' }}
              </button>
            </div>
          </div>
        </div>
      </header>

      <!-- 进度条 -->
      <div class="my-2 h-1 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
        <div class="h-full rounded-full bg-brand-500 transition-all" :style="{ width: progress + '%' }" />
      </div>

      <!-- 目录抽屉 -->
      <div v-if="showCatalog" class="absolute inset-x-0 top-0 z-30 flex justify-center bg-black/30 pt-16" @click.self="showCatalog = false">
        <div class="max-h-[70vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-4 shadow-xl dark:bg-stone-800">
          <div class="mb-3 flex items-center justify-between">
            <h3 class="text-sm font-medium">目录（{{ chapters.length }} 回）</h3>
            <button class="text-sm opacity-60" @click="showCatalog = false">关闭</button>
          </div>
          <button
            v-for="(c, i) in chapters" :key="i"
            class="block w-full truncate rounded-lg px-3 py-2 text-left text-sm hover:bg-brand-50 dark:hover:bg-stone-700"
            :class="i === chapterIndex ? 'bg-brand-50 text-brand-700 dark:bg-stone-700' : ''"
            @click="jumpTo(i)"
          >
            {{ c.title }}
          </button>
        </div>
      </div>

      <!-- 正文 -->
      <div class="flex flex-1 items-center justify-center py-6">
        <p v-if="loading" class="text-sm opacity-60">正在翻开书页…</p>
        <p v-else-if="error" class="text-sm text-red-500">{{ error }}</p>
        <p v-else-if="!chapter" class="text-sm opacity-60">这本书暂时没有正文</p>
        <article
          v-else
          class="w-full rounded-lg px-2 leading-loose sm:px-8"
          :style="{ fontSize: fontSize + 'px', lineHeight: 2 }"
        >
          <h2 class="mb-6 text-center text-lg font-medium">{{ chapter.title }}</h2>
          <p v-for="(para, i) in currentParagraphs" :key="i" class="mb-6 indent-8 text-justify">
            {{ para }}
          </p>
        </article>
      </div>

      <!-- 底部翻页 -->
      <footer class="flex items-center justify-between gap-3 py-4">
        <button class="btn-secondary" :disabled="chapterIndex === 0 && paraIndex === 0" @click="goPrev">← 上一页</button>
        <span class="text-xs opacity-50">← → 方向键翻页</span>
        <button
          class="btn-primary"
          :disabled="chapterIndex >= chapters.length - 1 && paraIndex >= chapterPages - 1"
          @click="goNext"
        >
          下一页 →
        </button>
      </footer>
    </div>
  </div>
</template>
