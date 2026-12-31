import type { ReactNode } from 'react'
import SectionEyebrow from '../ui/SectionEyebrow/SectionEyebrow'

interface SectionHeadingProps {
  title: string
  subtitle?: string
  subtitleUnderlined?: boolean
  description?: string
  eyebrow?: string
  align?: 'center' | 'left'
  id?: string
  className?: string
  extra?: ReactNode
}

export default function SectionHeading({
  title,
  subtitle,
  subtitleUnderlined = false,
  description,
  eyebrow,
  align = 'center',
  id,
  className = '',
  extra,
}: SectionHeadingProps) {
  return (
    <div
      className={`mkt-section-head mkt-section-head--${align}${
        className ? ` ${className}` : ''
      }`}
    >
      {eyebrow && (
        <SectionEyebrow className="mkt-eyebrow">
          {eyebrow}
        </SectionEyebrow>
      )}

      <h2 id={id} className="mkt-h2">
        {title}
      </h2>

      {subtitle && (
        <p
          className={`mkt-subtitle${
            subtitleUnderlined ? ' mkt-subtitle--underlined' : ''
          }`}
        >
          {subtitle}
        </p>
      )}

      {description && (
        <p className="mkt-section-desc">{description}</p>
      )}

      {extra}
    </div>
  )
}
