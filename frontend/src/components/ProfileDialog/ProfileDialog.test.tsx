import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { AuthProvider } from '@/context/auth'
import { ProfileDialog } from './ProfileDialog'

describe('ProfileDialog', () => {
  it('загружает профиль из API', async () => {
    render(
      <AuthProvider>
        <ProfileDialog open onClose={vi.fn()} />
      </AuthProvider>,
    )

    expect(await screen.findByLabelText('Имя')).toHaveValue('Администратор')
    expect(screen.getByLabelText('Email')).toHaveValue('admin@example.com')
  })
})
