// Cloudinary can resize and recompress images on the fly. Inserting
// "f_auto,q_auto,w_<width>,c_limit" after "/image/upload/" serves a modern
// format (AVIF/WebP) at the width we display, instead of the original upload:
// a 1 MB photo becomes ~20 KB as a card image. c_limit never enlarges small images.
const CLOUDINARY_IMAGE = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//

export function optimizedImage(url, width) {
  if (!url || !CLOUDINARY_IMAGE.test(url)) return url
  // Leave URLs that already carry transformations alone
  if (/\/image\/upload\/[^/]*\b(w_|f_auto|q_auto)/.test(url)) return url
  return url.replace("/image/upload/", `/image/upload/f_auto,q_auto,w_${width},c_limit/`)
}

// Display widths ×2 for sharp images on high-density (retina) screens
export const IMAGE_WIDTHS = {
  avatar: 256,
  card: 800,
  thumbnail: 600,
  banner: 1600,
  full: 1600,
}
