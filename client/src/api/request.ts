import axios from 'axios'
import { useUserStore } from '../stores/user'

export const API_BASE =
  import.meta.env.VITE_API_BASE ||
  (import.meta.env.PROD ? 'https://readflow-i9k9.onrender.com' : '/api')

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,  // Render 免费实例唤醒需要 5~10 秒
})

api.interceptors.request.use((config) => {
  const token = useUserStore().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      useUserStore().logout()
      if (location.pathname !== '/login') location.href = '/login'
    }
    return Promise.reject(err)
  }
)
