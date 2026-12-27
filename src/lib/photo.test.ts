import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  computeScaledDimensions,
  fileToPhotoDataUrl,
  PHOTO_JPEG_QUALITY,
  PHOTO_MAX_DIMENSION
} from "~lib/photo"

describe("computeScaledDimensions", () => {
  it("downscales a landscape image to the max dimension", () => {
    expect(computeScaledDimensions(2000, 1000, 1024)).toEqual({
      width: 1024,
      height: 512
    })
  })

  it("downscales a portrait image by its larger dimension", () => {
    expect(computeScaledDimensions(1000, 2000, 1024)).toEqual({
      width: 512,
      height: 1024
    })
  })

  it("keeps already-small images unchanged", () => {
    expect(computeScaledDimensions(800, 600, 1024)).toEqual({
      width: 800,
      height: 600
    })
  })

  it("never returns zero dimensions", () => {
    expect(computeScaledDimensions(0, 0, 1024)).toEqual({
      width: 1,
      height: 1
    })
  })
})

describe("fileToPhotoDataUrl", () => {
  const ctx = { fillStyle: "", fillRect: vi.fn(), drawImage: vi.fn() }

  beforeEach(() => {
    vi.stubGlobal(
      "FileReader",
      class {
        result: string | null = null
        error: Error | null = null
        onload: (() => void) | null = null
        onerror: (() => void) | null = null
        readAsDataURL() {
          this.result = "data:image/png;base64,abc"
          this.onload?.()
        }
      }
    )
    vi.stubGlobal(
      "Image",
      class {
        width = 0
        height = 0
        onload: (() => void) | null = null
        onerror: (() => void) | null = null
        set src(_v: string) {
          this.width = 2000
          this.height = 1000
          this.onload?.()
        }
      }
    )
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      ctx as unknown as CanvasRenderingContext2D
    )
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
      "data:image/jpeg;base64,compressed"
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it("downscales and compresses to JPEG", async () => {
    const result = await fileToPhotoDataUrl(new File([], "x.png"))

    expect(result).toBe("data:image/jpeg;base64,compressed")
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 1024, 512)
    expect(ctx.drawImage).toHaveBeenCalled()
  })

  it("uses the configured quality and max dimension", () => {
    expect(PHOTO_JPEG_QUALITY).toBe(0.82)
    expect(PHOTO_MAX_DIMENSION).toBe(1024)
  })

  it("falls back to the raw data URL when canvas is unsupported", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      null as unknown as CanvasRenderingContext2D
    )
    const result = await fileToPhotoDataUrl(new File([], "x.png"))
    expect(result).toBe("data:image/png;base64,abc")
  })

  it("rejects when the file cannot be read", async () => {
    vi.stubGlobal(
      "FileReader",
      class {
        result = null
        error = new Error("boom")
        onload: (() => void) | null = null
        onerror: (() => void) | null = null
        readAsDataURL() {
          this.onerror?.()
        }
      }
    )
    await expect(fileToPhotoDataUrl(new File([], "x.png"))).rejects.toThrow(
      "boom"
    )
  })

  it("rejects when the image cannot be decoded", async () => {
    vi.stubGlobal(
      "Image",
      class {
        width = 0
        height = 0
        onload: (() => void) | null = null
        onerror: (() => void) | null = null
        set src(_v: string) {
          this.onerror?.()
        }
      }
    )
    await expect(fileToPhotoDataUrl(new File([], "x.png"))).rejects.toThrow(
      "invalid image"
    )
  })
})
