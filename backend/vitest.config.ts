import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // Перед каждым тестом сбрасываем настройки всех vi.fn(), чтобы
    // mockResolvedValue из одного теста не влиял на соседние
    mockReset: true,
  },
})
