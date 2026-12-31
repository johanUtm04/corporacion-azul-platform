export interface NumberedFeatureItem {
  number: string
  title: string
  description: string
}

interface NumberedFeatureStripProps {
  items: readonly NumberedFeatureItem[]
  columns?: 3 | 4
  uppercaseTitles?: boolean
  onItemClick?: (index: number) => void
  className?: string
}

export default function NumberedFeatureStrip({
  items,
  columns = 3,
  uppercaseTitles = true,
  onItemClick,
  className = '',
}: NumberedFeatureStripProps) {
  return (
    <div
      className={`mkt-num-grid mkt-num-grid--${columns}${
        onItemClick ? ' mkt-num-grid--interactive' : ''
      }${uppercaseTitles ? '' : ' mkt-num-grid--sentence'}${
        className ? ` ${className}` : ''
      }`}
    >
      {items.map((item, index) => {
        const inner = (
          <>
            <span className="mkt-num-index" aria-hidden="true">
              {item.number}
            </span>
            <strong className="mkt-num-title">
              {item.title}
            </strong>
            <p className="mkt-num-desc">
              {item.description}
            </p>
          </>
        )

        return onItemClick ? (
          <button
            key={`${item.number}-${item.title}`}
            type="button"
            className="mkt-num-item mkt-num-item--btn"
            onClick={() => onItemClick(index)}
          >
            {inner}
          </button>
        ) : (
          <div
            key={`${item.number}-${item.title}`}
            className="mkt-num-item"
          >
            {inner}
          </div>
        )
      })}
    </div>
  )
}
