import crypto from 'node:crypto'

export function createDeckId() {
  return `deck_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`
}

export function isValidDeckId(id) {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{6,64}$/.test(id)
}

export function validateHttpUrl(value) {
  const raw = String(value ?? '').trim()
  if (!raw) throw new Error('Deck URL is required.')
  let parsed
  try {
    parsed = new URL(raw)
  } catch {
    throw new Error('Deck URL must be a valid https:// or http:// link.')
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Deck URL must start with https:// or http://.')
  }
  return parsed.toString()
}

export function validateOptionalImageUrl(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  if (raw.startsWith('/images/')) {
    if (!/^\/images\/[a-zA-Z0-9._-]+$/.test(raw)) {
      throw new Error('Local image path must point to /images/<file>.')
    }
    return raw
  }
  let parsed
  try {
    parsed = new URL(raw)
  } catch {
    throw new Error('Cover image URL must be a valid https:// URL or /images/... path.')
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Cover image URL must start with https:// or http://.')
  }
  return parsed.toString()
}

export function cleanText(value, maxLen) {
  return String(value ?? '').trim().slice(0, maxLen)
}

export function validateDeckInput(body, { partial = false } = {}) {
  const errors = []
  const data = {}

  if (!partial || 'title' in body) {
    const title = cleanText(body.title, 160)
    if (!title) errors.push('Talk title is required.')
    data.title = title
  }
  if (!partial || 'speaker' in body) {
    const speaker = cleanText(body.speaker, 120)
    if (!speaker) errors.push('Speaker name is required.')
    data.speaker = speaker
  }
  if (!partial || 'url' in body) {
    try {
      data.url = validateHttpUrl(body.url)
    } catch (err) {
      errors.push(err.message)
    }
  }
  if (!partial || 'tag' in body) {
    data.tag = cleanText(body.tag, 80)
  }
  if (!partial || 'label' in body) {
    data.label = cleanText(body.label, 60)
  }
  if (!partial || 'imageUrl' in body) {
    try {
      data.imageUrl = validateOptionalImageUrl(body.imageUrl)
    } catch (err) {
      errors.push(err.message)
    }
  }
  if (!partial || 'meetup' in body) {
    data.meetup = cleanText(body.meetup, 120) || 'Session deck'
  }
  if (!partial || 'sessionDate' in body) {
    data.sessionDate = cleanText(body.sessionDate, 40)
  }
  if (!partial || 'description' in body) {
    data.description = cleanText(body.description, 600)
  }
  if ('status' in body) {
    if (body.status !== 'published' && body.status !== 'draft') {
      errors.push('Status must be published or draft.')
    } else {
      data.status = body.status
    }
  }

  return { data, errors }
}
