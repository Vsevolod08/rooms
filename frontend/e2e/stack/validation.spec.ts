import { test, expect } from '@playwright/test'

function toLocalInput(iso: string): string {
  const date = new Date(iso)
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

test('форма бронирования останавливает некорректный интервал до отправки запроса', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Основная навигация' })
  await nav.getByRole('button', { name: 'Управление бронированием' }).click()
  await expect(page.getByText('Планирование квартала')).toBeVisible()

  let posted = false
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().includes('/api/bookings')) posted = true
  })

  await page.getByRole('button', { name: 'Добавить' }).click()
  await page.getByLabel('Название').fill('Проверка интервала')
  await page.getByLabel('Организатор').fill('Тест')
  await page.getByLabel('Начало').fill('2026-12-21T16:00')
  await page.getByLabel('Окончание').fill('2026-12-21T15:30')
  await expect(page.getByText('Окончание должно быть позже начала.')).toBeVisible()
  await page.getByRole('button', { name: 'Сохранить' }).click()

  await expect(page.getByText('Время окончания должно быть позже времени начала.')).toBeVisible()
  expect(posted).toBe(false)
})

test('серверный конфликт 409 показывается понятным предупреждением', async ({ page, request }) => {
  const existing = await (await request.get('/api/bookings')).json()
  const booking = existing.items[0]

  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Основная навигация' })
  await nav.getByRole('button', { name: 'Управление бронированием' }).click()
  await expect(page.getByText('Планирование квартала')).toBeVisible()

  await page.getByRole('button', { name: 'Добавить' }).click()
  await page.getByLabel('Название').fill('Конфликтующий запрос')
  await page.getByLabel('Организатор').fill('Тест')
  await page.getByLabel('Аудитория').last().click()
  await page.getByRole('option', { name: `${booking.roomCode} — ${booking.roomName}` }).click()
  await page.getByLabel('Начало').fill(toLocalInput(booking.startAt))
  await page.getByLabel('Окончание').fill(toLocalInput(booking.endAt))
  await page.getByRole('button', { name: 'Сохранить' }).click()

  await expect(page.getByText(/уже забронирована/)).toBeVisible()
  await expect(page.getByText(/Request failed/)).toHaveCount(0)
})
