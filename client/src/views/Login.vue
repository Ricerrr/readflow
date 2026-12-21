<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { login, register } from '../api/auth'
import { useUserStore } from '../stores/user'

const router = useRouter()
const userStore = useUserStore()
const mode = ref<'login' | 'register'>('login')
const username = ref('demo1')
const password = ref('123456')
const error = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  loading.value = true
  try {
    const data = mode.value === 'login'
      ? await login(username.value, password.value)
      : await register(username.value, password.value)
    userStore.login(data.token, data.user.username)
    router.push('/')
  } catch (e: any) {
    error.value = e.response?.data?.error || '网络错误，请稍后重试'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-indigo-100 px-4">
    <div class="card w-full max-w-md p-8 shadow-lg">
      <div class="mb-6 text-center">
        <div class="text-5xl">📖</div>
        <h1 class="mt-2 text-2xl font-bold text-gray-900">ReadFlow</h1>
        <p class="mt-1 text-sm text-gray-500">记录每一页，看见阅读的成长</p>
      </div>
      <div class="mb-5 flex rounded-lg bg-gray-100 p-1 text-sm">
        <button
          class="flex-1 rounded-md py-1.5 transition"
          :class="mode === 'login' ? 'bg-white font-medium text-brand-700 shadow-sm' : 'text-gray-500'"
          @click="mode = 'login'"
        >登录</button>
        <button
          class="flex-1 rounded-md py-1.5 transition"
          :class="mode === 'register' ? 'bg-white font-medium text-brand-700 shadow-sm' : 'text-gray-500'"
          @click="mode = 'register'"
        >注册</button>
      </div>
      <form class="space-y-4" @submit.prevent="submit">
        <div>
          <label class="mb-1 block text-sm font-medium text-gray-700">用户名</label>
          <input v-model="username" class="input" autocomplete="username" placeholder="至少 3 位" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-gray-700">密码</label>
          <input v-model="password" type="password" class="input" autocomplete="current-password" placeholder="至少 6 位" />
        </div>
        <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{{ error }}</p>
        <button type="submit" class="btn-primary w-full" :disabled="loading">
          {{ loading ? '请稍候…' : mode === 'login' ? '登录' : '注册并登录' }}
        </button>
      </form>
      <p class="mt-5 text-center text-xs text-gray-400">演示账号：demo1 / 123456</p>
    </div>
  </div>
</template>
