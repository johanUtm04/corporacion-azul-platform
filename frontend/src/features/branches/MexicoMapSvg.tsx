import {
  MEXICO_MAP_HEIGHT,
  MEXICO_MAP_WIDTH,
  MEXICO_STATE_BBOX,
  MEXICO_STATE_PATHS,
} from './mexicoMapData'
import { projectCoordinates } from './mexicoMapProjection'
import type { Branch } from './branches'
import './MexicoMapSvg.css'

interface MexicoMapSvgProps {
  branches?: readonly Branch[]
  highlightedMapKeys?: readonly string[]
  selectedBranchId?: string | null
  userLocation?: { lat: number; lng: number } | null
  onSelectBranch?: (branch: Branch) => void
  className?: string
  label?: string
  tone?: 'default' | 'silhouette'
  showBranchDots?: boolean
}

function getSilhouetteViewBox(keys: readonly string[]): string | null {
  const boxes = keys
    .map((key) => MEXICO_STATE_BBOX[key])
    .filter((box): box is NonNullable<typeof box> => Boolean(box))

  if (boxes.length === 0) return null

  const minX = Math.min(...boxes.map((b) => b.minX))
  const minY = Math.min(...boxes.map((b) => b.minY))
  const maxX = Math.max(...boxes.map((b) => b.maxX))
  const maxY = Math.max(...boxes.map((b) => b.maxY))

  const w = maxX - minX
  const h = maxY - minY
  const pad = Math.max(w, h) * 0.1

  return `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(
    w +
    pad * 2
  ).toFixed(1)} ${(h + pad * 2).toFixed(1)}`
}

export default function MexicoMapSvg({
  branches = [],
  highlightedMapKeys = [],
  selectedBranchId = null,
  userLocation = null,
  onSelectBranch,
  className = '',
  label = 'Mapa de México con sucursales de Corporación Azul',
  tone = 'default',
  showBranchDots = true,
}: MexicoMapSvgProps) {
  const isSilhouette =
    tone === 'silhouette' && highlightedMapKeys.length > 0
  const hasHighlights = highlightedMapKeys.length > 0
  const userPoint = userLocation
    ? projectCoordinates(userLocation.lng, userLocation.lat)
    : null

  const viewBox = isSilhouette
    ? getSilhouetteViewBox(highlightedMapKeys) ??
      `0 0 ${MEXICO_MAP_WIDTH} ${MEXICO_MAP_HEIGHT}`
    : `0 0 ${MEXICO_MAP_WIDTH} ${MEXICO_MAP_HEIGHT}`

  const stateEntries = Object.entries(MEXICO_STATE_PATHS).filter(
    ([key]) => !isSilhouette || highlightedMapKeys.includes(key)
  )

  return (
    <div className={`mexico-map-svg-wrap ${className}`.trim()}>
      <svg
        viewBox={viewBox}
        role="img"
        aria-label={label}
        className="mexico-map-svg"
      >
        {stateEntries.map(([key, d]) => {
          const isHighlighted =
            highlightedMapKeys.includes(key)

          const fill = isHighlighted
            ? '#103b70'
            : hasHighlights
              ? '#eef3f9'
              : '#d2e1f2'

          return (
            <path
              key={key}
              d={d}
              fill={fill}
              stroke="#ffffff"
              strokeWidth={1.6}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          )
        })}

        {!isSilhouette && showBranchDots &&
          branches.map((branch) => {
            const point = projectCoordinates(
              branch.lng,
              branch.lat
            )
            const isSelected = selectedBranchId === branch.id

            const dotContent = (
              <>
                <title>
                  {branch.name} — {branch.location}
                </title>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={14}
                  fill="transparent"
                />
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isSelected ? 11 : 8.5}
                  className={`mexico-map-dot${
                    isSelected
                      ? ' mexico-map-dot--selected'
                      : ''
                  }`}
                />
              </>
            )

            if (onSelectBranch) {
              return (
                <g
                  key={branch.id}
                  className="mexico-map-marker-btn"
                  role="button"
                  tabIndex={0}
                  aria-label={`${branch.name}, ${branch.location}`}
                  onClick={() => onSelectBranch(branch)}
                  onKeyDown={(event) => {
                    if (
                      event.key === 'Enter' ||
                      event.key === ' '
                    ) {
                      event.preventDefault()
                      onSelectBranch(branch)
                    }
                  }}
                >
                  {dotContent}
                </g>
              )
            }

            return <g key={branch.id}>{dotContent}</g>
          })}

        {userPoint && (
          <g className="mexico-map-user-point">
            <circle
              cx={userPoint.x}
              cy={userPoint.y}
              r={18}
              className="mexico-map-user-halo"
            />
            <circle
              cx={userPoint.x}
              cy={userPoint.y}
              r={9}
              className="mexico-map-user-dot"
            />
          </g>
        )}
      </svg>
    </div>
  )
}
