import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { buildApp } from '../src/app.js'

const prisma = vi.hoisted(() => ({
  user: { findMany: vi.fn() },
  room: { findUnique: vi.fn() },
  booking: { findMany: vi.fn(), count: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn() },
  setting: { findMany: vi.fn(), upsert: vi.fn() },
  $queryRaw: vi.fn(),
  $disconnect: vi.fn(),
}))

vi.mock('../src/plugins/prisma.js', async () => {
  const { default: fp } = await import('fastify-plugin')
  return {
    default: fp(async (app) => {
      app.decorate('prisma', prisma)
    }),
  }
})

let app: Awaited<ReturnType<typeof buildApp>>

beforeEach(async () => {
  vi.clearAllMocks()
  app = await buildApp({ logger: false })
  prisma.setting.findMany.mockResolvedValue([
    { key: 'app.title', value: 'Room Booking' },
    { key: 'booking.workdayStart', value: '09:00' },
  ])
  prisma.setting.upsert.mockImplementation(async ({ create }: { create: { key: string; value: string } }) => create)
})

afterEach(async () => {
  await app.close()
})

describe('GET /api/settings', () => {
  it('возвращает настройки из базы', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/settings' })

    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({
      items: [
        { key: 'app.title', value: 'Room Booking' },
        { key: 'booking.workdayStart', value: '09:00' },
      ],
    })
    expect(prisma.setting.findMany).toHaveBeenCalledWith({
      select: { key: true, value: true },
      orderBy: { key: 'asc' },
    })
  })
})

describe('PUT /api/settings/:key', () => {
  it('создаёт или обновляет настройку', async () => {
    const res = await app.inject({
      method: 'PUT',
      url: '/api/settings/app.title',
      payload: { value: 'Новое название' },
    })

    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ key: 'app.title', value: 'Новое название' })
    expect(prisma.setting.upsert).toHaveBeenCalledWith({
      where: { key: 'app.title' },
      create: { key: 'app.title', value: 'Новое название' },
      update: { value: 'Новое название' },
      select: { key: true, value: true },
    })
  })

  it('отклоняет пустое значение настройки', async () => {
    const res = await app.inject({
      method: 'PUT',
      url: '/api/settings/app.title',
      payload: { value: '' },
    })

    expect(res.statusCode).toBe(400)
    expect(prisma.setting.upsert).not.toHaveBeenCalled()
  })
})

describe('/api/profile', () => {
  it('возвращает профиль с значениями по умолчанию', async () => {
    prisma.setting.findMany.mockResolvedValue([{ key: 'profile.name', value: 'Администратор' }])

    const res = await app.inject({ method: 'GET', url: '/api/profile' })

    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ name: 'Администратор', email: '', avatarUrl: '' })
  })

  it('сохраняет профиль в настройки', async () => {
    const payload = { name: 'Мария Петрова', email: 'maria@example.com', avatarUrl: '' }
    const res = await app.inject({ method: 'PUT', url: '/api/profile', payload })

    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual(payload)
    expect(prisma.setting.upsert).toHaveBeenCalledTimes(3)
  })

  it('отклоняет некорректный email в профиле', async () => {
    const res = await app.inject({
      method: 'PUT',
      url: '/api/profile',
      payload: { name: 'Мария', email: 'not-an-email', avatarUrl: '' },
    })

    expect(res.statusCode).toBe(400)
    expect(prisma.setting.upsert).not.toHaveBeenCalled()
  })
})
