// Uploads straight from the browser to Cloudinary, which stores and serves
// the site's photos and videos. Uses the same unsigned upload preset the old
// upload window used (VITE_CLOUDINARY_* in .env). XMLHttpRequest rather than
// fetch because only it reports upload progress.
import i18n from "../i18n"

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
const FOLDER = "performer_booking"

// Cloudinary's limits on the free plan
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024

export class UploadError extends Error {}

// resourceType: "image" or "video". onProgress gets a number from 0 to 1.
export function uploadToCloudinary(file, { resourceType = "image", onProgress } = {}) {
  return new Promise((resolve, reject) => {
    if (!CLOUD_NAME || !UPLOAD_PRESET) {
      reject(new UploadError(i18n.t("Încărcarea nu este configurată pe acest server.")))
      return
    }

    const form = new FormData()
    form.append("file", file)
    form.append("upload_preset", UPLOAD_PRESET)
    form.append("folder", FOLDER)

    const xhr = new XMLHttpRequest()
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total)
    }
    xhr.onload = () => {
      let body = null
      try {
        body = JSON.parse(xhr.responseText)
      } catch {
        // not JSON; handled below
      }
      if (xhr.status >= 200 && xhr.status < 300 && body?.secure_url) {
        resolve({ type: resourceType, url: body.secure_url, public_id: body.public_id })
      } else {
        console.error("Cloudinary upload failed:", xhr.status, body?.error?.message)
        reject(new UploadError(i18n.t("Nu am putut încărca fișierul. Încearcă din nou.")))
      }
    }
    xhr.onerror = () =>
      reject(new UploadError(i18n.t("Nu ne-am putut conecta pentru încărcare. Verifică internetul și încearcă din nou.")))
    xhr.send(form)
  })
}

// Same limit as the server (perform-hub-backend-main/validation/schemas.js)
export const MAX_MEDIA = 50

// Sorts picked files into ones we can post and notes (in the visitor's
// language) about the rest.
// room: how many more items the profile can take.
export function checkFiles(files, room) {
  const accepted = []
  const problems = []
  let overflow = false
  for (const file of files) {
    const isVideo = file.type.startsWith("video/")
    const isImage = file.type.startsWith("image/")
    if (!isVideo && !isImage) {
      problems.push(i18n.t("„{{name}}” nu este o fotografie sau un videoclip.", { name: file.name }))
    } else if (isVideo && file.size > MAX_VIDEO_BYTES) {
      problems.push(i18n.t("„{{name}}” este prea mare: un videoclip poate avea cel mult 100 MB.", { name: file.name }))
    } else if (accepted.length >= room) {
      overflow = true
    } else {
      accepted.push(file)
    }
  }
  if (overflow) {
    problems.push(
      i18n.t("Un profil poate avea cel mult {{max}} fotografii și videoclipuri, așa că am păstrat doar primele {{room}}.", {
        max: MAX_MEDIA,
        room,
      }),
    )
  }
  return { accepted, problems }
}
