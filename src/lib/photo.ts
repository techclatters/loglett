/**
 * Image-file helper (DOM I/O). Reads an image file, downscales it and encodes
 * it as a JPEG data URL so it stays small in IndexedDB.
 */

export const PHOTO_MAX_DIMENSION = 1024
export const PHOTO_JPEG_QUALITY = 0.82

/** Scale an image so its largest dimension is at most `maxDimension`. */
export function computeScaledDimensions(
  width: number,
  height: number,
  maxDimension: number
): { width: number; height: number } {
  const largest = Math.max(width, height)
  const scale = largest > 0 ? Math.min(1, maxDimension / largest) : 1
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale))
  }
}

export function fileToPhotoDataUrl(
  file: File,
  maxDimension = PHOTO_MAX_DIMENSION
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error ?? new Error("read failed"))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error("invalid image"))
      img.onload = () => {
        const { width, height } = computeScaledDimensions(
          img.width,
          img.height,
          maxDimension
        )
        const canvas = document.createElement("canvas")
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext("2d")
        if (!ctx) {
          // Canvas unsupported — fall back to the raw data URL.
          resolve(String(reader.result))
          return
        }
        ctx.fillStyle = "#ffffff"
        ctx.fillRect(0, 0, width, height)
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL("image/jpeg", PHOTO_JPEG_QUALITY))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}
