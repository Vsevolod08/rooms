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
})
