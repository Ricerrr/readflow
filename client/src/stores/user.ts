import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(localStorage.getItem('rf_token') || '')
  const username = ref<string>(localStorage.getItem('rf_username') || '')

  function setToken(value: string) {
    token.value = value
    localStorage.setItem('rf_token', value)
  }

  function login(value: string, name: string) {
    setToken(value)
    username.value = name
    localStorage.setItem('rf_username', name)
  }

  function logout() {
    token.value = ''
    username.value = ''
    localStorage.removeItem('rf_token')
    localStorage.removeItem('rf_username')
  }

  return { token, username, setToken, login, logout }
})
