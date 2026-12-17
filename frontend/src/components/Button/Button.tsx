import { type ComponentPropsWithoutRef } from 'react'
import clsx from 'clsx'
import s from './Button.module.css'

type ButtonVariant = 'primary' | 'secondary'
type ButtonSize = 'sm' | 'md' | 'lg'

// Базовые нативные пропсы кнопки (type, autoFocus, aria-*, и т.д.)
type NativeButtonProps = ComponentPropsWithoutRef<'button'>

interface ButtonProps extends NativeButtonProps {
  variant?: ButtonVariant
  size?: ButtonSize
  // className, disabled и children уже есть в NativeButtonProps,
  // дублировать не обязательно
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button', // внутри формы нативный дефолт — submit, задаём button, чтобы клик не отправлял форму
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      {...rest}
      className={clsx(
        s.button,
        s[variant],
        s[size],
        rest.disabled && s.disabled,
        rest.className,
      )}
    >
      {children}
    </button>
  )
}
