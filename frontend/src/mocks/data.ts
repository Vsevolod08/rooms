import type { RoomsResponseDto } from '@/api/roomsApi'
import type { BookingsResponseDto } from '@/api/bookingsApi'
import type { ProfileDto } from '@/api/profileApi'
import type { SettingDto } from '@/api/settingsApi'

export const roomsPayload: RoomsResponseDto = {
  items: [
    {
      id: '201',
      code: '201',
      name: 'Конференц-зал',
      capacity: 50,
      equipment: ['projector', 'microphone', 'wifi'],
      status: 'available',
    },
    {
      id: '101',
      code: '101',
      name: 'Лекционная аудитория',
      capacity: 120,
      equipment: ['projector', 'wifi'],
      status: 'available',
    },
    {
      id: '102',
      code: '102',
      name: 'Компьютерный класс',
      capacity: 30,
      equipment: ['computers', 'projector', 'board', 'wifi'],
      status: 'booked',
    },
    {
      id: '202',
      code: '202',
      name: 'Семинарская',
      capacity: 25,
      equipment: ['board', 'wifi'],
      status: 'maintenance',
    },
  ],
  page: 1,
  total: 156,
}

export const bookingsPayload: BookingsResponseDto = {
  items: [
    {
      id: 'booking-1',
      roomId: '201',
      roomCode: '201',
      roomName: 'Конференц-зал',
      title: 'Планирование квартала',
      organizer: 'Мария Петрова',
      startAt: '2099-12-21T10:00:00.000Z',
      endAt: '2099-12-21T11:00:00.000Z',
      status: 'confirmed',
    },
    {
      id: 'booking-2',
      roomId: '102',
      roomCode: '102',
      roomName: 'Компьютерный класс',
      title: 'Семинар',
      organizer: 'Иван Сидоров',
      startAt: '2099-12-22T12:00:00.000Z',
      endAt: '2099-12-22T13:00:00.000Z',
      status: 'cancelled',
    },
  ],
  total: 2,
}

export const settingsPayload: SettingDto[] = [
  { key: 'app.title', value: 'Room Booking' },
  { key: 'booking.workdayStart', value: '09:00' },
  { key: 'booking.workdayEnd', value: '18:00' },
  { key: 'booking.maxDurationHours', value: '8' },
  { key: 'notifications.email', value: 'admin@example.com' },
]

export const profilePayload: ProfileDto = {
  name: 'Администратор',
  email: 'admin@example.com',
  avatarUrl: '',
}
