import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import Cropper from "react-easy-crop"
import Overlay from "./Overlay"
import { cropToJpeg } from "../utils/crop"
import { uploadToCloudinary, UploadError } from "../utils/upload"

// Choosing a profile picture or banner, Instagram-style: pick a photo from the
// phone, frame it in the shape it will have on the profile (a circle for the
// profile picture), then it's uploaded. onUploaded gets the photo's address.
const PhotoPicker = ({ label, title, aspect = 1, round = false, onUploaded }) => {
  const { t } = useTranslation()
  const [src, setSrc] = useState(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState(null)
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState("")
  const fileInput = useRef(null)

  const close = () => {
    if (src) URL.revokeObjectURL(src)
    setSrc(null)
    setError("")
  }

  const onFile = (event) => {
    const file = event.target.files[0]
    event.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setError(t("Alege o fotografie."))
      return
    }
    setError("")
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setArea(null)
    setSrc(URL.createObjectURL(file))
  }

  const done = async () => {
    setError("")
    setProgress(0)
    try {
      const blob = await cropToJpeg(src, area)
      const result = await uploadToCloudinary(blob, { resourceType: "image", onProgress: setProgress })
      onUploaded(result.url)
      close()
    } catch (err) {
      console.error("Photo upload failed:", err)
      setError(err instanceof UploadError ? err.message : t("Fotografia nu poate fi deschisă. Încearcă una JPG sau PNG."))
    } finally {
      setProgress(null)
    }
  }

  useEffect(() => {
    if (!src) return undefined
    const onKey = (event) => event.key === "Escape" && progress === null && close()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  const busy = progress !== null

  return (
    <>
      <button type="button" onClick={() => fileInput.current?.click()} className="btn-secondary">
        {label ?? t("Alege o poză")}
      </button>
      <input ref={fileInput} type="file" accept="image/*" onChange={onFile} className="hidden" />
      {error && !src && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {src && (
        <Overlay cover="#fff">
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 sm:p-6">
            <div
              role="dialog"
              aria-modal="true"
              aria-label={title}
              className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-white sm:h-auto sm:max-w-lg sm:rounded-2xl"
            >
              <header className="flex h-12 flex-none items-center justify-between border-b px-1">
                <button
                  type="button"
                  onClick={close}
                  disabled={busy}
                  className="link-plain h-11 px-3 text-sm disabled:opacity-40"
                >
                  {t("Anulează")}
                </button>
                <h2 className="text-base font-semibold">{title}</h2>
                <button
                  type="button"
                  onClick={done}
                  disabled={!area || busy}
                  className="link-plain h-11 px-3 text-sm font-semibold text-[hsl(var(--primary))] disabled:opacity-40"
                >
                  {t("Gata")}
                </button>
              </header>
              {/* The preview has the photo's final shape and the photo fills it */}
              <div className="flex flex-none justify-center bg-neutral-100">
                <div
                  className="relative max-w-full bg-black"
                  style={{ aspectRatio: aspect, width: `min(100%, calc(58dvh * ${aspect}))` }}
                >
                  <Cropper
                    image={src}
                    crop={crop}
                    zoom={zoom}
                    aspect={aspect}
                    objectFit="cover"
                    cropShape={round ? "round" : "rect"}
                    maxZoom={4}
                    showGrid={!round}
                    onCropChange={setCrop}
                    onZoomChange={setZoom}
                    onCropComplete={(_, pixels) => setArea(pixels)}
                  />
                </div>
              </div>
              <div className="space-y-3 p-4">
                <label className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))]">
                  {t("Mărire")}
                  <input
                    type="range"
                    min={1}
                    max={4}
                    step={0.01}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="flex-1 accent-[hsl(var(--primary))]"
                  />
                </label>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">{t("Trage fotografia ca s-o încadrezi.")}</p>
                {error && (
                  <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                    {error}
                  </p>
                )}
              </div>
              {busy && (
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/90"
                  role="status"
                >
                  <p className="font-semibold">{t("Se încarcă…")}</p>
                  <div className="h-2 w-48 overflow-hidden rounded-full bg-[hsl(var(--muted))]">
                    <div
                      className="h-full rounded-full bg-[hsl(var(--primary))]"
                      style={{ width: `${progress * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </Overlay>
      )}
    </>
  )
}

export default PhotoPicker
