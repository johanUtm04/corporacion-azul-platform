import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
} from 'react-leaflet'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useMap } from 'react-leaflet'
import { divIcon, type Marker as LeafletMarker } from 'leaflet'

import 'leaflet/dist/leaflet.css'
import './BranchMap.css'

import type { Branch } from './branches'
import {
  getStateDisplayName,
  getViewportPositions,
} from './branchPresentation'

interface Coordinates {
  lat: number
  lng: number
}

interface BranchMapProps {
  branches: Branch[]
  selectedBranch: Branch | null
  userLocation?: Coordinates | null
  hoveredBranchId?: string | null
  onSelect?: (branch: Branch) => void
  onHoverBranch?: (branchId: string | null) => void
}

function createBranchPinIcon(isSelected: boolean, isHovered: boolean) {
  const stateClass = isSelected
    ? ' ca-pin-wrap--selected'
    : isHovered
      ? ' ca-pin-wrap--hovered'
      : ''

  return divIcon({
    className: `ca-pin-wrapper${stateClass}`,
    iconSize: [34, 44],
    iconAnchor: [17, 41],
    popupAnchor: [0, -38],
    html: `
      <svg class="ca-map-pin-svg" width="34" height="44" viewBox="0 0 36 46" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path class="ca-pin-body" d="M18 1.5L33 11V25L18 44.5L3 25V11L18 1.5Z" fill="#103b70" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M18 7.5L27 13.2V23.2L18 35L9 23.2V13.2L18 7.5Z" fill="#ffffff"/>
        <path d="M12 15.5L18 10L24 15.5" stroke="#103b70" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M12 22.5L18 17L24 22.5" stroke="#c92f3b" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <span class="ca-pin-ground-ring" aria-hidden="true"></span>
    `,
  })
}

const userLocationIcon = divIcon({
  className: 'user-location-icon',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -14],
  html: `
    <div class="user-location-dot-wrap" aria-hidden="true">
      <span class="user-location-halo"></span>
      <span class="user-location-dot"></span>
    </div>
  `,
})

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function MapViewport({
  branches,
  selectedBranch,
  userLocation,
}: {
  branches: Branch[]
  selectedBranch: Branch | null
  userLocation: Coordinates | null
}) {
  const map = useMap()

  useEffect(() => {
    const reduced = prefersReducedMotion()

    if (selectedBranch) {
      if (reduced) {
        map.setView([selectedBranch.lat, selectedBranch.lng], 12)
      } else {
        map.flyTo(
          [selectedBranch.lat, selectedBranch.lng],
          12,
          { duration: 1 }
        )
      }
      return
    }

    const positions = getViewportPositions(branches, userLocation)
    if (positions.length === 0) return

    if (positions.length === 1) {
      if (reduced) {
        map.setView(positions[0], 11)
      } else {
        map.flyTo(positions[0], 11, { duration: 1 })
      }
      return
    }

    map.flyToBounds(positions, {
      padding: [48, 48],
      maxZoom: userLocation ? 12 : 11,
      duration: reduced ? 0 : 1,
      animate: !reduced,
    })
  }, [branches, selectedBranch, userLocation, map])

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
  const markerRef = useRef<LeafletMarker | null>(null)
  const icon = useMemo(
    () => createBranchPinIcon(isSelected, isHovered),
    [isSelected, isHovered]
  )

  useEffect(() => {
    const marker = markerRef.current
    if (!marker) return

    if (isSelected) {
      marker.openPopup()
    }
  }, [isSelected])

  return (
    <Marker
      ref={markerRef}
      position={[branch.lat, branch.lng]}
      icon={icon}
      title={branch.name}
      zIndexOffset={isSelected ? 1000 : isHovered ? 500 : 0}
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
    </Marker>
  )
}

export default function BranchMap({
  branches,
  selectedBranch,
  userLocation = null,
  hoveredBranchId = null,
  onSelect,
  onHoverBranch,
}: BranchMapProps) {
  const [brandedStyle, setBrandedStyle] = useState(true)

  return (
    <div
      className={`branch-map-wrapper${brandedStyle ? ' branch-map--branded' : ' branch-map--original'}`}
    >
      <button
        type="button"
        className="branch-map-style-toggle"
        aria-pressed={brandedStyle}
        onClick={() => setBrandedStyle((prev) => !prev)}
      >
        <span className="branch-map-style-swatch" aria-hidden="true" />
        <span>{brandedStyle ? 'Mapa original' : 'Estilo Corporación Azul'}</span>
      </button>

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
          userLocation={userLocation}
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

        {userLocation && (
          <Marker
            position={[userLocation.lat, userLocation.lng]}
            icon={userLocationIcon}
            title="Tu ubicación"
            zIndexOffset={900}
          >
            <Popup>
              <div className="branch-map-popup">
                <strong>Tu ubicación</strong>
                <p>Ubicación aproximada según tu dispositivo</p>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  )
}
