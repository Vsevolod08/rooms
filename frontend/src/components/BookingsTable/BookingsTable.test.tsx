import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/mocks/node'
import { BookingsTable } from './BookingsTable'

describe('BookingsTable', () => {
  it('показывает бронирования из API', async () => {
    render(<BookingsTable />)

    expect(screen.getByRole('progressbar')).toBeInTheDocument()
    const title = await screen.findByText('Планирование квартала')
    const row = title.closest('tr')

    expect(row).not.toBeNull()
    expect(within(row as HTMLElement).getByText('Подтверждено')).toBeInTheDocument()
    expect(row).toHaveTextContent('201 — Конференц-зал')
  })

  it('показывает ошибку, если API бронирований недоступен', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    server.use(http.get('/api/bookings', () => new HttpResponse(null, { status: 500 })))

    render(<BookingsTable />)

    expect(await screen.findByText(/Сервис временно недоступен/)).toBeInTheDocument()
    consoleError.mockRestore()
  })

  it('не отправляет запрос, если окончание раньше начала, и показывает предупреждение', async () => {
    const user = userEvent.setup()
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const postSpy = vi.fn(() => new HttpResponse(null, { status: 500 }))
    server.use(http.post('/api/bookings', postSpy))

    render(<BookingsTable />)
    await screen.findByText('Планирование квартала')

    await user.click(screen.getByRole('button', { name: 'Добавить' }))
    await user.type(await screen.findByLabelText(/Название/), 'Тест')
    await user.type(screen.getByLabelText(/Организатор/), 'Иван')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))
    expect(await screen.findByText('Укажите время начала и окончания бронирования.')).toBeInTheDocument()

    // Заполняем интервал, где окончание раньше начала
    const start = screen.getByLabelText(/Начало/)
    const end = screen.getByLabelText(/Окончание/)
    await user.clear(start)
    await user.type(start, '2026-12-21T16:00')
    await user.clear(end)
    await user.type(end, '2026-12-21T15:30')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(screen.getByText('Время окончания должно быть позже времени начала.')).toBeInTheDocument()
    expect(postSpy).not.toHaveBeenCalled()
    consoleError.mockRestore()
  })

  it('показывает понятное объявление вместо сырой ошибки axios при 409', async () => {
    const user = userEvent.setup()
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    server.use(
      http.post('/api/bookings', () => HttpResponse.json(
        { type: 'about:blank', title: 'Conflict', status: 409, detail: 'Room is already booked for this period' },
        { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
      )),
    )

    render(<BookingsTable />)
    await screen.findByText('Планирование квартала')

    await user.click(screen.getByRole('button', { name: 'Добавить' }))
    await user.type(await screen.findByLabelText(/Название/), 'Тест')
    await user.type(screen.getByLabelText(/Организатор/), 'Иван')
    const start = screen.getByLabelText(/Начало/)
    const end = screen.getByLabelText(/Окончание/)
    await user.clear(start)
    await user.type(start, '2026-12-21T10:00')
    await user.clear(end)
    await user.type(end, '2026-12-21T11:00')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(await screen.findByText(/уже забронирована/)).toBeInTheDocument()
    expect(screen.queryByText(/Request failed/)).not.toBeInTheDocument()
    consoleError.mockRestore()
  })
})
