import { createPortal } from 'react-dom'
import { useCallback, useEffect, useRef, useState } from 'react'
import { btnGold, btnLight } from '../ui/brand'
import { CROP_OUTPUT, ZOOM_MAX, ZOOM_MIN, clamp, clampOffset, cropRect, displayScale, renderCrop } from './crop'

const FRAME = 280
const KEY_STEP = 10
const ZOOM_STEP = 0.1

/** Fenêtre « Recadrer la photo » : cadre carré fixe (aperçu rond), glisser pour déplacer, zoom 1× à 3×. */
export default function CropModal({ source, onCancel, onConfirm }: { source: Blob | string; onCancel: () => void; onConfirm: (dataUrl: string) => void }) {
  const [url, setUrl] = useState<string | null>(null)
  const [bmp, setBmp] = useState<ImageBitmap | null>(null)
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [off, setOff] = useState({ x: 0, y: 0 })
  const frameRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; px: number; py: number; ox: number; oy: number } | null>(null)

  useEffect(() => {
    let dead = false
    let objectUrl: string | null = null
    ;(async () => {
      try {
        const blob = typeof source === 'string' ? await (await fetch(source)).blob() : source
        const b = await createImageBitmap(blob)
        if (dead) return b.close?.()
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
        setBmp(b)
      } catch {
        if (!dead) setFailed(true)
      }
    })()
    return () => {
      dead = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [source])
  useEffect(() => () => bmp?.close?.(), [bmp])
  useEffect(() => { dialogRef.current?.focus() }, [])

  const state = useCallback((z: number, o: { x: number; y: number }) =>
    ({ imgW: bmp?.width ?? 1, imgH: bmp?.height ?? 1, frame: FRAME, zoom: z, offsetX: o.x, offsetY: o.y }), [bmp])

  const apply = useCallback((z: number, o: { x: number; y: number }) => {
    const zz = clamp(Math.round(z * 100) / 100, ZOOM_MIN, ZOOM_MAX)
    setZoom(zz)
    setOff(clampOffset(state(zz, o)))
  }, [state])

  // Molette : écouteur non passif pour bloquer le défilement de la page.
  const applyRef = useRef(apply)
  const cur = useRef({ zoom, off })
  useEffect(() => { applyRef.current = apply; cur.current = { zoom, off } })
  useEffect(() => {
    const el = frameRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      applyRef.current(cur.current.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08), cur.current.off)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [bmp])

  const confirm = () => {
    if (!bmp) return
    try {
      onConfirm(renderCrop(bmp, cropRect(state(zoom, off)), CROP_OUTPUT))
    } catch {
      setFailed(true)
    }
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onCancel(); return }
    const target = e.target as HTMLElement
    if (e.key === 'Enter') {
      if (target.tagName === 'BUTTON') return // le bouton focalisé agit lui-même
      e.preventDefault(); confirm(); return
    }
    if (!bmp) return
    if (e.key === '+' || e.key === '=') { e.preventDefault(); apply(zoom + ZOOM_STEP, off); return }
    if (e.key === '-' || e.key === '_') { e.preventDefault(); apply(zoom - ZOOM_STEP, off); return }
    if (target.tagName === 'INPUT') return // le curseur gère ses propres flèches
    const d = { ArrowLeft: [KEY_STEP, 0], ArrowRight: [-KEY_STEP, 0], ArrowUp: [0, KEY_STEP], ArrowDown: [0, -KEY_STEP] }[e.key]
    if (d) { e.preventDefault(); apply(zoom, { x: off.x + d[0], y: off.y + d[1] }) }
  }

  const k = bmp ? displayScale(state(zoom, off)) : 1
  const w = (bmp?.width ?? 0) * k
  const h = (bmp?.height ?? 0) * k

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel() }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Recadrer la photo" tabIndex={-1} onKeyDown={onKeyDown}
        className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#0b0b0d] p-5 text-stone-200 shadow-2xl outline-none">
        <h2 className="text-lg font-black text-white">Recadrer la photo</h2>
        <p className="mt-1 text-xs text-stone-400">Glissez pour déplacer, molette ou curseur pour zoomer. Le cercle montre le rendu sur le CV.</p>
        <div ref={frameRef} data-testid="crop-frame"
          className="relative mx-auto mt-4 cursor-grab touch-none select-none overflow-hidden rounded-2xl bg-black active:cursor-grabbing"
          style={{ width: FRAME, height: FRAME }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId)
            drag.current = { id: e.pointerId, px: e.clientX, py: e.clientY, ox: off.x, oy: off.y }
          }}
          onPointerMove={(e) => {
            const d = drag.current
            if (d && d.id === e.pointerId) apply(zoom, { x: d.ox + e.clientX - d.px, y: d.oy + e.clientY - d.py })
          }}
          onPointerUp={() => { drag.current = null }}
          onPointerCancel={() => { drag.current = null }}>
          {url && (
            <img src={url} alt="" draggable={false} className="pointer-events-none absolute max-w-none"
              style={{ width: w, height: h, left: FRAME / 2 + off.x - w / 2, top: FRAME / 2 + off.y - h / 2 }} />
          )}
          {!url && <div className="absolute inset-0 grid place-items-center text-xs text-stone-500">{failed ? 'Photo illisible.' : 'Chargement…'}</div>}
          <div aria-hidden className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-[#C9A84C]" style={{ boxShadow: '0 0 0 400px rgba(0,0,0,.6)' }} />
        </div>
        <label className="mt-4 flex items-center gap-3 text-xs font-bold text-stone-300">
          Zoom
          <input type="range" aria-label="Zoom" min={ZOOM_MIN} max={ZOOM_MAX} step={0.01} value={zoom} disabled={!bmp}
            onChange={(e) => apply(Number(e.target.value), off)} className="flex-1 accent-[#C9A84C]" />
          <span className="w-9 text-right tabular-nums">{zoom.toFixed(1)}×</span>
        </label>
        <p className="mt-2 text-[11px] text-stone-500">Clavier : flèches pour déplacer, + / − pour zoomer, Entrée pour valider, Échap pour annuler.</p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className={btnLight}>Annuler</button>
          <button type="button" onClick={confirm} disabled={!bmp} className={btnGold}>Valider</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
