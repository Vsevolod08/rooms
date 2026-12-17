import axios from 'axios'

// Пустое значение из .env.production тоже считаем «не задано» — тогда работает прод-сборка в Compose.
const API_BASE = import.meta.env.VITE_API_URL || '/api'

export const http = axios.create({
  baseURL: API_BASE,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.response.use(
  (r) => r,
  (err) => {
    console.error('HTTP error:', err)
    throw err
  },
)
