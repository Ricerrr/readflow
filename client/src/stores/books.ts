import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Book, BookStatus } from '../types'

export const useBooksStore = defineStore('books', () => {
  const books = ref<Book[]>([])
  const category = ref<string>('')
  const status = ref<BookStatus | ''>('')
  const keyword = ref<string>('')

  const filtered = computed(() =>
    books.value.filter((book) => {
      const matchCategory = !category.value || book.category === category.value
      const matchStatus = !status.value || book.status === status.value
      const q = keyword.value.trim().toLowerCase()
      const matchKeyword =
        !q || book.title.toLowerCase().includes(q) || (book.author || '').toLowerCase().includes(q)
      return matchCategory && matchStatus && matchKeyword
    })
  )

  function setBooks(list: Book[]) {
    books.value = list
  }

  function add(book: Book) {
    books.value.unshift(book)
  }

  function remove(id: number) {
    books.value = books.value.filter((b) => b.id !== id)
  }

  function update(book: Book) {
    const index = books.value.findIndex((b) => b.id === book.id)
    if (index >= 0) books.value[index] = book
  }

  function resetFilters() {
    category.value = ''
    status.value = ''
    keyword.value = ''
  }

  return { books, category, status, keyword, filtered, setBooks, add, remove, update, resetFilters }
})
