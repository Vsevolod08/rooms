import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthProvider } from '@/context/auth'
import { Header } from './Header'

function renderHeader(activeNavId = 'catalog') {
  const onNavigate = vi.fn()
  render(
    <AuthProvider>
      <Header activeNavId={activeNavId} onNavigate={onNavigate} />
    </AuthProvider>
  )
  return { onNavigate }
}

describe('Header', () => {
  it('отмечает активную вкладку через aria-current', () => {
    renderHeader('bookings')

    const nav = screen.getByRole('navigation', { name: 'Основная навигация' })
    const tabs = within(nav).getAllByRole('button')

    expect(tabs).toHaveLength(3)
    expect(within(nav).getByRole('button', { name: 'Управление бронированием' }))
      .toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('button', { name: 'Настройки' }))
      .not.toHaveAttribute('aria-current')
  })

  it('передаёт id вкладки в onNavigate', async () => {
    const user = userEvent.setup()
    const { onNavigate } = renderHeader()

    await user.click(screen.getByRole('button', { name: 'Настройки' }))

    expect(onNavigate).toHaveBeenCalledWith('settings')
  })

  it('показывает NN для гостя', () => {
    renderHeader()

    expect(screen.getByTitle('Гость')).toHaveTextContent('NN')
  })

  it('берёт пользователя из localStorage и показывает инициалы', async () => {
    localStorage.setItem('rb:user', JSON.stringify({ name: 'Мария Петрова' }))
    renderHeader()

    expect(await screen.findByTitle('Мария Петрова')).toHaveTextContent('МП')
  })
})
