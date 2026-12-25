import { describe, expect, it } from 'vitest'
import axios, { AxiosError } from 'axios'
import { getReadableErrorMessage } from './http'

function axiosError(status?: number, detail?: unknown): unknown {
  return new AxiosError('Request failed with status code 400', undefined, undefined, undefined,
    status === undefined ? undefined : { status, data: { detail } } as never)
}

describe('getReadableErrorMessage', () => {
  it('возвращает detail из RFC 7807 Problem Details', () => {
    expect(getReadableErrorMessage(axiosError(400, 'endAt must be later than startAt')))
      .toBe('Время окончания должно быть позже времени начала.')
    expect(getReadableErrorMessage(axiosError(409, 'Room is already booked for this period')))
      .toContain('уже забронирована')
  })

  it('переводит подробности сервера на понятный русский текст', () => {
    expect(getReadableErrorMessage(axiosError(400, 'Custom validation detail')))
      .toBe('Custom validation detail')
    expect(getReadableErrorMessage(axiosError(400, 'must match format "email"')))
      .toBe('Проверьте правильность заполнения полей формы.')
  })

  it('сообщает о потере связи, если ответа нет', () => {
    expect(getReadableErrorMessage(axiosError())).toContain('Нет связи с сервером')
  })

  it('даёт понятные сообщения по статусам без detail', () => {
    expect(getReadableErrorMessage(axiosError(400))).toContain('Проверьте правильность')
    expect(getReadableErrorMessage(axiosError(404))).toContain('не найдены')
    expect(getReadableErrorMessage(axiosError(409))).toContain('конфликтуют')
    expect(getReadableErrorMessage(axiosError(503))).toContain('временно недоступен')
  })

  it('не показывает сырой текст axios', () => {
    const error = new axios.AxiosError('Request failed with status code 400')
    expect(getReadableErrorMessage(error)).not.toContain('Request failed')
  })

  it('возвращает fallback для неизвестных ошибок', () => {
    expect(getReadableErrorMessage('boom')).toContain('непредвиденная ошибка')
  })
})
