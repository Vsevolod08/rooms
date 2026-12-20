import { http as msw, HttpResponse } from 'msw'
import { bookingsPayload, profilePayload, roomsPayload, settingsPayload } from './data'
import type { BookingDto, BookingInputDto, ProfileDto } from '@/api'

export const handlers = [
  msw.get('/api/rooms', ({ request }) => {
    const url = new URL(request.url)
    const page = Number(url.searchParams.get('page') ?? '1')
    return HttpResponse.json({ ...roomsPayload, page })
  }),

  msw.get('/api/bookings', () => HttpResponse.json(bookingsPayload)),

  msw.post('/api/bookings', async ({ request }) => {
    const body = (await request.json()) as BookingInputDto
    const room = roomsPayload.items.find((item) => item.id === body.roomId)
    const created: BookingDto = {
      id: `booking-${Date.now()}`,
      roomId: body.roomId,
      roomCode: room?.code ?? '',
      roomName: room?.name ?? '',
      title: body.title,
      organizer: body.organizer,
      startAt: body.startAt,
      endAt: body.endAt,
      status: body.status,
    }
    return HttpResponse.json(created, { status: 201 })
  }),

  msw.put('/api/bookings/:id', async ({ request, params }) => {
    const body = (await request.json()) as BookingInputDto
    const current = bookingsPayload.items.find((item) => item.id === params.id)
    const updated: BookingDto = {
      ...(current ?? bookingsPayload.items[0]),
      ...body,
      id: params.id as string,
    }
    return HttpResponse.json(updated)
  }),

  msw.delete('/api/bookings/:id', () => new HttpResponse(null, { status: 204 })),

  msw.get('/api/settings', () => HttpResponse.json({ items: settingsPayload })),

  msw.put('/api/settings/:key', async ({ request, params }) => {
    const { value } = (await request.json()) as { value: string }
    return HttpResponse.json({ key: params.key, value })
  }),

  msw.get('/api/profile', () => HttpResponse.json(profilePayload)),

  msw.put('/api/profile', async ({ request }) => {
    const profile = (await request.json()) as ProfileDto
    return HttpResponse.json(profile)
  }),
]
