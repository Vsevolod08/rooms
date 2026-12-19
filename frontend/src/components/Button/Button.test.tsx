import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button } from './Button'

describe('Button', () => {
  it('показывает переданный текст', () => {
    render(<Button>Сохранить</Button>)

    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeInTheDocument()
  })

  it('вызывает onClick при клике', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Сохранить</Button>)

    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('не реагирует на клик, если отключена', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick} disabled>Сохранить</Button>)

    const button = screen.getByRole('button', { name: 'Сохранить' })
    await user.click(button)

    expect(button).toBeDisabled()
    expect(onClick).not.toHaveBeenCalled()
  })

  it('не отправляет форму, внутри которой находится', () => {
    render(<form><Button>Сохранить</Button></form>)

    expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
  })
})
