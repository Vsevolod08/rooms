import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { buildApp } from '../src/app.js'

const prisma = vi.hoisted(() => ({
  user: { findMany: vi.fn() },
  room: { findUnique: vi.fn() },
  booking: {
    findMany: vi.fn(),
    count: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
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

const room = { id: 'room-1', code: '301', name: 'Переговорная' }
const booking = {
  id: 'booking-1',
  title: 'Планёрка',
  organizer: 'Мария Петрова',
  startAt: new Date('2026-12-21T10:00:00.000Z'),
  endAt: new Date('2026-12-21T11:00:00.000Z'),
  status: 'confirmed',
  room,
}
const expected = {
  id: 'booking-1',
  roomId: 'room-1',
  roomCode: '301',
  roomName: 'Переговорная',
  title: 'Планёрка',
  organizer: 'Мария Петрова',
  startAt: '2026-12-21T10:00:00.000Z',
  endAt: '2026-12-21T11:00:00.000Z',
  status: 'confirmed',
}
const body = {
  roomId: 'room-1',
  title: 'Планёрка',
  organizer: 'Мария Петрова',
  startAt: '2026-12-21T10:00:00Z',
  endAt: '2026-12-21T11:00:00Z',
}

let app: Awaited<ReturnType<typeof buildApp>>

beforeEach(async () => {
  vi.clearAllMocks()
  app = await buildApp({ logger: false })
  prisma.room.findUnique.mockResolvedValue(room)
  prisma.booking.findMany.mockResolvedValue([booking])
  prisma.booking.count.mockResolvedValue(1)
  prisma.booking.findUnique.mockResolvedValue(booking)
  prisma.booking.findFirst.mockResolvedValue(null)
  prisma.booking.create.mockResolvedValue(booking)
  prisma.booking.update.mockResolvedValue(booking)
  prisma.booking.delete.mockResolvedValue(booking)
})

afterEach(async () => {
  await app.close()
})

describe('GET /api/bookings', () => {
  it('возвращает бронирования с развёрнутой аудиторией', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/bookings?roomId=room-1&status=confirmed&from=2026-12-21',
    })

    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ items: [expected], total: 1 })
    expect(prisma.booking.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          roomId: 'room-1',
          status: 'confirmed',
          startAt: expect.objectContaining({ gte: expect.any(Date) }),
        }),
      }),
    )
  })

  it('отвечает 400 на невалидную дату фильтра', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/bookings?from=not-a-date' })

    expect(res.statusCode).toBe(400)
    expect(res.json()).toMatchObject({ status: 400, title: 'Bad Request' })
  })
})

describe('POST /api/bookings', () => {
  it('создаёт бронирование', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/bookings', payload: body })

    expect(res.statusCode).toBe(201)
    expect(res.json()).toEqual(expected)
    expect(prisma.booking.create).toHaveBeenCalled()
  })

  it('отвечает 404, если аудитория не найдена', async () => {
    prisma.room.findUnique.mockResolvedValue(null)

    const res = await app.inject({ method: 'POST', url: '/api/bookings', payload: body })

    expect(res.statusCode).toBe(404)
    expect(prisma.booking.create).not.toHaveBeenCalled()
  })

  it('отвечает 409 на пересечение с другой бронью', async () => {
    prisma.booking.findFirst.mockResolvedValue({ id: 'other' })

    const res = await app.inject({ method: 'POST', url: '/api/bookings', payload: body })

    expect(res.statusCode).toBe(409)
    expect(res.json()).toMatchObject({ status: 409, title: 'Conflict' })
  })

  it('отвечает 400, если конец раньше начала', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: { ...body, endAt: '2026-12-21T09:00:00Z' },
    })

    expect(res.statusCode).toBe(400)
  })
})

describe('GET /api/bookings/:id', () => {
  it('возвращает бронирование', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/bookings/booking-1' })

    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual(expected)
  })

  it('отвечает 404 на неизвестный id', async () => {
    prisma.booking.findUnique.mockResolvedValue(null)

    const res = await app.inject({ method: 'GET', url: '/api/bookings/missing' })

    expect(res.statusCode).toBe(404)
    expect(res.json()).toMatchObject({ detail: "Booking 'missing' not found" })
  })
})

describe('PUT /api/bookings/:id', () => {
  it('обновляет бронирование', async () => {
    const res = await app.inject({
      method: 'PUT',
      url: '/api/bookings/booking-1',
      payload: { ...body, title: 'Новое название' },
    })

    expect(res.statusCode).toBe(200)
    expect(prisma.booking.update).toHaveBeenCalled()
  })

  it('не разрешает пересечение с другой бронью', async () => {
    prisma.booking.findFirst.mockResolvedValue({ id: 'other' })

    const res = await app.inject({
      method: 'PUT',
      url: '/api/bookings/booking-1',
      payload: body,
    })

    expect(res.statusCode).toBe(409)
    expect(prisma.booking.update).not.toHaveBeenCalled()
  })
})

describe('DELETE /api/bookings/:id', () => {
  it('удаляет бронирование', async () => {
    const res = await app.inject({ method: 'DELETE', url: '/api/bookings/booking-1' })

    expect(res.statusCode).toBe(204)
    expect(prisma.booking.delete).toHaveBeenCalledWith({ where: { id: 'booking-1' } })
  })

  it('отвечает 404 на неизвестный id', async () => {
    prisma.booking.findUnique.mockResolvedValue(null)

    const res = await app.inject({ method: 'DELETE', url: '/api/bookings/missing' })

    expect(res.statusCode).toBe(404)
    expect(prisma.booking.delete).not.toHaveBeenCalled()
  })
})
