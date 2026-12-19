/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    watch: { usePolling: !!process.env.CHOKIDAR_USEPOLLING },
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  test: {
    // DOM в Node.js: document, window и localStorage для компонентов
    environment: 'jsdom',
    // Только unit-тесты из src. Без этого Vitest подхватит и e2e/*.spec.ts от Playwright
    include: ['src/**/*.test.{ts,tsx}'],
    // Выполняется перед каждым файлом с тестами
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/main.tsx', 'src/mocks/**', 'src/test/**',
        'src/**/*.test.{ts,tsx}', 'src/**/index.ts', 'src/**/*.types.ts',
      ],
    },
  },
})
