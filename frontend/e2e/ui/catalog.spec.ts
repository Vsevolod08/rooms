import { test, expect } from '@playwright/test'

const rooms = {
  items: [
    { id: '1', code: '301', name: 'Переговорная', capacity: 8, equipment: ['wifi'], status: 'available' },
    { id: '2', code: '302', name: 'Лаборатория', capacity: 16, equipment: ['computers', 'board'], status: 'maintenance' },
  ],
  page: 1,
  total: 2,
}

const bookings = {
  items: [
    {
      id: 'booking-1',
      roomId: '1',
      roomCode: '301',
      roomName: 'Переговорная',
      title: 'Планирование квартала',
      organizer: 'Мария Петрова',
      startAt: '2099-12-21T10:00:00.000Z',
      endAt: '2099-12-21T11:00:00.000Z',
      status: 'confirmed',
    },
  ],
  total: 1,
}

const settings = {
  items: [
    { key: 'app.title', value: 'Room Booking' },
    { key: 'booking.workdayStart', value: '09:00' },
    { key: 'booking.workdayEnd', value: '18:00' },
    { key: 'booking.maxDurationHours', value: '8' },
    { key: 'notifications.email', value: 'admin@example.com' },
  ],
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/rooms**', (route) => route.fulfill({ json: rooms }))
  await page.route('**/api/bookings**', (route) => route.fulfill({ json: bookings }))
  await page.route('**/api/settings**', (route) => route.fulfill({ json: settings }))
  await page.route('**/api/profile**', async (route) => {
    if (route.request().method() === 'PUT') {
      await route.fulfill({ json: route.request().postDataJSON() })
    } else {
      await route.fulfill({ json: { name: 'Администратор', email: 'admin@example.com', avatarUrl: '' } })
    }
  })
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

test('переключает вкладки и показывает данные бэкенда', async ({ page }) => {
  await page.goto('/')

  const nav = page.getByRole('navigation', { name: 'Основная навигация' })
  const settingsTab = nav.getByRole('button', { name: 'Настройки' })
  await settingsTab.click()

  await expect(settingsTab).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('button', { name: 'Каталог аудиторий' })).not.toHaveAttribute('aria-current')
  await expect(page.getByText('Настройки приложения')).toBeVisible()
  await expect(page.getByLabel('Название приложения')).toHaveValue('Room Booking')

  const bookingsTab = nav.getByRole('button', { name: 'Управление бронированием' })
  await bookingsTab.click()

  await expect(page.getByText('Бронирования', { exact: true })).toBeVisible()
  await expect(page.getByText('Планирование квартала')).toBeVisible()
  await expect(page.getByText('Переговорная').first()).toBeVisible()
})

test('редактирует профиль через кнопку аватара', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('rb:user', JSON.stringify({ name: 'Мария Петрова' }))
  })

  await page.goto('/')
  await expect(page.getByTitle('Мария Петрова')).toHaveText('МП')

  await page.getByRole('button', { name: 'Профиль' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('Профиль пользователя')).toBeVisible()
  await dialog.getByLabel('Имя').fill('Анна Смирнова')
  await dialog.getByRole('button', { name: 'Сохранить' }).click()

  await expect(page.getByTitle('Анна Смирнова')).toHaveText('АС')
})
