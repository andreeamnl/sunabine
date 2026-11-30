// Cropping photos in the browser before upload, like Instagram: the person
// frames the photo, and only that part is uploaded, already resized.

// Longest side of an uploaded photo. Instagram uses 1080; a little more
// keeps photos sharp on large screens.
const MAX_SIDE = 1440

export const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error("Image could not be loaded"))
    img.src = src
  })

// The largest area with the given width/height ratio, centered
export function centerCrop(width, height, aspect) {
  if (!aspect || Math.abs(width / height - aspect) < 0.001) return { x: 0, y: 0, width, height }
  if (width / height > aspect) {
    const w = height * aspect
    return { x: (width - w) / 2, y: 0, width: w, height }
  }
  const h = width / aspect
  return { x: 0, y: (height - h) / 2, width, height: h }
}

// area: { x, y, width, height } in the photo's own pixels
export async function cropToJpeg(src, area) {
  const img = await loadImage(src)
  const crop = area || { x: 0, y: 0, width: img.naturalWidth, height: img.naturalHeight }
  const scale = Math.min(1, MAX_SIDE / Math.max(crop.width, crop.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(crop.width * scale))
  canvas.height = Math.max(1, Math.round(crop.height * scale))
  const ctx = canvas.getContext("2d")
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(img, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Crop failed"))), "image/jpeg", 0.9),
  )
}
