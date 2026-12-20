import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { buildApp } from '../src/app.js'

const prisma = vi.hoisted(() => ({
  user: { findMany: vi.fn() },
  room: {
    findMany: vi.fn(),
    count: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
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

const room = {
  id: 'room-1',
  code: '301',
  name: 'Переговорная',
  capacity: 8,
  equipment: ['wifi'],
  status: 'available',
}

const body = {
  code: '301',
  name: 'Переговорная',
  capacity: 8,
  equipment: ['wifi'],
}

let app: Awaited<ReturnType<typeof buildApp>>

beforeEach(async () => {
  app = await buildApp({ logger: false })
  prisma.room.findMany.mockResolvedValue([room])
  prisma.room.count.mockResolvedValue(1)
  prisma.room.findUnique.mockResolvedValue(null)
  prisma.room.findFirst.mockResolvedValue(null)
  prisma.room.create.mockResolvedValue(room)
  prisma.room.update.mockResolvedValue(room)
  prisma.room.delete.mockResolvedValue(room)
})

afterEach(async () => {
  await app.close()
})

describe('GET /api/rooms', () => {
  it('возвращает список аудиторий с пагинацией', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/rooms?page=2' })

    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ items: [room], page: 2, total: 1 })
    expect(prisma.room.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 50, take: 50 }))
  })
})

describe('POST /api/rooms', () => {
  it('создаёт аудиторию', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/rooms',
      payload: body,
    })

    expect(res.statusCode).toBe(201)
    expect(res.json()).toEqual(room)
    expect(prisma.room.create).toHaveBeenCalled()
  })

  it('отвечает 409 на дубль кода', async () => {
    prisma.room.findUnique.mockResolvedValue({ id: 'other' })

    const res = await app.inject({
      method: 'POST',
      url: '/api/rooms',
      payload: body,
    })

    expect(res.statusCode).toBe(409)
    expect(res.json()).toMatchObject({ status: 409, title: 'Conflict' })
  })

  it('отвечает 400 на невалидное тело', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/rooms',
      payload: { ...body, capacity: 0 },
    })

    expect(res.statusCode).toBe(400)
    expect(res.json()).toMatchObject({ status: 400, title: 'Bad Request' })
  })
})

describe('GET /api/rooms/:id', () => {
  it('возвращает аудиторию', async () => {
    prisma.room.findUnique.mockResolvedValue(room)
    const res = await app.inject({ method: 'GET', url: '/api/rooms/room-1' })

    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual(room)
  })

  it('отвечает 404 на неизвестный id', async () => {
    prisma.room.findUnique.mockResolvedValue(null)

    const res = await app.inject({ method: 'GET', url: '/api/rooms/missing' })

    expect(res.statusCode).toBe(404)
    expect(res.json()).toMatchObject({ status: 404, detail: "Room 'missing' not found" })
  })
})

describe('PUT /api/rooms/:id', () => {
  it('обновляет аудиторию', async () => {
    prisma.room.findUnique.mockResolvedValue(room)
    const res = await app.inject({
      method: 'PUT',
      url: '/api/rooms/room-1',
      payload: { ...body, name: 'Новое название' },
    })

    expect(res.statusCode).toBe(200)
    expect(prisma.room.update).toHaveBeenCalled()
  })

  it('не разрешает занять код другой аудитории', async () => {
    prisma.room.findUnique.mockResolvedValue(room)
    prisma.room.findFirst.mockResolvedValue({ id: 'other' })

    const res = await app.inject({
      method: 'PUT',
      url: '/api/rooms/room-1',
      payload: body,
    })

    expect(res.statusCode).toBe(409)
    expect(prisma.room.update).not.toHaveBeenCalled()
  })
})

describe('DELETE /api/rooms/:id', () => {
  it('удаляет аудиторию', async () => {
    prisma.room.findUnique.mockResolvedValue(room)
    const res = await app.inject({ method: 'DELETE', url: '/api/rooms/room-1' })

    expect(res.statusCode).toBe(204)
    expect(prisma.room.delete).toHaveBeenCalledWith({ where: { id: 'room-1' } })
  })

  it('отвечает 404 на неизвестный id', async () => {
    prisma.room.findUnique.mockResolvedValue(null)

    const res = await app.inject({ method: 'DELETE', url: '/api/rooms/missing' })

    expect(res.statusCode).toBe(404)
    expect(prisma.room.delete).not.toHaveBeenCalled()
  })
})
