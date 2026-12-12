import { isAdminRequest } from '../../lib/auth.js'
import { sendJson, readJsonBody, getQuery } from '../../lib/http.js'
import { listDecks, saveDeck, getStorageMode } from '../../lib/storage.js'
import { createDeckId, validateDeckInput } from '../../lib/validation.js'

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const query = getQuery(req)
      const admin = isAdminRequest(req)
      const includeDrafts = admin && (query.all === '1' || query.all === 'true')
      const decks = await listDecks({ includeDrafts })
      return sendJson(res, 200, {
        decks,
        storageMode: getStorageMode(),
      })
    }

    if (req.method === 'POST') {
      if (!isAdminRequest(req)) {
        return sendJson(res, 401, { error: 'Admin sign-in required.' })
      }
      const body = await readJsonBody(req, 256 * 1024)
      const { data, errors } = validateDeckInput(body)
      if (errors.length) {
        return sendJson(res, 400, { error: errors.join(' ') })
      }

      const now = new Date().toISOString()
      const deck = {
        id: createDeckId(),
        title: data.title,
        speaker: data.speaker,
        url: data.url,
        tag: data.tag || '',
        label: data.label || '',
        imageUrl: data.imageUrl || '',
        meetup: data.meetup,
        sessionDate: data.sessionDate,
        description: data.description,
        status: data.status || 'published',
        createdAt: now,
        updatedAt: now,
      }

      await saveDeck(deck)
      return sendJson(res, 201, { deck })
    }

    return sendJson(res, 405, { error: 'Method not allowed.' })
  } catch (err) {
    return sendJson(res, err.status || 500, { error: err.message || 'Internal server error.' })
  }
}
