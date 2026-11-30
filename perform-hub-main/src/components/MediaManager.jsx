import { useEffect, useRef, useState } from "react"
import MediaGrid, { MediaThumbnail } from "./MediaGrid"
import NewPostEditor from "./NewPostEditor"
import Overlay from "./Overlay"
import StoryViewer from "./StoryViewer"
import { useStoryViewer } from "../hooks/useStoryViewer"
import { MAX_MEDIA, checkFiles } from "../utils/upload"

// The artist's photos and videos in the dashboard, laid out like their
// public profile. "Adaugă" opens the phone's gallery (several files at once),
// then the new-post editor. Tapping a post opens a menu to view, move or
// delete it. Every change is saved right away through onSave(media), which
// resolves to true when the profile was saved.
const MediaManager = ({ media, name, avatar, onSave }) => {
  const [pickedFiles, setPickedFiles] = useState(null)
  const [selected, setSelected] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notices, setNotices] = useState([])
  const fileInput = useRef(null)
  const story = useStoryViewer()
  const room = MAX_MEDIA - media.length

  const pickFiles = () => fileInput.current?.click()

  const onFilesPicked = (event) => {
    const files = [...event.target.files]
    event.target.value = ""
    const { accepted, problems } = checkFiles(files, room)
    setNotices(problems)
    if (accepted.length) setPickedFiles(accepted)
  }

  const publish = async (newItems) => {
    const saved = await onSave([...media, ...newItems])
    if (saved) setPickedFiles(null)
    return saved
  }

  const closeMenu = () => {
    setSelected(null)
    setConfirmDelete(false)
  }

  const save = async (next, nextSelected) => {
    setSaving(true)
    const saved = await onSave(next)
    setSaving(false)
    if (saved) {
      setConfirmDelete(false)
      setSelected(nextSelected)
    }
  }

  const move = (offset) => {
    const target = selected + offset
    const next = [...media]
    ;[next[selected], next[target]] = [next[target], next[selected]]
    save(next, target)
  }

  const remove = () =>
    save(
      media.filter((_, i) => i !== selected),
      null,
    )

  useEffect(() => {
    if (selected === null) return undefined
    const onKey = (event) => {
      if (event.key !== "Escape") return
      setSelected(null)
      setConfirmDelete(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [selected])

  const selectedItem = selected !== null ? media[selected] : null
  const kind = (item) => (item?.type === "video" ? "videoclipul" : "fotografia")

  const addTile =
    room > 0 ? (
      <button
        type="button"
        onClick={pickFiles}
        className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-1 bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))] transition-colors hover:bg-[hsl(var(--muted-hover))] hover:text-[hsl(var(--foreground))]"
      >
        <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v14M5 12h14" />
        </svg>
        <span className="text-sm font-semibold">Adaugă</span>
      </button>
    ) : null

  return (
    <div>
      <p className="mb-4 text-sm text-[hsl(var(--muted-foreground))]">
        {media.length === 0
          ? "Încă nu ai nimic aici. Adaugă poze și videoclipuri de la spectacolele tale; pe profil apar ca pe Instagram."
          : `${media.length} din ${MAX_MEDIA}. Atinge o postare ca s-o vezi, s-o muți sau s-o ștergi.`}
      </p>

      <MediaGrid
        media={media}
        onOpen={(i) => setSelected(i)}
        leading={addTile}
        labelFor={(item, i, total) => `Opțiuni pentru ${kind(item)} ${i + 1} din ${total}`}
      />

      {notices.length > 0 && (
        <ul className="mt-4 space-y-1 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          {notices.map((note, i) => (
            <li key={i}>{note}</li>
          ))}
        </ul>
      )}

      <input
        ref={fileInput}
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={onFilesPicked}
        className="hidden"
      />

      {pickedFiles && (
        <NewPostEditor files={pickedFiles} room={room} onCancel={() => setPickedFiles(null)} onPublish={publish} />
      )}

      {/* Options for one post: a sheet from the bottom on phones */}
      {selectedItem && (
        <Overlay>
          <div
            className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 sm:items-center sm:p-6"
            onClick={closeMenu}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Opțiuni pentru ${kind(selectedItem)} ${selected + 1}`}
              onClick={(event) => event.stopPropagation()}
              className="w-full rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl sm:max-w-sm sm:rounded-2xl"
            >
              <div className="mb-3 flex items-center gap-3">
                <div className="h-16 w-12 flex-none overflow-hidden rounded-md bg-neutral-800">
                  <MediaThumbnail item={selectedItem} className="h-full w-full object-cover" />
                </div>
                <p className="text-sm font-semibold">
                  {selectedItem.type === "video" ? "Videoclipul" : "Fotografia"} {selected + 1} din {media.length}
                </p>
              </div>

              {confirmDelete ? (
                <div className="space-y-2">
                  <p className="text-sm">
                    Ștergi {kind(selectedItem)} de pe profil? Nu poate fi{" "}
                    {selectedItem.type === "video" ? "recuperat" : "recuperată"}.
                  </p>
                  <button type="button" onClick={remove} disabled={saving} className="btn-primary h-11 w-full">
                    {saving ? "Se șterge…" : "Șterge"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    disabled={saving}
                    className="btn-outline h-11 w-full"
                  >
                    Anulează
                  </button>
                </div>
              ) : (
                <div className="divide-y overflow-hidden rounded-xl border">
                  <SheetButton
                    onClick={() => {
                      const index = selected
                      closeMenu()
                      story.open(index)
                    }}
                  >
                    Vezi
                  </SheetButton>
                  <SheetButton onClick={() => move(-1)} disabled={selected === 0 || saving}>
                    Mută mai în față
                  </SheetButton>
                  <SheetButton onClick={() => move(1)} disabled={selected === media.length - 1 || saving}>
                    Mută mai în spate
                  </SheetButton>
                  <SheetButton onClick={() => setConfirmDelete(true)} disabled={saving} danger>
                    Șterge
                  </SheetButton>
                  <SheetButton onClick={closeMenu}>Închide</SheetButton>
                </div>
              )}
            </div>
          </div>
        </Overlay>
      )}

      {story.index !== null && media.length > 0 && (
        <StoryViewer media={media} startIndex={story.index} name={name} avatar={avatar} onClose={story.close} />
      )}
    </div>
  )
}

const SheetButton = ({ children, danger = false, ...props }) => (
  <button
    type="button"
    {...props}
    className={`link-plain block h-12 w-full text-center text-sm font-medium transition-colors hover:bg-[hsl(var(--muted))] disabled:opacity-40 disabled:hover:bg-transparent ${
      danger ? "text-red-600" : "text-[hsl(var(--foreground))]"
    }`}
  >
    {children}
  </button>
)

export default MediaManager
