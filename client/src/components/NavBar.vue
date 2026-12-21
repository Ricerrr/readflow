<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useUserStore } from '../stores/user'

const user = useUserStore()
const router = useRouter()

function logout() {
  user.logout()
  router.push('/login')
}
</script>

<template>
  <header class="sticky top-0 z-10 border-b border-gray-200 bg-white/90 backdrop-blur">
    <div class="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
      <RouterLink to="/" class="flex items-center gap-2 text-lg font-bold text-brand-700">
        <span>📖</span> ReadFlow
      </RouterLink>
      <nav class="flex items-center gap-1 text-sm">
        <RouterLink to="/" class="rounded-lg px-3 py-1.5 text-gray-600 hover:bg-gray-100">我的书架</RouterLink>
        <RouterLink to="/stats" class="rounded-lg px-3 py-1.5 text-gray-600 hover:bg-gray-100">阅读统计</RouterLink>
        <span class="mx-2 h-4 w-px bg-gray-200" />
        <span class="hidden text-gray-400 sm:inline">{{ user.username }}</span>
        <button class="rounded-lg px-3 py-1.5 text-gray-500 hover:bg-gray-100" @click="logout">退出</button>
      </nav>
    </div>
  </header>
</template>
