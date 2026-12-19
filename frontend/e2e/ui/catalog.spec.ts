import { test, expect } from '@playwright/test'

const rooms = {
  items: [
    { id: '1', code: '301', name: 'Переговорная', capacity: 8, equipment: ['wifi'], status: 'available' },
    { id: '2', code: '302', name: 'Лаборатория', capacity: 16, equipment: ['computers', 'board'], status: 'maintenance' },
  ],
  page: 1,
  total: 2,
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/rooms**', (route) => route.fulfill({ json: rooms }))
})

test('показывает аудитории, которые вернул API', async ({ page }) => {
  await page.goto('/')

  // 1 строка заголовка + 2 аудитории
  await expect(page.getByRole('row')).toHaveCount(3)

  const lab = page.getByRole('row', { name: /Лаборатория/ })
  await expect(lab).toContainText('На обслуживании')
  await expect(lab).toContainText('Компьютеры')
})

test('сообщает об ошибке, если API ответил 500', async ({ page }) => {
  await page.route('**/api/rooms**', (route) => route.fulfill({ status: 500 }))

  await page.goto('/')

  await expect(page.getByText(/Не удалось загрузить данные/)).toBeVisible()
})

test('переключает активную вкладку', async ({ page }) => {
  await page.goto('/')

  const nav = page.getByRole('navigation', { name: 'Основная навигация' })
  const settings = nav.getByRole('button', { name: 'Настройки' })
  await settings.click()

  await expect(settings).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('button', { name: 'Каталог аудиторий' })).not.toHaveAttribute('aria-current')
})

test('показывает инициалы пользователя из localStorage', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('rb:user', JSON.stringify({ name: 'Мария Петрова' }))
  })

  await page.goto('/')

  await expect(page.getByTitle('Мария Петрова')).toHaveText('МП')
})
