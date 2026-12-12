import { isAdminRequest } from '../../lib/auth.js'
import { sendJson, readJsonBody, getQuery } from '../../lib/http.js'
import { getDeck, saveDeck, deleteDeck } from '../../lib/storage.js'
import { isValidDeckId, validateDeckInput } from '../../lib/validation.js'

export default async function handler(req, res) {
  try {
    if (!isAdminRequest(req)) {
      return sendJson(res, 401, { error: 'Admin sign-in required.' })
    }

    const query = getQuery(req)
    const id = query.id || String(req.url || '').split('?')[0].split('/').pop()
    if (!isValidDeckId(id)) {
      return sendJson(res, 400, { error: 'Invalid deck ID.' })
    }

    if (req.method === 'PATCH') {
      const existing = await getDeck(id)
      if (!existing) {
        return sendJson(res, 404, { error: 'Deck not found.' })
      }
      const body = await readJsonBody(req, 256 * 1024)
      const { data, errors } = validateDeckInput(body, { partial: true })
      if (errors.length) {
        return sendJson(res, 400, { error: errors.join(' ') })
      }

      const updated = {
        ...existing,
        ...data,
        updatedAt: new Date().toISOString(),
      }
      await saveDeck(updated)
      return sendJson(res, 200, { deck: updated })
    }

    if (req.method === 'DELETE') {
      const removed = await deleteDeck(id)
      if (!removed) {
        return sendJson(res, 404, { error: 'Deck not found.' })
      }
      return sendJson(res, 200, { deleted: true, id })
    }

    return sendJson(res, 405, { error: 'Method not allowed.' })
  } catch (err) {
    return sendJson(res, err.status || 500, { error: err.message || 'Internal server error.' })
  }
}
