import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import Cropper from "react-easy-crop"
import Overlay from "./Overlay"
import { centerCrop, cropToJpeg, loadImage } from "../utils/crop"
import { checkFiles, uploadToCloudinary, UploadError } from "../utils/upload"
import i18n, { tKey } from "../i18n"

// "New post", the way Instagram does it: the picked photos and videos in a
// row, each photo framed by dragging and pinching (or the zoom slider) inside
// one shape shared by the whole post, the order changed with the arrows, then
// everything published with one button. Photos are cropped and resized in the
// browser, so only the framed part is uploaded.

const ASPECTS = [
  { id: "4:5", label: "4:5", value: 4 / 5 },
  { id: "1:1", label: "1:1", value: 1 },
  { id: "16:9", label: "16:9", value: 16 / 9 },
  { id: "original", label: tKey("Original"), value: null },
]

let lastId = 0
const toItem = (file) => ({
  id: ++lastId,
  file,
  type: file.type.startsWith("video/") ? "video" : "image",
  url: URL.createObjectURL(file),
  crop: { x: 0, y: 0 },
  zoom: 1,
  area: null, // framed part in the photo's pixels, for areaAspect
  areaAspect: null,
  natural: null, // { width, height }
  checked: false, // the browser could open the photo
  result: null, // { type, url, public_id } once uploaded
})

const NewPostEditor = ({ files, room, onCancel, onPublish }) => {
  const { t } = useTranslation()
  const [items, setItems] = useState(() => files.map(toItem))
  const [current, setCurrent] = useState(0)
  const [aspectId, setAspectId] = useState("4:5")
  const [publishing, setPublishing] = useState(null) // { done, total, progress }
  const [error, setError] = useState("")
  const [notices, setNotices] = useState([])
  const [confirmCancel, setConfirmCancel] = useState(false)
  const fileInput = useRef(null)
  const urls = useRef(new Set())

  const item = items[current]
  const aspect = ASPECTS.find((a) => a.id === aspectId)
  const aspectFor = (it) => aspect.value ?? (it.natural ? it.natural.width / it.natural.height : 4 / 5)

  const update = (id, changes) => setItems((list) => list.map((it) => (it.id === id ? { ...it, ...changes } : it)))

  // Object URLs point at the picked files; free them when the editor closes
  useEffect(() => {
    items.forEach((it) => urls.current.add(it.url))
  }, [items])
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    const all = urls.current
    return () => {
      mounted.current = false
      // Wait a moment: React's development mode unmounts and remounts once on
      // purpose, and the files must still be readable after that
      setTimeout(() => {
        if (!mounted.current) all.forEach((url) => URL.revokeObjectURL(url))
      }, 0)
    }
  }, [])

  // Photos the browser can't open (e.g. HEIC on a computer) are taken out
  const checking = useRef(new Set())
  useEffect(() => {
    items
      .filter((it) => it.type === "image" && !it.checked && !checking.current.has(it.id))
      .forEach((it) => {
        checking.current.add(it.id)
        loadImage(it.url)
          .then((img) => {
            const natural = { width: img.naturalWidth, height: img.naturalHeight }
            setItems((list) => list.map((x) => (x.id === it.id ? { ...x, checked: true, natural } : x)))
          })
          .catch(() => {
            setItems((list) => list.filter((x) => x.id !== it.id))
            const notice = i18n.t("„{{name}}” nu poate fi deschisă aici. Încearcă o fotografie JPG sau PNG.", { name: it.file.name })
            setNotices((n) => [...n, notice])
          })
      })
  }, [items])

  // Keeps the selection inside the list when items are removed
  useEffect(() => {
    if (current > items.length - 1) setCurrent(Math.max(0, items.length - 1))
  }, [items.length, current])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape" && !publishing) setConfirmCancel(true)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [publishing])

  const changeAspect = (id) => {
    setAspectId(id)
    // A new shape starts every photo centered again, as on Instagram
    setItems((list) => list.map((it) => ({ ...it, crop: { x: 0, y: 0 }, zoom: 1, area: null, areaAspect: null })))
  }

  const move = (offset) => {
    const target = current + offset
    if (target < 0 || target >= items.length) return
    setItems((list) => {
      const copy = [...list]
      ;[copy[current], copy[target]] = [copy[target], copy[current]]
      return copy
    })
    setCurrent(target)
  }

  const remove = (id) => setItems((list) => list.filter((it) => it.id !== id))

  const addFiles = (event) => {
    const picked = [...event.target.files]
    event.target.value = ""
    const { accepted, problems } = checkFiles(picked, room - items.length)
    setNotices(problems)
    if (accepted.length) {
      setItems((list) => [...list, ...accepted.map(toItem)])
      setCurrent(items.length)
    }
  }

  // The part of a photo to upload: what was framed, or the centered shape if
  // the photo was never shown with the current shape
  const areaFor = (it) => {
    if (it.area && it.areaAspect === aspectId) return it.area
    if (!aspect.value || !it.natural) return null // whole photo
    return centerCrop(it.natural.width, it.natural.height, aspect.value)
  }

  const publish = async () => {
    setError("")
    const list = [...items]
    try {
      for (let i = 0; i < list.length; i++) {
        const it = list[i]
        if (it.result) continue // already uploaded before a retry
        setPublishing({ done: i, total: list.length, progress: 0 })
        const file = it.type === "image" ? await cropToJpeg(it.url, areaFor(it)) : it.file
        const result = await uploadToCloudinary(file, {
          resourceType: it.type,
          onProgress: (progress) => setPublishing({ done: i, total: list.length, progress }),
        })
        list[i] = { ...it, result }
        setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, result } : x)))
      }
      setPublishing({ done: list.length, total: list.length, progress: 1 })
      const saved = await onPublish(list.map((it) => it.result))
      if (!saved) setError(t("Fișierele s-au încărcat, dar profilul nu s-a putut salva. Încearcă din nou."))
    } catch (err) {
      console.error("Publishing failed:", err)
      setError(err instanceof UploadError ? err.message : t("Nu am putut pregăti o fotografie. Încearcă din nou."))
    } finally {
      setPublishing(null)
    }
  }

  const busy = publishing !== null
  const ready = items.length > 0 && items.every((it) => it.type === "video" || it.checked)
  const hasPhotos = items.some((it) => it.type === "image")

  return (
    <Overlay cover="#fff">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-post-title"
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 sm:p-6"
      >
        <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-white sm:h-auto sm:max-h-[94vh] sm:max-w-lg sm:rounded-2xl">
          <header className="flex h-12 flex-none items-center justify-between border-b px-1">
            <button
              type="button"
              onClick={() => (items.length ? setConfirmCancel(true) : onCancel())}
              disabled={busy}
              className="link-plain h-11 px-3 text-sm disabled:opacity-40"
            >
              {t("Anulează")}
            </button>
            <h2 id="new-post-title" className="text-base font-semibold">
              {t("Postare nouă")}
            </h2>
            <button
              type="button"
              onClick={publish}
              disabled={!ready || busy}
              className="link-plain h-11 px-3 text-sm font-semibold text-[hsl(var(--primary))] disabled:opacity-40"
            >
              {t("Publică")}
            </button>
          </header>

          {/* As on Instagram, the preview is the post's shape and the photo
              fills it: what you see is exactly what gets published */}
          <div className="flex flex-none justify-center bg-neutral-100">
            {item?.type === "image" && (
              <div
                className="relative max-w-full bg-black"
                style={{ aspectRatio: aspectFor(item), width: `min(100%, calc(58dvh * ${aspectFor(item)}))` }}
              >
                <Cropper
                  image={item.url}
                  crop={item.crop}
                  zoom={item.zoom}
                  aspect={aspectFor(item)}
                  objectFit="cover"
                  maxZoom={4}
                  showGrid
                  onCropChange={(crop) => update(item.id, { crop })}
                  onZoomChange={(zoom) => update(item.id, { zoom })}
                  onCropComplete={(_, area) => update(item.id, { area, areaAspect: aspectId })}
                  onMediaLoaded={(size) =>
                    update(item.id, { natural: { width: size.naturalWidth, height: size.naturalHeight } })
                  }
                />
              </div>
            )}
            {item?.type === "video" && (
              <video
                key={item.id}
                src={item.url}
                autoPlay
                muted
                loop
                playsInline
                className="h-[58dvh] max-h-[100vw] w-full bg-black object-contain"
              />
            )}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {item?.type === "image" && (
              <div className="flex flex-wrap items-center gap-3">
                <div
                  className="inline-flex rounded-full bg-[hsl(var(--muted))] p-1"
                  role="group"
                  aria-label={t("Forma postării")}
                >
                  {ASPECTS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      aria-pressed={aspectId === a.id}
                      onClick={() => changeAspect(a.id)}
                      className={`link-plain rounded-full px-3 py-1.5 text-xs font-semibold ${
                        aspectId === a.id
                          ? "bg-white text-[hsl(var(--foreground))] shadow-sm"
                          : "text-[hsl(var(--muted-foreground))]"
                      }`}
                    >
                      {t(a.label)}
                    </button>
                  ))}
                </div>
                <label className="flex min-w-[8rem] flex-1 items-center gap-2 text-xs text-[hsl(var(--muted-foreground))]">
                  {t("Mărire")}
                  <input
                    type="range"
                    min={1}
                    max={4}
                    step={0.01}
                    value={item.zoom}
                    onChange={(e) => update(item.id, { zoom: Number(e.target.value) })}
                    className="flex-1 accent-[hsl(var(--primary))]"
                  />
                </label>
              </div>
            )}
            {item?.type === "image" && (
              <p className="text-xs text-[hsl(var(--muted-foreground))]">
                {t("Trage fotografia ca s-o încadrezi; apropie sau depărtează două degete ca s-o mărești.")}
              </p>
            )}
            {item?.type === "video" && (
              <p className="text-xs text-[hsl(var(--muted-foreground))]">
                {hasPhotos
                  ? t("Videoclipurile se publică întregi, fără decupare; forma aleasă se aplică fotografiilor.")
                  : t("Videoclipurile se publică întregi, fără decupare.")}
              </p>
            )}

            {/* The post's items in order; tap one to edit it */}
            <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 pt-2">
              {items.map((it, i) => (
                <div key={it.id} className="relative flex-none">
                  <button
                    type="button"
                    onClick={() => setCurrent(i)}
                    aria-label={it.type === "video" ? t("Videoclipul {{number}}", { number: i + 1 }) : t("Fotografia {{number}}", { number: i + 1 })}
                    aria-current={i === current}
                    className={`block h-16 w-16 overflow-hidden rounded-md bg-neutral-800 ${
                      i === current ? "ring-2 ring-[hsl(var(--primary))] ring-offset-2" : "opacity-80"
                    }`}
                  >
                    {it.type === "image" ? (
                      <img src={it.url} alt="" className="h-full w-full object-cover" draggable={false} />
                    ) : (
                      <video
                        src={`${it.url}#t=0.1`}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(it.id)}
                    disabled={busy}
                    aria-label={it.type === "video" ? t("Scoate videoclipul {{number}}", { number: i + 1 }) : t("Scoate fotografia {{number}}", { number: i + 1 })}
                    className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-neutral-900 text-white shadow"
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
              {items.length < room && (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  disabled={busy}
                  aria-label={t("Adaugă alte fotografii sau videoclipuri")}
                  className="flex h-16 w-16 flex-none items-center justify-center rounded-md border-2 border-dashed text-[hsl(var(--muted-foreground))]"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v14M5 12h14" />
                  </svg>
                </button>
              )}
            </div>

            {items.length > 1 && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-[hsl(var(--muted-foreground))]">{t("Ordinea:")}</span>
                <button
                  type="button"
                  onClick={() => move(-1)}
                  disabled={current === 0 || busy}
                  className="btn-outline h-9 px-3 text-sm"
                >
                  ← {t("Mută")}
                </button>
                <button
                  type="button"
                  onClick={() => move(1)}
                  disabled={current === items.length - 1 || busy}
                  className="btn-outline h-9 px-3 text-sm"
                >
                  {t("Mută")} →
                </button>
              </div>
            )}

            {notices.length > 0 && (
              <ul className="space-y-1 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
                {notices.map((note, i) => (
                  <li key={i}>{note}</li>
                ))}
              </ul>
            )}
            {error && (
              <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
          </div>

          <input ref={fileInput} type="file" accept="image/*,video/*" multiple onChange={addFiles} className="hidden" />

          {busy && (
            <div
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white/90 p-6 text-center"
              role="status"
            >
              <p className="font-semibold">
                {publishing.done < publishing.total
                  ? t("Se încarcă {{number}} din {{total}}…", { number: publishing.done + 1, total: publishing.total })
                  : t("Se salvează pe profil…")}
              </p>
              <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-[hsl(var(--muted))]">
                <div
                  className="h-full rounded-full bg-[hsl(var(--primary))] transition-[width]"
                  style={{ width: `${((publishing.done + publishing.progress) / publishing.total) * 100}%` }}
                />
              </div>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">{t("Nu închide pagina până se termină.")}</p>
            </div>
          )}

          {confirmCancel && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 p-6">
              <div
                role="alertdialog"
                aria-labelledby="discard-title"
                className="w-full max-w-xs rounded-xl bg-white p-5 text-center shadow-xl"
              >
                <h3 id="discard-title" className="font-semibold">
                  {t("Renunți la postare?")}
                </h3>
                <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
                  {t("Fotografiile și încadrările alese se pierd.")}
                </p>
                <div className="mt-4 grid gap-2">
                  <button type="button" onClick={onCancel} className="btn-primary h-11">
                    {t("Renunță")}
                  </button>
                  <button type="button" onClick={() => setConfirmCancel(false)} className="btn-outline h-11">
                    {t("Continuă editarea")}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Overlay>
  )
}

export default NewPostEditor
