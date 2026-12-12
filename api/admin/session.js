import { isAdminRequest, usingDevDefaults } from '../../lib/auth.js'
import { sendJson } from '../../lib/http.js'
import { getStorageMode } from '../../lib/storage.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed.' })
  }
  return sendJson(res, 200, {
    authenticated: isAdminRequest(req),
    storageMode: getStorageMode(),
    devDefaults: usingDevDefaults(),
  })
}
