import { useEffect, useRef, useState } from 'react'

export const MSG_NO_WEBCAM = 'Aucune webcam disponible — choisissez un fichier'

type Props = {
  /** Image capturée (JPEG pleine résolution, réduite ensuite par prepareImage). */
  onCapture: (file: File) => void
  onCancel: () => void
  /** Pas de caméra, permission refusée ou lecture impossible. */
  onUnavailable: () => void
}

/** Aperçu de la webcam avec « Capturer » / « Annuler ». La caméra est coupée à la sortie. */
export function WebcamCapture({ onCapture, onCancel, onUnavailable }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [ready, setReady] = useState(false)
  const unavailable = useRef(onUnavailable)
  useEffect(() => {
    unavailable.current = onUnavailable
  })

  const stop = () => {
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
  }

  useEffect(() => {
    let alive = true
    const media = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined
    if (!media?.getUserMedia) {
      unavailable.current()
      return
    }
    media
      .getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((s) => {
        if (!alive) return s.getTracks().forEach((t) => t.stop())
        stream.current = s
        if (video.current) {
          video.current.srcObject = s
          void video.current.play?.()?.catch?.(() => {})
        }
        setReady(true)
      })
      .catch(() => alive && unavailable.current())
    return () => {
      alive = false
      stop()
    }
  }, [])

  const capture = () => {
    const v = video.current
    if (!v || !v.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = v.videoWidth
    canvas.height = v.videoHeight
    canvas.getContext('2d')?.drawImage(v, 0, 0)
    canvas.toBlob(
      (blob) => {
        stop()
        if (blob) onCapture(new File([blob], 'webcam.jpg', { type: 'image/jpeg' }))
        else onUnavailable()
      },
      'image/jpeg',
      0.92,
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <video ref={video} muted playsInline aria-label="Aperçu de la webcam" className="max-h-96 w-full rounded-2xl bg-black" />
      <div className="flex gap-2">
        <button type="button" disabled={!ready} onClick={capture} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#C9A84C] to-[#9A7B2C] px-5 py-2.5 text-sm font-black uppercase tracking-wider text-black disabled:opacity-50">
          Capturer
        </button>
        <button type="button" onClick={() => { stop(); onCancel() }} className="rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-bold text-stone-700 hover:border-[#C9A84C]">
          Annuler
        </button>
      </div>
    </div>
  )
}
