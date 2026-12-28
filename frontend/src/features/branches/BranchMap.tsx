import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
} from 'react-leaflet'
import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import type { CircleMarker as LeafletCircleMarker } from 'leaflet'

import 'leaflet/dist/leaflet.css'
import './BranchMap.css'

import type { Branch } from './branches'
import { getBranchMarkerStyle, getStateDisplayName } from './branchPresentation'

interface BranchMapProps {
  branches: Branch[]
  selectedBranch: Branch | null
  hoveredBranchId?: string | null
  onSelect?: (branch: Branch) => void
  onHoverBranch?: (branchId: string | null) => void
}

function MapViewport({
  branches,
  selectedBranch,
}: {
  branches: Branch[]
  selectedBranch: Branch | null
}) {
  const map = useMap()

  useEffect(() => {
    if (selectedBranch) {
      map.flyTo(
        [selectedBranch.lat, selectedBranch.lng],
        12,
        { duration: 1 }
      )
      return
    }

    if (branches.length === 0) return

    if (branches.length === 1) {
      map.flyTo(
        [branches[0].lat, branches[0].lng],
        11,
        { duration: 1 }
      )
      return
    }

    const positions: [number, number][] = branches.map(
      (branch) => [branch.lat, branch.lng]
    )

    map.flyToBounds(positions, {
      padding: [40, 40],
      maxZoom: 11,
      duration: 1,
    })
  }, [branches, selectedBranch, map])

  return null
}

interface BranchMarkerProps {
  branch: Branch
  isSelected: boolean
  isHovered: boolean
  onSelect?: (branch: Branch) => void
  onHoverBranch?: (branchId: string | null) => void
}

function BranchMarker({
  branch,
  isSelected,
  isHovered,
  onSelect,
  onHoverBranch,
}: BranchMarkerProps) {
  const markerRef = useRef<LeafletCircleMarker | null>(null)
  const style = getBranchMarkerStyle({ isSelected, isHovered })

  useEffect(() => {
    const marker = markerRef.current
    if (!marker) return

    if (isSelected) {
      marker.bringToFront()
      marker.openPopup()
    }
  }, [isSelected])

  return (
    <CircleMarker
      ref={markerRef}
      center={[branch.lat, branch.lng]}
      radius={style.radius}
      pathOptions={{
        color: style.color,
        weight: style.weight,
        fillColor: style.fillColor,
        fillOpacity: style.fillOpacity,
      }}
      eventHandlers={{
        click: () => onSelect?.(branch),
        mouseover: () => onHoverBranch?.(branch.id),
        mouseout: () => onHoverBranch?.(null),
      }}
    >
      <Popup>
        <div className="branch-map-popup">
          <strong>{branch.name}</strong>

          <p>{branch.location}</p>

          <span>{getStateDisplayName(branch.state)}</span>

          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${branch.lat},${branch.lng}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Cómo llegar ↗
          </a>
        </div>
      </Popup>
    </CircleMarker>
  )
}

export default function BranchMap({
  branches,
  selectedBranch,
  hoveredBranchId = null,
  onSelect,
  onHoverBranch,
}: BranchMapProps) {
  return (
    <div className="branch-map-wrapper">
      <MapContainer
        center={[20.5, -101.5]}
        zoom={6}
        scrollWheelZoom={false}
        className="branch-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapViewport
          branches={branches}
          selectedBranch={selectedBranch}
        />
        {branches.map((branch) => (
          <BranchMarker
            key={branch.id}
            branch={branch}
            isSelected={selectedBranch?.id === branch.id}
            isHovered={hoveredBranchId === branch.id}
            onSelect={onSelect}
            onHoverBranch={onHoverBranch}
          />
        ))}
      </MapContainer>
    </div>
  )
}
