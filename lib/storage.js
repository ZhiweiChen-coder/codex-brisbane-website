import fs from 'node:fs/promises'
import path from 'node:path'
import { put, list, del } from '@vercel/blob'

const META_PREFIX = 'decks/meta/'

export function isBlobStorage() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN)
}

export function getStorageMode() {
  return isBlobStorage() ? 'vercel-blob' : 'local-dev'
}

function getLocalMetaDir() {
  const root = process.env.LOCAL_DATA_DIR || path.resolve(process.cwd(), '.local-data')
  return path.join(root, 'meta')
}

async function ensureLocalMetaDir() {
  const dir = getLocalMetaDir()
  await fs.mkdir(dir, { recursive: true })
  return dir
}

export async function listDecks({ includeDrafts = false } = {}) {
  let decks = []
  if (isBlobStorage()) {
    const { blobs } = await list({ prefix: META_PREFIX })
    const results = await Promise.all(
      blobs
        .filter(b => b.pathname.endsWith('.json'))
        .map(async b => {
          try {
            const res = await fetch(b.url, { cache: 'no-store' })
            if (!res.ok) return null
            return await res.json()
          } catch {
            return null
          }
        })
    )
    decks = results.filter(Boolean)
  } else {
    const metaDir = await ensureLocalMetaDir()
    const entries = await fs.readdir(metaDir)
    const results = await Promise.all(
      entries
        .filter(name => name.endsWith('.json'))
        .map(async name => {
          try {
            const raw = await fs.readFile(path.join(metaDir, name), 'utf8')
            return JSON.parse(raw)
          } catch {
            return null
          }
        })
    )
    decks = results.filter(Boolean)
  }

  const filtered = includeDrafts ? decks : decks.filter(d => d.status === 'published')
  return filtered.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
}

export async function getDeck(id) {
  if (isBlobStorage()) {
    const key = `${META_PREFIX}${id}.json`
    const { blobs } = await list({ prefix: key })
    const entry = blobs.find(b => b.pathname === key)
    if (!entry) return null
    const res = await fetch(entry.url, { cache: 'no-store' })
    if (!res.ok) return null
    return await res.json()
  }
  const metaDir = await ensureLocalMetaDir()
  try {
    const raw = await fs.readFile(path.join(metaDir, `${id}.json`), 'utf8')
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export async function saveDeck(deck) {
  if (isBlobStorage()) {
    await put(`${META_PREFIX}${deck.id}.json`, JSON.stringify(deck, null, 2), {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
      cacheControlMaxAge: 0,
    })
    return deck
  }
  const metaDir = await ensureLocalMetaDir()
  await fs.writeFile(path.join(metaDir, `${deck.id}.json`), JSON.stringify(deck, null, 2))
  return deck
}

export async function deleteDeck(id) {
  const existing = await getDeck(id)
  if (!existing) return false

  if (isBlobStorage()) {
    const key = `${META_PREFIX}${id}.json`
    const { blobs } = await list({ prefix: key })
    const urls = blobs.filter(b => b.pathname === key).map(b => b.url)
    if (urls.length) await del(urls)
    return true
  }

  const metaDir = await ensureLocalMetaDir()
  await fs.rm(path.join(metaDir, `${id}.json`), { force: true })
  return true
}
