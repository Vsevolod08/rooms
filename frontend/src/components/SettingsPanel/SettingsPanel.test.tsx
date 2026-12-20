import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SettingsPanel } from './SettingsPanel'

describe('SettingsPanel', () => {
  it('загружает и сохраняет настройки через API', async () => {
    const user = userEvent.setup()
    render(<SettingsPanel />)

    const title = await screen.findByLabelText('Название приложения')
    expect(title).toHaveValue('Room Booking')

    await user.clear(title)
    await user.type(title, 'Room Booking Pro')
    await user.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(await screen.findByText('Настройки сохранены')).toBeInTheDocument()
  })
})
