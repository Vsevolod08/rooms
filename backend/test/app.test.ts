import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { Type as T } from '@sinclair/typebox'
import { buildApp } from '../src/app.js'

// Фейковый Prisma: только те методы, которые вызывают наши маршруты.
// vi.hoisted нужен, потому что vi.mock ниже Vitest поднимает в самое начало файла,
// выше всех import и объявлений переменных.
const prisma = vi.hoisted(() => ({
  user: { findMany: vi.fn() },
  $queryRaw: vi.fn(),
  $disconnect: vi.fn(),
}))

// Подменяем Prisma-плагин целиком: вместо подключения к Postgres он кладёт в app.prisma наш фейк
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
  app = await buildApp({ logger: false })
})

afterEach(async () => {
  await app.close()
})

describe('GET /api/health', () => {
  it('возвращает ok: true, если база отвечает', async () => {
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }])

    const res = await app.inject({ method: 'GET', url: '/api/health' })

    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ ok: true })
  })

  it('возвращает 503 в формате Problem Details, если база недоступна', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('connection refused'))

    const res = await app.inject({ method: 'GET', url: '/api/health' })

    expect(res.statusCode).toBe(503)
    expect(res.headers['content-type']).toContain('application/problem+json')
    expect(res.json()).toMatchObject({ status: 503, detail: 'Database ping failed' })
  })
})

describe('GET /api/users', () => {
  it('отдаёт только поля из схемы ответа', async () => {
    prisma.user.findMany.mockResolvedValue([
      { id: 'u-1', email: 'alice@example.com', passwordHash: 'secret' },
    ])

    const res = await app.inject({ method: 'GET', url: '/api/users' })

    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual([{ id: 'u-1', email: 'alice@example.com' }])
    expect(prisma.user.findMany).toHaveBeenCalledWith({ select: { id: true, email: true } })
  })
})

describe('обработка ошибок', () => {
  it('отвечает 404 в формате Problem Details на неизвестный маршрут', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/unknown' })

    expect(res.statusCode).toBe(404)
    expect(res.json()).toEqual({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      detail: 'Route GET /api/unknown not found',
      instance: '/api/unknown',
    })
  })

  it('превращает ошибку валидации в 400 с полем errorsText', async () => {
    // Временный маршрут со схемой. До первого inject приложение ещё можно дополнять
    app.get(
      '/api/echo',
      { schema: { querystring: T.Object({ n: T.Integer() }) } },
      async (req) => req.query
    )

    const res = await app.inject({ method: 'GET', url: '/api/echo?n=abc' })

    expect(res.statusCode).toBe(400)
    expect(res.json()).toMatchObject({
      status: 400,
      title: 'Bad Request',
      errorsText: 'must be integer',
    })
  })
})

describe('CORS', () => {
  it('разрешает запросы с localhost', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/health',
      headers: { origin: 'http://localhost:5173' },
    })

    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173')
  })

  it('не разрешает запросы с чужого домена', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/health',
      headers: { origin: 'https://evil.example' },
    })

    expect(res.headers['access-control-allow-origin']).toBeUndefined()
  })
})
