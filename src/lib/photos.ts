import { get, set, del } from 'idb-keyval'

/** Downscale an image file to a JPEG data URL (keeps storage small). */
export async function shrink(file: File, max = 1280, q = 0.78): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return await new Promise((res) => c.toBlob((b) => res(b!), 'image/jpeg', q))
}

export async function savePhoto(file: File): Promise<string> {
  const key = 'ph:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  const blob = await shrink(file)
  await set(key, blob)
  return key
}

export async function loadPhoto(key: string): Promise<string | null> {
  const b = (await get(key)) as Blob | undefined
  return b ? URL.createObjectURL(b) : null
}

export const deletePhoto = (key: string) => del(key)
