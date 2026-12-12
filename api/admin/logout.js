import { buildClearSessionCookie } from '../../lib/auth.js'
import { sendJson } from '../../lib/http.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed.' })
  }
  return sendJson(res, 200, { authenticated: false }, {
    'Set-Cookie': buildClearSessionCookie(),
  })
}
