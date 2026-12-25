import axios from 'axios'

// Пустое значение из .env.production тоже считаем «не задано» — тогда работает прод-сборка в Compose.
const API_BASE = import.meta.env.VITE_API_URL || '/api'

export const http = axios.create({
  baseURL: API_BASE,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
})

const DETAIL_MESSAGES: Record<string, string> = {
  'endAt must be later than startAt': 'Время окончания должно быть позже времени начала.',
  'Room is already booked for this period': 'На выбранное время эта аудитория уже забронирована. Выберите другой интервал или аудиторию.',
  'Body is not valid JSON but content-type is set to \'application/json\'': 'Не удалось отправить данные формы. Попробуйте ещё раз.',
}

function isTechnicalDetail(detail: string): boolean {
  return /^must\s/.test(detail) || /^Body is not valid JSON/.test(detail)
}

export function getReadableErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    const data = error.response?.data as { detail?: unknown; title?: unknown } | undefined
    const detail = data?.detail
    if (typeof detail === 'string' && detail.trim()) {
      if (DETAIL_MESSAGES[detail]) return DETAIL_MESSAGES[detail]
      if (!isTechnicalDetail(detail)) return detail
      if (status === 400) return 'Проверьте правильность заполнения полей формы.'
    }

    if (!error.response) {
      return 'Нет связи с сервером. Проверьте подключение к интернету и попробуйте снова.'
    }

    switch (status) {
      case 400:
        return 'Проверьте правильность заполнения полей формы.'
      case 401:
      case 403:
        return 'Недостаточно прав для выполнения этого действия.'
      case 404:
        return 'Запрашиваемые данные не найдены.'
      case 409:
        return 'Данные конфликтуют с существующей записью. Обновите страницу и попробуйте снова.'
      case 429:
        return 'Слишком много запросов. Подождите немного и попробуйте снова.'
      case 500:
      case 502:
      case 503:
      case 504:
        return 'Сервис временно недоступен. Попробуйте ещё раз через минуту.'
      default:
        return 'Не удалось выполнить запрос. Попробуйте ещё раз.'
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message
  }

  return 'Произошла непредвиденная ошибка. Попробуйте ещё раз.'
}

http.interceptors.response.use(
  (r) => r,
  (err) => {
    console.error('HTTP error:', err)
    throw err
  },
)
