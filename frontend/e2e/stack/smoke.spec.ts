import { test, expect } from '@playwright/test'

test('backend отвечает и видит базу данных', async ({ request }) => {
  const res = await request.get('/api/health')

  expect(res.status()).toBe(200)
  expect(await res.json()).toEqual({ ok: true })
})

test('список пользователей приходит из Postgres', async ({ request }) => {
  const res = await request.get('/api/users')

  expect(res.status()).toBe(200)
  expect(Array.isArray(await res.json())).toBe(true)

  const bookings = await request.get('/api/bookings')
  expect(bookings.status()).toBe(200)
  expect((await bookings.json()).items.length).toBeGreaterThan(0)

  const settings = await request.get('/api/settings')
  expect(settings.status()).toBe(200)
  expect((await settings.json()).items).toEqual(expect.arrayContaining([
    expect.objectContaining({ key: 'app.title' }),
  ]))
})

test('неизвестный маршрут API отвечает Problem Details', async ({ request }) => {
  const res = await request.get('/api/does-not-exist')

  expect(res.status()).toBe(404)
  expect(res.headers()['content-type']).toContain('application/problem+json')
})

test('NGINX отдаёт OpenAPI-спецификацию', async ({ request }) => {
  const res = await request.get('/openapi.json')

  expect(res.status()).toBe(200)
  expect((await res.json()).info.title).toBe('Rooms API')
})

test('фронтенд открывается через NGINX', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByText('Room Booking')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Основная навигация' })).toBeVisible()
  // таблица должна прийти из реального API, а не из моков
  await expect(page.getByText('Конференц-зал')).toBeVisible()

  const nav = page.getByRole('navigation', { name: 'Основная навигация' })
  await nav.getByRole('button', { name: 'Управление бронированием' }).click()
  await expect(page.getByText('Планирование квартала')).toBeVisible()

  await nav.getByRole('button', { name: 'Настройки' }).click()
  await expect(page.getByText('Настройки приложения')).toBeVisible()
  await expect(page.getByLabel('Название приложения')).toHaveValue('Room Booking')
})
