import { describe, it, expect } from 'vitest'
import { getInitials } from './header.utils'

describe('getInitials', () => {
  it('возвращает первые буквы имени и фамилии', () => {
    // Arrange: готовим входные данные
    const name = 'Мария Петрова'

    // Act: вызываем проверяемую функцию
    const result = getInitials(name)

    // Assert: сравниваем результат с ожидаемым
    expect(result).toBe('МП')
  })

  it.each([
    { name: undefined, expected: 'NN' },
    { name: '', expected: 'NN' },
    { name: 'анна', expected: 'А' },
    { name: '  иван   сидоров ', expected: 'ИС' },
    { name: 'Анна Мария Петрова', expected: 'АМ' },
    { name: '   ', expected: 'NN' },
  ])('для «$name» возвращает $expected', ({ name, expected }) => {
    expect(getInitials(name)).toBe(expected)
  })
})
