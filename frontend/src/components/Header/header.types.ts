import { type SvgIconComponent } from '@mui/icons-material'

// Описание навигационной вкладки
export interface NavItem {
  id: string
  label: string
  icon?: SvgIconComponent
  href?: string
}

// Краткие данные пользователя для шапки (имя, аватар)
export interface UserBrief {
  name: string
  avatarUrl?: string
}
