import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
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

    expect(await screen.findByText(/Не удалось загрузить данные/)).toBeInTheDocument()
    consoleError.mockRestore()
  })
})
