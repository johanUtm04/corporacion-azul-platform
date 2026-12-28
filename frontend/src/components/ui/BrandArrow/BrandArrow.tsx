import './BrandArrow.css'

interface BrandArrowProps {
  direction?: 'up-right' | 'right'
  className?: string
}

export default function BrandArrow({
  direction = 'up-right',
  className = '',
}: BrandArrowProps) {
  return (
    <svg
      className={`brand-arrow brand-arrow--${direction}${className ? ` ${className}` : ''}`}
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === 'up-right' ? (
        <path d="M4.5 11.5L11.5 4.5M5.2 4.5h6.3v6.3" />
      ) : (
        <path d="M2.8 8h10.4M8.6 3.4L13.2 8l-4.6 4.6" />
      )}
    </svg>
  )
}
