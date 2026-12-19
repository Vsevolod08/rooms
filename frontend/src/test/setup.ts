import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { cleanup } from '@testing-library/react'
import { server } from '@/mocks/node'

// Запросы без обработчика роняют тест, а не уходят молча в сеть
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

afterEach(() => {
  cleanup()               // размонтируем всё, что отрисовал тест
  server.resetHandlers()  // убираем обработчики, добавленные через server.use()
  localStorage.clear()
})

afterAll(() => server.close())
