import { useState } from 'react'
import type { BuildingDef } from '@/data/buildings'
import { useBuildings, useThemeLayout } from '@/hooks/useThemeLayout'
import { ASSET_FILES } from '@/theme/assets'
import { useThemeAsset } from '@/theme/useThemeAsset'
import { SceneViewport } from './SceneViewport'
import { BuildingHotspot } from './BuildingHotspot'
import { MapGround } from '@/sky/mapfx/MapFx'
import { groundOf, useSceneWeather } from '@/sky/mapfx/useMapFx'

interface Props {
  onOpenBuilding: (b: BuildingDef) => void
  isNight: boolean
  debug?: boolean
}

/** Carte du village : map-world + 5 bâtiments positionnés en %. */
export function WorldMap({ onOpenBuilding, isNight, debug }: Props) {
  const asset = useThemeAsset()
  const buildings = useBuildings()
  const { mapPanX } = useThemeLayout()
  const ground = groundOf(useSceneWeather())
  const mapSrc = asset('map', ASSET_FILES.map.world)
  const [probe, setProbe] = useState<{ x: number; y: number } | null>(null)

  // Mode réglage : affiche les coordonnées % du point touché (pour caler bâtiments / hotspots)
  const handleProbe = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!debug) return
    const r = e.currentTarget.getBoundingClientRect()
    const p = { x: +(((e.clientX - r.left) / r.width) * 100).toFixed(1), y: +(((e.clientY - r.top) / r.height) * 100).toFixed(1) }
    setProbe(p)
    console.info(`[map] x: ${p.x}%  y: ${p.y}%`)
  }

  return (
    <SceneViewport initialPanX={mapPanX ?? 40} onPointerDown={handleProbe}>
      <img
        src={mapSrc}
        alt="Carte du village"
        draggable={false}
        className="absolute inset-0 h-full w-full select-none object-cover"
      />
      <MapGround src={mapSrc} ground={ground} />
      {/* Voile nocturne (la carte n'a pas de version nuit dédiée) : au-dessus des bâtiments pour les assombrir aussi */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 z-[150] bg-night-veil mix-blend-multiply transition-opacity duration-700 ${isNight ? 'opacity-100' : 'opacity-0'}`}
      />
      {buildings.map((b) => (
        <BuildingHotspot key={b.id} building={b} onOpen={onOpenBuilding} debug={debug} ground={ground} />
      ))}
      {debug && probe && (
        <>
          <span className="pointer-events-none absolute z-[200] size-3 -translate-1/2 rounded-full bg-rose-600" style={{ left: `${probe.x}%`, top: `${probe.y}%` }} />
          <span className="pointer-events-none fixed left-1/2 top-[calc(env(safe-area-inset-top)+4.5rem)] z-[200] -translate-x-1/2 rounded bg-ink px-2 py-1 font-mono text-xs text-parchment">
            x: {probe.x}% · y: {probe.y}%
          </span>
        </>
      )}
    </SceneViewport>
  )
}
