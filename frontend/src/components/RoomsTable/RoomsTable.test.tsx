import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '@/mocks/node'
import { RoomsTable } from './RoomsTable'

describe('RoomsTable', () => {
  it('показывает индикатор загрузки, а затем строки из API', async () => {
    render(<RoomsTable />)

    expect(screen.getByRole('progressbar')).toBeInTheDocument()
    expect(await screen.findByText('Конференц-зал')).toBeInTheDocument()
    // 1 строка заголовка + 4 аудитории из src/mocks/data.ts
    expect(screen.getAllByRole('row')).toHaveLength(5)
  })

  it('переводит статус и оборудование на русский', async () => {
    render(<RoomsTable />)

    const row = await screen.findByRole('row', { name: /Компьютерный класс/ })

    expect(within(row).getByText('Забронирована')).toBeInTheDocument()
    expect(within(row).getByText('Компьютеры')).toBeInTheDocument()
  })

  it('показывает ошибку, если сервер ответил 500', async () => {
    // axios-интерцептор пишет ошибку в консоль, глушим её, чтобы не засорять вывод
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    server.use(
      http.get('/api/rooms', () => new HttpResponse(null, { status: 500 }))
    )

    render(<RoomsTable />)

    expect(await screen.findByText(/Не удалось загрузить данные/)).toBeInTheDocument()
    expect(consoleError).toHaveBeenCalled()
    consoleError.mockRestore()
  })
})
