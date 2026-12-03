// Saving and removing photos people attach to posts. On Vercel they go to
// Vercel Blob (BLOB_READ_WRITE_TOKEN); locally to the uploads folder, which
// the API serves at /uploads.
import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { del, put } from '@vercel/blob'
import { config } from './config.ts'

export const photoTypes: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' }

/** The browser's stated file type can be faked, so check the file's first bytes too. */
export function looksLikeImage(bytes: Buffer): boolean {
  const hex = bytes.subarray(0, 12).toString('hex')
  return (
    hex.startsWith('ffd8ff') || // JPEG
    hex.startsWith('89504e470d0a1a0a') || // PNG
    hex.startsWith('47494638') || // GIF
    (hex.startsWith('52494646') && bytes.subarray(8, 12).toString('ascii') === 'WEBP') // WebP
  )
}

/** Saves a photo under a random name (never the original one) and returns its address. */
export async function savePhoto(bytes: Buffer, mimetype: string): Promise<string> {
  const name = `${randomUUID()}${photoTypes[mimetype]}`
  if (config.blobToken) {
    const blob = await put(`posts/${name}`, bytes, { access: 'public', contentType: mimetype, token: config.blobToken })
    return blob.url
  }
  await mkdir(config.uploadsDir, { recursive: true })
  await writeFile(path.join(config.uploadsDir, name), bytes)
  return `/uploads/${name}`
}

export async function removePhoto(url: string) {
  if (url.startsWith('/uploads/')) {
    await unlink(path.join(config.uploadsDir, path.basename(url))).catch(() => {})
  } else if (config.blobToken && url.includes('.blob.vercel-storage.com/')) {
    await del(url, { token: config.blobToken }).catch(() => {})
  }
}
