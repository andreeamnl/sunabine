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

// A still frame for a video stored on Cloudinary: the same address with a
// frame number and size added and ".jpg" at the end gives a picture of the
// first frame, used as the video's tile in grids. Null for other videos.
const CLOUDINARY_VIDEO = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)(.+)\.[a-z0-9]+$/i

export function videoPoster(url, width) {
  const match = url?.match(CLOUDINARY_VIDEO)
  if (!match) return null
  return `${match[1]}so_0,f_auto,q_auto,w_${width},c_limit/${match[2]}.jpg`
}

// A video stored on Cloudinary as an MP4 (H.264) every browser can play, at
// most 1080 px wide. Phone recordings are often .mov files that Chrome and
// Android can't play; Cloudinary converts them on the fly. Other videos are
// returned unchanged.
export function playableVideo(url) {
  const match = url?.match(CLOUDINARY_VIDEO)
  if (!match) return url
  return `${match[1]}q_auto,vc_auto,w_1080,c_limit/${match[2]}.mp4`
}
