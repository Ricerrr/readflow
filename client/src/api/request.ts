import axios from 'axios'
import { useUserStore } from '../stores/user'

export const API_BASE =
  import.meta.env.VITE_API_BASE ||
  (import.meta.env.PROD ? 'https://readflow-i9k9.onrender.com/api' : '/api')

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,  // Render 免费实例唤醒需要 5~10 秒，留足余量
})

// 自动重试：首次超时或网络错误时再请求一次（Render 刚唤醒时第一次请求可能超时）
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const config = err.config
    if (!config || config.__retry) return Promise.reject(err)
    // 只对超时 / 网络错误重试一次，4xx/5xx 不重试
    const isTimeout = err.code === 'ECONNABORTED'
    const isNetwork = !err.response
    if (isTimeout || isNetwork) {
      config.__retry = true
      return api(config)
    }
    return Promise.reject(err)
  }
)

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
